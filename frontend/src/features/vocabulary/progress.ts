import type {
  LearningLanguage,
  LearningProgress,
} from '../../core/database/database.ts'
import { recordContentStudy } from '../../core/progress/study.ts'

export function recordStudy(
  existing: LearningProgress | undefined,
  language: LearningLanguage,
  contentId: string,
  now: string,
): LearningProgress {
  return recordContentStudy(existing, language, 'VOCABULARY', contentId, now)
}
