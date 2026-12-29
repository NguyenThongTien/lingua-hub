import english from '../../content/en/vocabulary.json' with { type: 'json' }
import chinese from '../../content/zh/vocabulary.json' with { type: 'json' }
import type { LearningLanguage } from '../../core/database/database.ts'
import type { InterfaceLanguage } from '../../core/storage/settings.ts'
import { getTopics } from '../topics/catalog.ts'

export interface VocabularyItem {
  id: string
  language: LearningLanguage
  topicId: string
  word: string
  phonetic: string
  meaning: Record<InterfaceLanguage, string>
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
    return item as unknown as VocabularyItem
  })
}

export function getVocabulary(
  language: LearningLanguage,
  topicId: string,
): VocabularyItem[] {
  const catalog = language === 'en' ? english : chinese
  return parseVocabulary(
    catalog,
    language,
    getTopics(language).map((topic) => topic.id),
  ).filter((item) => item.topicId === topicId)
}
