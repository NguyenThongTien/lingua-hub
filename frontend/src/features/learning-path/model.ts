import type {
  LearningLanguage,
  LearningProgress,
} from '../../core/database/database.ts'
import { getLevels, getTopics, type Topic } from '../topics/catalog.ts'
import { visibleTopics } from '../topics/visibility.ts'
import { getContentIndex } from '../../core/content/index.ts'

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
  const index = getContentIndex(language)
  const completedKeys = new Set(
    progress
      .filter(
        (entry) =>
          entry.language === language &&
          (entry.status === 'COMPLETED' || entry.status === 'MASTERED'),
      )
      .map((entry) => JSON.stringify([entry.contentType, entry.contentId])),
  )
  return visibleTopics(getTopics(language))
    .map((topic) => {
      const contents = index[topic.id]
      if (!contents) throw new Error('Missing topic index')
      const completed = contents.filter(([type, id]) =>
        completedKeys.has(JSON.stringify([type, id])),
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
