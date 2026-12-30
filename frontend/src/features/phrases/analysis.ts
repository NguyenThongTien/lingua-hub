import type { GrammarLesson } from '../grammar/catalog.ts'
import type { Phrase } from './catalog.ts'

/** Only expose grammar connections explicitly linked by ID or an exact source example. */
export function relatedGrammar(
  phrase: Phrase,
  lessons: readonly GrammarLesson[],
  sourceLinks: readonly string[] = [],
): GrammarLesson[] {
  return lessons.filter(
    (lesson) =>
      lesson.language === phrase.language &&
      lesson.topicId === phrase.topicId &&
      (sourceLinks.includes(lesson.id) ||
        lesson.phraseIds.includes(phrase.id) ||
        lesson.examples.some((example) => example.text === phrase.text)),
  )
}
