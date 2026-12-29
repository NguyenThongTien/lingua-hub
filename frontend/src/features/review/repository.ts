import {
  database,
  type ContentType,
  type LearningLanguage,
} from '../../core/database/database'
import { recordContentStudy } from '../../core/progress/study'
import {
  contentKey,
  scheduleReview,
  type Bookmark,
  type ReviewHistory,
  type ReviewState,
} from './model'

export function loadReviewData(language: LearningLanguage) {
  return Promise.all([
    database.bookmarks.where('language').equals(language).toArray(),
    database.learningProgress.where('language').equals(language).toArray(),
    database.customConversations
      .where('[language+topicId]')
      .between([language, ''], [language, '\uffff'], true, true)
      .toArray(),
    database.customListening
      .where('[language+topicId]')
      .between([language, ''], [language, '\uffff'], true, true)
      .toArray(),
  ])
}
export async function setBookmark(
  language: LearningLanguage,
  contentType: ContentType,
  contentId: string,
  enabled: boolean,
): Promise<void> {
  const id = contentKey(language, contentType, contentId)
  if (enabled) {
    const item: Bookmark = {
      id,
      language,
      contentType,
      contentId,
      createdAt: new Date().toISOString(),
    }
    await database.bookmarks.put(item)
  } else await database.bookmarks.delete(id)
}
export async function saveReview(
  language: LearningLanguage,
  contentType: ContentType,
  contentId: string,
  remembered: boolean,
): Promise<void> {
  const id = contentKey(language, contentType, contentId)
  await database.transaction(
    'rw',
    database.learningProgress,
    database.reviewItems,
    database.reviewHistory,
    database.studyEvents,
    async () => {
      const [state, existing] = await Promise.all([
        database.reviewItems.get(id),
        database.learningProgress
          .where('[language+contentType+contentId]')
          .equals([language, contentType, contentId])
          .first(),
      ])
      const now = new Date()
      const schedule = scheduleReview(state?.streak ?? 0, remembered, now)
      const progress =
        existing ??
        recordContentStudy(
          undefined,
          language,
          contentType,
          contentId,
          now.toISOString(),
        )
      const nextState: ReviewState = {
        id,
        language,
        contentType,
        contentId,
        ...schedule,
      }
      const history: ReviewHistory = {
        id: crypto.randomUUID(),
        language,
        contentType,
        contentId,
        remembered,
        reviewedAt: now.toISOString(),
        nextReviewAt: schedule.nextReviewAt,
      }
      await database.learningProgress.put({
        ...progress,
        nextReviewAt: schedule.nextReviewAt,
      })
      await database.reviewItems.put(nextState)
      await database.reviewHistory.add(history)
      await database.studyEvents.add({
        id: crypto.randomUUID(),
        language,
        kind: 'review',
        occurredAt: now.toISOString(),
      })
    },
  )
}
