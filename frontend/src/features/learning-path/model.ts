import type {
  ContentType,
  LearningLanguage,
  LearningProgress,
} from '../../core/database/database.ts'
import { getConversations } from '../conversation/catalog.ts'
import { getGrammar } from '../grammar/catalog.ts'
import { getListening } from '../listening/catalog.ts'
import { getPhrases } from '../phrases/catalog.ts'
import { getLevels, getTopics, type Topic } from '../topics/catalog.ts'
import { getVocabulary } from '../vocabulary/catalog.ts'

export interface StudyEvent {
  id: string
  language: LearningLanguage
  occurredAt: string
  kind: 'study' | 'review' | 'exercise'
}
export interface PathTopic {
  topic: Topic
  total: number
  completed: number
  percent: number
}
export function getLearningPath(
  language: LearningLanguage,
  progress: readonly LearningProgress[],
): PathTopic[] {
  const levels = getLevels(language)
  return getTopics(language)
    .map((topic) => {
      const contents: { id: string; type: ContentType }[] = [
        ...getVocabulary(language, topic.id).map((item) => ({
          id: item.id,
          type: 'VOCABULARY' as const,
        })),
        ...getPhrases(language, topic.id).map((item) => ({
          id: item.id,
          type: item.type,
        })),
        ...getGrammar(language, topic.id).map((item) => ({
          id: item.id,
          type: 'GRAMMAR' as const,
        })),
        ...getConversations(language, topic.id).map((item) => ({
          id: item.id,
          type: 'CONVERSATION' as const,
        })),
        ...getListening(language, topic.id).map((item) => ({
          id: item.id,
          type: 'LISTENING' as const,
        })),
      ]
      const completed = contents.filter((item) =>
        progress.some(
          (entry) =>
            entry.language === language &&
            entry.contentType === item.type &&
            entry.contentId === item.id &&
            (entry.status === 'COMPLETED' || entry.status === 'MASTERED'),
        ),
      ).length
      return {
        topic,
        total: contents.length,
        completed,
        percent: contents.length
          ? Math.round((completed / contents.length) * 100)
          : 0,
      }
    })
    .sort(
      (a, b) => levels.indexOf(a.topic.level) - levels.indexOf(b.topic.level),
    )
}

// Calendar days use the device's local timezone, including across daylight-saving changes.
export function localDayIndex(date: Date): number {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000,
  )
}
export function activityStreak(
  timestamps: readonly string[],
  now: Date,
): { current: number; activeDays: number; today: boolean } {
  if (!Number.isFinite(now.getTime())) throw new Error('Invalid date')
  const today = localDayIndex(now)
  const days = new Set<number>()
  for (const timestamp of timestamps) {
    const date = new Date(timestamp)
    if (!Number.isFinite(date.getTime()) || date.getTime() > now.getTime())
      continue
    const day = localDayIndex(date)
    if (day <= today) days.add(day)
  }
  let cursor = days.has(today) ? today : today - 1
  let current = 0
  while (days.has(cursor)) {
    current++
    cursor--
  }
  return { current, activeDays: days.size, today: days.has(today) }
}
