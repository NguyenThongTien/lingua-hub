import { getCatalogData } from '../../core/content/repository.ts'
import {
  validateContentMetadata,
  type ContentMetadata,
} from '../../core/content/metadata.ts'
import type { LearningLanguage } from '../../core/database/database.ts'
import type { InterfaceLanguage } from '../../core/storage/settings.ts'
import { getPhrases, type Phrase } from '../phrases/catalog.ts'
import { getTopics } from '../topics/catalog.ts'

type Localized = Partial<Record<InterfaceLanguage, string>>
export interface GrammarLesson {
  metadata?: ContentMetadata
  id: string
  language: LearningLanguage
  topicId: string
  title: Localized
  explanation: Localized
  examples: {
    text: string
    translation: Localized
    incorrect?: string
    explanation?: string
  }[]
  phraseIds: string[]
}

function localized(value: unknown): value is Localized {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const data = value as Record<string, unknown>
  return (
    Object.keys(data).length > 0 &&
    Object.entries(data).every(
      ([key, entry]) =>
        ['vi', 'en', 'zh'].includes(key) &&
        typeof entry === 'string' &&
        entry.trim().length > 0,
    )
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
    const imported =
      !!item.metadata &&
      typeof item.metadata === 'object' &&
      'source' in item.metadata
    const complete = (v: unknown) =>
      localized(v) &&
      ['vi', 'en', 'zh'].every((key) => Boolean(v[key as InterfaceLanguage]))
    if (
      typeof item.id !== 'string' ||
      !item.id.startsWith(`${language}-`) ||
      item.id.length <= language.length + 1 ||
      ids.has(item.id) ||
      item.language !== language ||
      typeof item.topicId !== 'string' ||
      !getTopics(language).some((topic) => topic.id === item.topicId) ||
      !localized(item.title) ||
      !localized(item.explanation) ||
      (!imported && (!complete(item.title) || !complete(item.explanation))) ||
      !Array.isArray(item.examples) ||
      (!imported && item.examples.length === 0) ||
      !item.examples.every((example: unknown) => {
        if (!example || typeof example !== 'object' || Array.isArray(example))
          return false
        const entry = example as Record<string, unknown>
        return (
          typeof entry.text === 'string' &&
          entry.text.trim().length > 0 &&
          (imported
            ? entry.translation === undefined || localized(entry.translation)
            : complete(entry.translation)) &&
          (entry.incorrect === undefined ||
            (typeof entry.incorrect === 'string' &&
              entry.incorrect.trim().length > 0)) &&
          (entry.explanation === undefined ||
            (typeof entry.explanation === 'string' &&
              entry.explanation.trim().length > 0))
        )
      }) ||
      !Array.isArray(item.phraseIds) ||
      (!imported &&
        Array.isArray(item.phraseIds) &&
        item.phraseIds.length === 0) ||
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
    return {
      ...item,
      examples: (item.examples as Record<string, unknown>[]).map((example) => ({
        ...example,
        translation: example.translation ?? {},
      })),
    } as unknown as GrammarLesson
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
