import { database, type LearningLanguage } from '../../core/database/database'
import { contentKey } from '../review/model'
import type { CustomConversation } from './custom'

export function loadCustomConversations(
  language: LearningLanguage,
  topicId: string,
): Promise<CustomConversation[]> {
  return database.customConversations
    .where('[language+topicId]')
    .equals([language, topicId])
    .toArray()
}
export async function saveCustomConversation(
  item: CustomConversation,
): Promise<void> {
  await database.customConversations.add(item)
}
export async function deleteCustomConversation(
  language: LearningLanguage,
  id: string,
): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.customConversations,
      database.learningProgress,
      database.bookmarks,
      database.reviewItems,
      database.reviewHistory,
    ],
    async () => {
      await database.customConversations.delete(id)
      const progress = await database.learningProgress
        .where('[language+contentType+contentId]')
        .equals([language, 'CONVERSATION', id])
        .first()
      if (progress) await database.learningProgress.delete(progress.id)
      const key = contentKey(language, 'CONVERSATION', id)
      await database.bookmarks.delete(key)
      await database.reviewItems.delete(key)
      await database.reviewHistory
        .where('language')
        .equals(language)
        .filter(
          (entry) =>
            entry.contentType === 'CONVERSATION' && entry.contentId === id,
        )
        .delete()
    },
  )
}
