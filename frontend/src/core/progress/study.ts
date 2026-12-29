import type {
  ContentType,
  LearningLanguage,
  LearningProgress,
} from '../database/database.ts'

export function recordContentStudy(
  existing: LearningProgress | undefined,
  language: LearningLanguage,
  contentType: ContentType,
  contentId: string,
  now: string,
): LearningProgress {
  if (
    existing &&
    (existing.language !== language ||
      existing.contentId !== contentId ||
      existing.contentType !== contentType)
  )
    throw new Error('Mismatched progress')
  return {
    ...existing,
    id: existing?.id ?? `${language}:${contentType}:${contentId}`,
    contentId,
    language,
    contentType,
    status: existing?.status === 'MASTERED' ? 'MASTERED' : 'COMPLETED',
    studyCount: (existing?.studyCount ?? 0) + 1,
    correctCount: existing?.correctCount ?? 0,
    incorrectCount: existing?.incorrectCount ?? 0,
    lastStudiedAt: now,
  }
}
