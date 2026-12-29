import type { LearningLanguage } from '../database/database.ts'
import {
  validateContentMetadata,
  type ContentMetadata,
  type ContentSource,
} from './metadata.ts'

export interface ReferenceSense {
  id: string
  partOfSpeech: string
  glosses: string[]
  examples: { text: string; translation: string }[]
}
export interface DictionaryReference {
  source: ContentSource
  entryUrl: string
  ipa: string[]
  senses: ReferenceSense[]
}

/** Import-facing model. Missing translations and pronunciation remain absent. */
export interface VocabularyRecord {
  id: string
  language: LearningLanguage
  word: string
  topicIds: string[]
  meanings?: Partial<Record<'vi' | 'en' | 'zh', string[]>>
  partOfSpeech?: string
  ipa?: string[]
  simplified?: string
  traditional?: string
  pinyin?: string[]
  frequencyRank?: number
  frequencyRankKind?: 'sfi' | 'source-order'
  dictionaryReference?: DictionaryReference
  metadata?: ContentMetadata
}

export function validateVocabularyRecord(
  value: unknown,
  language: LearningLanguage,
  topicIds: readonly string[],
): VocabularyRecord {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid vocabulary record')
  const item = value as Record<string, unknown>
  const nonempty = (x: unknown): x is string =>
    typeof x === 'string' && x.trim().length > 0
  const strings = (x: unknown): x is string[] =>
    Array.isArray(x) &&
    x.length > 0 &&
    x.every(nonempty) &&
    new Set(x).size === x.length
  if (
    !nonempty(item.id) ||
    !item.id.startsWith(`${language}-`) ||
    item.id.length <= language.length + 1 ||
    item.language !== language ||
    !nonempty(item.word) ||
    !Array.isArray(item.topicIds) ||
    !item.topicIds.every((x: unknown) => nonempty(x) && topicIds.includes(x)) ||
    new Set(item.topicIds).size !== item.topicIds.length
  )
    throw new Error('Invalid vocabulary identity or topics')
  for (const key of ['partOfSpeech', 'simplified', 'traditional'])
    if (item[key] !== undefined && !nonempty(item[key]))
      throw new Error(`Invalid ${key}`)
  for (const key of ['ipa', 'pinyin'])
    if (item[key] !== undefined && !strings(item[key]))
      throw new Error(`Invalid ${key}`)
  if (
    item.frequencyRank !== undefined &&
    (typeof item.frequencyRank !== 'number' ||
      !Number.isSafeInteger(item.frequencyRank) ||
      item.frequencyRank < 1)
  )
    throw new Error('Invalid frequency rank')
  if (
    item.frequencyRankKind !== undefined &&
    (!['sfi', 'source-order'].includes(item.frequencyRankKind as string) ||
      item.frequencyRank === undefined)
  )
    throw new Error('Invalid frequency rank kind')
  if (
    (language === 'en' &&
      (item.pinyin !== undefined ||
        item.simplified !== undefined ||
        item.traditional !== undefined)) ||
    (language === 'zh' && item.ipa !== undefined)
  )
    throw new Error('Pronunciation or script does not match language')
  if (item.meanings !== undefined) {
    if (
      !item.meanings ||
      typeof item.meanings !== 'object' ||
      Array.isArray(item.meanings)
    )
      throw new Error('Invalid meanings')
    for (const [key, meaning] of Object.entries(item.meanings))
      if (!['vi', 'en', 'zh'].includes(key) || !strings(meaning))
        throw new Error('Invalid meanings')
  }
  if (item.dictionaryReference !== undefined) {
    const reference = item.dictionaryReference
    if (!reference || typeof reference !== 'object' || Array.isArray(reference))
      throw new Error('Invalid dictionary reference')
    const ref = reference as Record<string, unknown>
    if (!ref.source) throw new Error('Missing dictionary source')
    validateContentMetadata({ source: ref.source }, language, topicIds)
    if (!nonempty(ref.entryUrl)) throw new Error('Invalid dictionary entry URL')
    try {
      if (new URL(ref.entryUrl).protocol !== 'https:') throw new Error()
    } catch {
      throw new Error('Invalid dictionary entry URL')
    }
    if (
      !Array.isArray(ref.ipa) ||
      !ref.ipa.every(nonempty) ||
      new Set(ref.ipa).size !== ref.ipa.length ||
      !Array.isArray(ref.senses)
    )
      throw new Error('Invalid dictionary reference content')
    for (const sense of ref.senses) {
      if (!sense || typeof sense !== 'object' || Array.isArray(sense))
        throw new Error('Invalid dictionary sense')
      const entry = sense as Record<string, unknown>
      if (
        !nonempty(entry.id) ||
        !nonempty(entry.partOfSpeech) ||
        !strings(entry.glosses) ||
        !Array.isArray(entry.examples) ||
        !entry.examples.every((example: unknown) => {
          if (!example || typeof example !== 'object' || Array.isArray(example))
            return false
          const value = example as Record<string, unknown>
          return nonempty(value.text) && nonempty(value.translation)
        })
      )
        throw new Error('Invalid dictionary sense')
    }
  }
  validateContentMetadata(item.metadata, language, topicIds)
  return value as VocabularyRecord
}
