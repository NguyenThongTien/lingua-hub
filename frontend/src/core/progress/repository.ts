import {
  database,
  type ContentType,
  type LearningLanguage,
  type LearningProgress,
} from '../database/database'
import { recordContentStudy } from './study'

export function loadContentProgress(
  language: LearningLanguage,
  contentTypes: ContentType[],
): Promise<LearningProgress[]> {
  return database.learningProgress
    .where('language')
    .equals(language)
    .filter((item) => contentTypes.includes(item.contentType))
    .toArray()
}

export async function saveContentStudy(
  language: LearningLanguage,
  contentType: ContentType,
  contentId: string,
): Promise<LearningProgress> {
  return database.transaction(
    'rw',
    [database.learningProgress, database.studyEvents],
    async () => {
      const existing = await database.learningProgress
        .where('[language+contentType+contentId]')
        .equals([language, contentType, contentId])
        .first()
      const now = new Date().toISOString()
      const next = recordContentStudy(
        existing,
        language,
        contentType,
        contentId,
        now,
      )
      await database.learningProgress.put(next)
      await database.studyEvents.add({
        id: crypto.randomUUID(),
        language,
        kind: 'study',
        occurredAt: now,
      })
      return next
    },
  )
}
