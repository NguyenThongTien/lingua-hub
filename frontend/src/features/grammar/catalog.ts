import { getCatalogData } from '../../core/content/repository.ts'
import {
  validateContentMetadata,
  type ContentMetadata,
} from '../../core/content/metadata.ts'
import type { LearningLanguage } from '../../core/database/database.ts'
import type { InterfaceLanguage } from '../../core/storage/settings.ts'
import { getPhrases, type Phrase } from '../phrases/catalog.ts'
import { getTopics } from '../topics/catalog.ts'

type Localized = Record<InterfaceLanguage, string>
export interface GrammarLesson {
  metadata?: ContentMetadata
  id: string
  language: LearningLanguage
  topicId: string
  title: Localized
  explanation: Localized
  examples: { text: string; translation: Localized }[]
  phraseIds: string[]
}

function localized(value: unknown): value is Localized {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const data = value as Record<string, unknown>
  return ['vi', 'en', 'zh'].every(
    (key) => typeof data[key] === 'string' && data[key].trim().length > 0,
  )
}

export function parseGrammar(
  data: unknown,
  language: LearningLanguage,
  phrases: readonly Phrase[],
): GrammarLesson[] {
  if (!Array.isArray(data)) throw new Error('Invalid grammar catalog')
  const ids = new Set<string>()
  return data.map((value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw new Error('Invalid grammar lesson')
    const item = value as Record<string, unknown>
    if (
      typeof item.id !== 'string' ||
      !item.id.startsWith(`${language}-`) ||
      item.id.length <= language.length + 1 ||
      ids.has(item.id) ||
      item.language !== language ||
      typeof item.topicId !== 'string' ||
      !localized(item.title) ||
      !localized(item.explanation) ||
      !Array.isArray(item.examples) ||
      item.examples.length === 0 ||
      !item.examples.every((example: unknown) => {
        if (!example || typeof example !== 'object' || Array.isArray(example))
          return false
        const entry = example as Record<string, unknown>
        return (
          typeof entry.text === 'string' &&
          entry.text.trim().length > 0 &&
          localized(entry.translation)
        )
      }) ||
      !Array.isArray(item.phraseIds) ||
      item.phraseIds.length === 0 ||
      new Set(item.phraseIds).size !== item.phraseIds.length ||
      !item.phraseIds.every(
        (id: unknown) =>
          typeof id === 'string' &&
          phrases.some(
            (phrase) =>
              phrase.id === id &&
              phrase.language === language &&
              phrase.topicId === item.topicId &&
              phrase.type === 'SENTENCE_PATTERN',
          ),
      )
    )
      throw new Error('Invalid grammar lesson')
    validateContentMetadata(
      item.metadata,
      language,
      getTopics(language).map((topic) => topic.id),
    )
    ids.add(item.id)
    return item as unknown as GrammarLesson
  })
}

const catalogCache = new Map<string, GrammarLesson[]>()

export function getGrammar(
  language: LearningLanguage,
  topicId: string,
): GrammarLesson[] {
  const cacheKey = JSON.stringify([language, topicId])
  const cached = catalogCache.get(cacheKey)
  if (cached) return cached.filter((item) => item.topicId === topicId)
  const phrases = getPhrases(language, topicId)
  const items = parseGrammar(
    getCatalogData(language, 'grammar', topicId),
    language,
    phrases,
  )
  catalogCache.set(cacheKey, items)
  return items.filter((item) => item.topicId === topicId)
}
