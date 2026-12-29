import type { LearningLanguage } from '../../core/database/database.ts'
import type { InterfaceLanguage } from '../../core/storage/settings.ts'
import { getVocabulary, type VocabularyItem } from '../vocabulary/catalog.ts'

export type ExerciseKind = 'choice' | 'text'
export interface Exercise {
  id: string
  language: LearningLanguage
  topicId: string
  kind: ExerciseKind
  clue: string
  answer: string
  options: string[]
}

export function createExercises(
  language: LearningLanguage,
  topicId: string,
  locale: InterfaceLanguage,
  words: readonly VocabularyItem[],
): Exercise[] {
  if (
    words.some((word) => word.language !== language || word.topicId !== topicId)
  )
    throw new Error('Mismatched vocabulary')
  const eligible = words.filter((word) => word.meaning[locale])
  if (eligible.length < 2) return []
  const choice = eligible[0]
  const typed = eligible[1]
  const distractors = [...new Set(eligible.slice(1).map((word) => word.word))]
    .filter((word) => word !== choice.word)
    .slice(0, 3)
  if (distractors.length === 0) return []
  return [
    {
      id: `${language}:${topicId}:choice:${choice.id}`,
      language,
      topicId,
      kind: 'choice',
      clue: choice.meaning[locale]!,
      answer: choice.word,
      options: [...distractors, choice.word],
    },
    {
      id: `${language}:${topicId}:text:${typed.id}`,
      language,
      topicId,
      kind: 'text',
      clue: typed.meaning[locale]!,
      answer: typed.word,
      options: [],
    },
  ]
}
export function getExercises(
  language: LearningLanguage,
  topicId: string,
  locale: InterfaceLanguage,
): Exercise[] {
  return createExercises(
    language,
    topicId,
    locale,
    getVocabulary(language, topicId),
  )
}
export function normalizeAnswer(value: string): string {
  return value
    .normalize('NFKC')
    .trim()
    .replace(/\s+/gu, ' ')
    .toLocaleLowerCase()
}
export function gradeAnswer(answer: string, expected: string): boolean {
  return (
    normalizeAnswer(answer).length > 0 &&
    normalizeAnswer(answer) === normalizeAnswer(expected)
  )
}
