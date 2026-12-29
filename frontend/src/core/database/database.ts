import Dexie, { type EntityTable } from 'dexie'
import type { CustomConversation } from '../../features/conversation/custom'
import type { CustomListening } from '../../features/listening/custom'
import type { ExerciseAttempt } from '../../features/exercises/attempt'
import type { StudyEvent } from '../../features/learning-path/model'
import type {
  Bookmark,
  ReviewState,
  ReviewHistory,
} from '../../features/review/model'

export type LearningLanguage = 'en' | 'zh'
export type ContentType =
  | 'VOCABULARY'
  | 'CHUNK'
  | 'SENTENCE_PATTERN'
  | 'GRAMMAR'
  | 'CONVERSATION'
  | 'LISTENING'
export type LearningStatus =
  'NOT_STARTED' | 'LEARNING' | 'COMPLETED' | 'MASTERED'

export interface LearningProgress {
  id: string
  contentId: string
  language: LearningLanguage
  contentType: ContentType
  status: LearningStatus
  studyCount: number
  correctCount: number
  incorrectCount: number
  lastStudiedAt?: string
  nextReviewAt?: string
}

// The compound index isolates progress for each language and content type.
export class LinguaDatabase extends Dexie {
  learningProgress!: EntityTable<LearningProgress, 'id'>
  customConversations!: EntityTable<CustomConversation, 'id'>
  customListening!: EntityTable<CustomListening, 'id'>
  exerciseAttempts!: EntityTable<ExerciseAttempt, 'id'>
  bookmarks!: EntityTable<Bookmark, 'id'>
  reviewItems!: EntityTable<ReviewState, 'id'>
  reviewHistory!: EntityTable<ReviewHistory, 'id'>
  studyEvents!: EntityTable<StudyEvent, 'id'>

  constructor(name = 'lingua-hub') {
    super(name)
    this.version(1).stores({
      learningProgress:
        'id, &[language+contentType+contentId], language, status, nextReviewAt',
    })
    this.version(2).stores({
      customConversations: 'id, [language+topicId]',
    })
    this.version(3).stores({
      customListening: 'id, [language+topicId]',
    })
    this.version(4).stores({
      exerciseAttempts:
        'id, [language+topicId], [language+exerciseId], attemptedAt',
    })
    this.version(5).stores({
      bookmarks: 'id, language',
      reviewItems: 'id, language, nextReviewAt',
      reviewHistory: 'id, language, reviewedAt',
    })
    this.version(6).stores({
      studyEvents: 'id, language, occurredAt',
    })
  }
}

export const database = new LinguaDatabase()
