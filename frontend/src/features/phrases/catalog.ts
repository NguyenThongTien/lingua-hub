import english from '../../content/en/phrases.json' with { type: 'json' }
import chinese from '../../content/zh/phrases.json' with { type: 'json' }
import type { LearningLanguage } from '../../core/database/database.ts'
import type { InterfaceLanguage } from '../../core/storage/settings.ts'
import { getTopics } from '../topics/catalog.ts'
import { getVocabulary, type VocabularyItem } from '../vocabulary/catalog.ts'

export type PhraseType = 'CHUNK' | 'SENTENCE_PATTERN'
export interface Phrase {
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
    ids.add(item.id)
    return item as unknown as Phrase
  })
}

export function getPhrases(
  language: LearningLanguage,
  topicId: string,
): Phrase[] {
  const vocabulary = getTopics(language).flatMap((topic) =>
    getVocabulary(language, topic.id),
  )
  return parsePhrases(
    language === 'en' ? english : chinese,
    language,
    vocabulary,
  ).filter((item) => item.topicId === topicId)
}
