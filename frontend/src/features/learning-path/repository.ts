import { database, type LearningLanguage } from '../../core/database/database'

export function loadPathData(language: LearningLanguage) {
  return Promise.all([
    database.learningProgress.where('language').equals(language).toArray(),
    database.studyEvents.where('language').equals(language).toArray(),
    database.reviewHistory.where('language').equals(language).toArray(),
    database.exerciseAttempts
      .filter((item) => item.language === language)
      .toArray(),
  ])
}
