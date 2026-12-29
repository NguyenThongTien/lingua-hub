import type { LearningLanguage } from '../../core/database/database'
import {
  loadContentProgress,
  saveContentStudy,
} from '../../core/progress/repository'

export function loadVocabularyProgress(language: LearningLanguage) {
  return loadContentProgress(language, ['VOCABULARY'])
}

export function saveVocabularyStudy(
  language: LearningLanguage,
  contentId: string,
) {
  return saveContentStudy(language, 'VOCABULARY', contentId)
}
