import { database, type LearningLanguage } from '../../core/database/database'
import { contentKey } from '../review/model'
import type { CustomListening } from './custom'
export function loadCustomListening(
  language: LearningLanguage,
  topicId: string,
): Promise<CustomListening[]> {
  return database.customListening
    .where('[language+topicId]')
    .equals([language, topicId])
    .toArray()
}
export async function saveCustomListening(
  item: CustomListening,
): Promise<void> {
  await database.customListening.add(item)
}
export async function deleteCustomListening(
  language: LearningLanguage,
  id: string,
): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.customListening,
      database.learningProgress,
      database.bookmarks,
      database.reviewItems,
      database.reviewHistory,
    ],
    async () => {
      await database.customListening.delete(id)
      const progress = await database.learningProgress
        .where('[language+contentType+contentId]')
        .equals([language, 'LISTENING', id])
        .first()
      if (progress) await database.learningProgress.delete(progress.id)
      const key = contentKey(language, 'LISTENING', id)
      await database.bookmarks.delete(key)
      await database.reviewItems.delete(key)
      await database.reviewHistory
        .where('language')
        .equals(language)
        .filter(
          (entry) =>
            entry.contentType === 'LISTENING' && entry.contentId === id,
        )
        .delete()
    },
  )
}
