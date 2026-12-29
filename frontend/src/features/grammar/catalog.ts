import english from '../../content/en/grammar.json' with { type: 'json' }
import chinese from '../../content/zh/grammar.json' with { type: 'json' }
import type { LearningLanguage } from '../../core/database/database.ts'
import type { InterfaceLanguage } from '../../core/storage/settings.ts'
import { getPhrases, type Phrase } from '../phrases/catalog.ts'
import { getTopics } from '../topics/catalog.ts'

type Localized = Record<InterfaceLanguage, string>
export interface GrammarLesson {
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
    ids.add(item.id)
    return item as unknown as GrammarLesson
  })
}

export function getGrammar(
  language: LearningLanguage,
  topicId: string,
): GrammarLesson[] {
  const phrases = getTopics(language).flatMap((topic) =>
    getPhrases(language, topic.id),
  )
  return parseGrammar(
    language === 'en' ? english : chinese,
    language,
    phrases,
  ).filter((item) => item.topicId === topicId)
}
