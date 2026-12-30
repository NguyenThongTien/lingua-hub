import { getCatalogData } from '../../core/content/repository.ts'
import type { LearningLanguage } from '../../core/database/database.ts'
import type { InterfaceLanguage } from '../../core/storage/settings.ts'

export interface Topic {
  id: string
  language: LearningLanguage
  level: string
  title: Record<InterfaceLanguage, string>
  description: Record<InterfaceLanguage, string>
  goals: Record<InterfaceLanguage, string[]>
}

const levels: Record<LearningLanguage, readonly string[]> = {
  en: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'UNCLASSIFIED'],
  zh: ['HSK1', 'HSK2', 'HSK3', 'HSK4', 'HSK5', 'HSK6', 'HSK7-9'],
}

function localized(value: unknown): value is Record<InterfaceLanguage, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return ['vi', 'en', 'zh'].every(
    (key) => typeof record[key] === 'string' && record[key].trim().length > 0,
  )
}

function localizedGoals(
  value: unknown,
): value is Record<InterfaceLanguage, string[]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return ['vi', 'en', 'zh'].every((key) => {
    const goals = record[key]
    return (
      Array.isArray(goals) &&
      goals.length > 0 &&
      goals.every(
        (goal: unknown) => typeof goal === 'string' && goal.trim().length > 0,
      )
    )
  })
}

export function parseTopics(
  data: unknown,
  language: LearningLanguage,
): Topic[] {
  if (!Array.isArray(data)) throw new Error('Invalid topic catalog')
  const ids = new Set<string>()
  return data.map((item: unknown) => {
    if (!item || typeof item !== 'object' || Array.isArray(item))
      throw new Error('Invalid topic')
    const topic = item as Record<string, unknown>
    if (
      typeof topic.id !== 'string' ||
      !topic.id.startsWith(`${language}-`) ||
      topic.id.length <= language.length + 1 ||
      ids.has(topic.id) ||
      topic.language !== language ||
      typeof topic.level !== 'string' ||
      !levels[language].includes(topic.level) ||
      !localized(topic.title) ||
      !localized(topic.description) ||
      !localizedGoals(topic.goals)
    )
      throw new Error('Invalid topic')
    ids.add(topic.id)
    return topic as unknown as Topic
  })
}

const topicsByLanguage = new Map<LearningLanguage, Topic[]>()

export function getTopics(language: LearningLanguage, level?: string): Topic[] {
  let topics = topicsByLanguage.get(language)
  if (!topics) {
    topics = parseTopics(getCatalogData(language, 'topics'), language)
    topicsByLanguage.set(language, topics)
  }
  return level ? topics.filter((topic) => topic.level === level) : [...topics]
}

export function getTopic(
  language: LearningLanguage,
  id: string,
): Topic | undefined {
  return getTopics(language).find((topic) => topic.id === id)
}

export function getLevels(language: LearningLanguage): readonly string[] {
  return levels[language]
}
