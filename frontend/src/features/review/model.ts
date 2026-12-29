import type {
  ContentType,
  LearningLanguage,
  LearningProgress,
} from '../../core/database/database.ts'

export interface Bookmark {
  id: string
  language: LearningLanguage
  contentType: ContentType
  contentId: string
  createdAt: string
}
export interface ReviewState {
  id: string
  language: LearningLanguage
  contentType: ContentType
  contentId: string
  streak: number
  nextReviewAt: string
}
export interface ReviewHistory {
  id: string
  language: LearningLanguage
  contentType: ContentType
  contentId: string
  remembered: boolean
  reviewedAt: string
  nextReviewAt: string
}
export function contentKey(
  language: LearningLanguage,
  contentType: ContentType,
  contentId: string,
): string {
  return JSON.stringify([language, contentType, contentId])
}
export function isDue(
  progress: LearningProgress | undefined,
  now: number,
): boolean {
  if (!progress || progress.status === 'NOT_STARTED') return false
  if (!progress.nextReviewAt) return true
  const timestamp = Date.parse(progress.nextReviewAt)
  return !Number.isFinite(timestamp) || timestamp <= now
}
export function scheduleReview(
  previousStreak: number,
  remembered: boolean,
  now: Date,
): { streak: number; nextReviewAt: string } {
  if (!Number.isFinite(now.getTime())) throw new Error('Invalid review time')
  const streak = remembered
    ? Math.max(
        0,
        Math.floor(Number.isFinite(previousStreak) ? previousStreak : 0),
      ) + 1
    : 0
  const days = remembered ? [1, 3, 7, 14, 30][Math.min(streak - 1, 4)] : 1
  return {
    streak,
    nextReviewAt: new Date(now.getTime() + days * 86400000).toISOString(),
  }
}
