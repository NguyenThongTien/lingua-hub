import type { LearningLanguage } from '../../core/database/database.ts'
import type { ExerciseKind } from './exercise-model.ts'
export interface ExerciseAttempt {
  id: string
  language: LearningLanguage
  topicId: string
  exerciseId: string
  kind: ExerciseKind
  response: string
  correct: boolean
  attemptedAt: string
}
