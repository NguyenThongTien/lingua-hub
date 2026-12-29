import { database, type LearningLanguage } from '../../core/database/database'
import type { ExerciseAttempt } from './attempt'
export function loadAttempts(
  language: LearningLanguage,
  topicId: string,
): Promise<ExerciseAttempt[]> {
  return database.exerciseAttempts
    .where('[language+topicId]')
    .equals([language, topicId])
    .toArray()
}
export async function saveAttempt(attempt: ExerciseAttempt): Promise<void> {
  await database.transaction(
    'rw',
    [database.exerciseAttempts, database.studyEvents],
    async () => {
      await database.exerciseAttempts.add(attempt)
      await database.studyEvents.add({
        id: crypto.randomUUID(),
        language: attempt.language,
        kind: 'exercise',
        occurredAt: attempt.attemptedAt,
      })
    },
  )
}
