import { getCatalogData } from '../../core/content/repository.ts'
import {
  validateContentMetadata,
  type ContentMetadata,
} from '../../core/content/metadata.ts'
import type { LearningLanguage } from '../../core/database/database.ts'
import type { InterfaceLanguage } from '../../core/storage/settings.ts'
import { getTopics } from '../topics/catalog.ts'
import { getVocabulary, type VocabularyItem } from '../vocabulary/catalog.ts'

export type PhraseType = 'CHUNK' | 'SENTENCE_PATTERN'
export interface Phrase {
  metadata?: ContentMetadata
  id: string
  language: LearningLanguage
  topicId: string
  type: PhraseType
  text: string
  phonetic: string
  meaning: Record<InterfaceLanguage, string>
  vocabularyIds: string[]
  example?: string
}

export function parsePhrases(
  data: unknown,
  language: LearningLanguage,
  vocabulary: readonly VocabularyItem[],
): Phrase[] {
  if (!Array.isArray(data)) throw new Error('Invalid phrase catalog')
  const ids = new Set<string>()
  return data.map((value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw new Error('Invalid phrase')
    const item = value as Record<string, unknown>
    const meaning = item.meaning
    if (
      typeof item.id !== 'string' ||
      !item.id.startsWith(`${language}-`) ||
      item.id.length <= language.length + 1 ||
      ids.has(item.id) ||
      item.language !== language ||
      typeof item.topicId !== 'string' ||
      (item.type !== 'CHUNK' && item.type !== 'SENTENCE_PATTERN') ||
      typeof item.text !== 'string' ||
      !item.text.trim() ||
      typeof item.phonetic !== 'string' ||
      !item.phonetic.trim() ||
      !meaning ||
      typeof meaning !== 'object' ||
      Array.isArray(meaning) ||
      !['vi', 'en', 'zh'].every(
        (key) =>
          typeof (meaning as Record<string, unknown>)[key] === 'string' &&
          (meaning as Record<string, string>)[key].trim(),
      ) ||
      !Array.isArray(item.vocabularyIds) ||
      item.vocabularyIds.length === 0 ||
      new Set(item.vocabularyIds).size !== item.vocabularyIds.length ||
      !item.vocabularyIds.every(
        (id: unknown) =>
          typeof id === 'string' &&
          vocabulary.some(
            (word) =>
              word.id === id &&
              word.language === language &&
              word.topicId === item.topicId,
          ),
      ) ||
      (item.type === 'SENTENCE_PATTERN' &&
        (typeof item.example !== 'string' || !item.example.trim())) ||
      (item.example !== undefined &&
        (typeof item.example !== 'string' || !item.example.trim()))
    )
      throw new Error('Invalid phrase')
    validateContentMetadata(
      item.metadata,
      language,
      getTopics(language).map((topic) => topic.id),
    )
    ids.add(item.id)
    return item as unknown as Phrase
  })
}

const catalogCache = new Map<string, Phrase[]>()

export function getPhrases(
  language: LearningLanguage,
  topicId: string,
): Phrase[] {
  const cacheKey = JSON.stringify([language, topicId])
  const cached = catalogCache.get(cacheKey)
  if (cached) return cached.filter((item) => item.topicId === topicId)
  const vocabulary = getVocabulary(language, topicId)
  const items = parsePhrases(
    getCatalogData(language, 'phrases', topicId),
    language,
    vocabulary,
  )
  catalogCache.set(cacheKey, items)
  return items.filter((item) => item.topicId === topicId)
}
