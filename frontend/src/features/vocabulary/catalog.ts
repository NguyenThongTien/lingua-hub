import { getCatalogData } from '../../core/content/repository.ts'
import type { LearningLanguage } from '../../core/database/database.ts'
import type { InterfaceLanguage } from '../../core/storage/settings.ts'
import {
  validateContentMetadata,
  type ContentMetadata,
} from '../../core/content/metadata.ts'
import { getTopics } from '../topics/catalog.ts'
import {
  validateVocabularyRecord,
  type DictionaryReference,
} from '../../core/content/vocabulary-schema.ts'

export interface VocabularyItem {
  id: string
  language: LearningLanguage
  topicId: string
  topicIds?: string[]
  word: string
  phonetic?: string
  meaning: Partial<Record<InterfaceLanguage, string>>
  simplified?: string
  traditional?: string
  partOfSpeech?: string
  frequencyRank?: number
  frequencyRankKind?: 'sfi' | 'source-order'
  dictionaryReference?: DictionaryReference
  metadata?: ContentMetadata
}

export function parseVocabulary(
  data: unknown,
  language: LearningLanguage,
  topicIds: readonly string[],
): VocabularyItem[] {
  if (!Array.isArray(data)) throw new Error('Invalid vocabulary catalog')
  const ids = new Set<string>()
  return data.map((value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw new Error('Invalid vocabulary item')
    const item = value as Record<string, unknown>
    if ('topicIds' in item) {
      const record = validateVocabularyRecord(item, language, topicIds)
      if (ids.has(record.id)) throw new Error('Invalid vocabulary item')
      ids.add(record.id)
      return {
        id: record.id,
        language: record.language,
        topicId: record.topicIds[0] ?? '',
        topicIds: record.topicIds,
        word: record.word,
        phonetic: (language === 'en' ? record.ipa : record.pinyin)?.join(', '),
        meaning: Object.fromEntries(
          Object.entries(record.meanings ?? {}).map(([key, values]) => [
            key,
            values.join('; '),
          ]),
        ),
        simplified: record.simplified,
        traditional: record.traditional,
        partOfSpeech: record.partOfSpeech,
        frequencyRank: record.frequencyRank,
        frequencyRankKind: record.frequencyRankKind,
        dictionaryReference: record.dictionaryReference,
        metadata: record.metadata,
      }
    }
    const meaning = item.meaning
    if (
      typeof item.id !== 'string' ||
      !item.id.startsWith(`${language}-`) ||
      item.id.length <= language.length + 1 ||
      ids.has(item.id) ||
      item.language !== language ||
      typeof item.topicId !== 'string' ||
      !topicIds.includes(item.topicId) ||
      typeof item.word !== 'string' ||
      !item.word.trim() ||
      typeof item.phonetic !== 'string' ||
      !item.phonetic.trim() ||
      !meaning ||
      typeof meaning !== 'object' ||
      Array.isArray(meaning) ||
      !['vi', 'en', 'zh'].every(
        (key) =>
          typeof (meaning as Record<string, unknown>)[key] === 'string' &&
          (meaning as Record<string, string>)[key].trim(),
      )
    )
      throw new Error('Invalid vocabulary item')
    ids.add(item.id)
    validateContentMetadata(item.metadata, language, topicIds)
    return item as unknown as VocabularyItem
  })
}

const catalogCache = new Map<string, VocabularyItem[]>()

function forTopic(items: VocabularyItem[], topicId: string): VocabularyItem[] {
  return items
    .filter((item) =>
      item.topicIds
        ? item.topicIds.includes(topicId)
        : item.topicId === topicId,
    )
    .map((item) => (item.topicId === topicId ? item : { ...item, topicId }))
    .sort(
      (a, b) =>
        (a.frequencyRank ?? Number.MAX_SAFE_INTEGER) -
        (b.frequencyRank ?? Number.MAX_SAFE_INTEGER),
    )
}

export function getVocabulary(
  language: LearningLanguage,
  topicId: string,
): VocabularyItem[] {
  const cacheKey = JSON.stringify([language, topicId])
  const cached = catalogCache.get(cacheKey)
  if (cached) return forTopic(cached, topicId)
  const catalog = getCatalogData(language, 'vocabulary', topicId)
  const items = parseVocabulary(
    catalog,
    language,
    getTopics(language).map((topic) => topic.id),
  )
  catalogCache.set(cacheKey, items)
  return forTopic(items, topicId)
}
