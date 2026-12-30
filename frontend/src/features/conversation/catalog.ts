import { getCatalogData } from '../../core/content/repository.ts'
import {
  validateContentMetadata,
  type ContentMetadata,
} from '../../core/content/metadata.ts'
import type { LearningLanguage } from '../../core/database/database.ts'
import type { InterfaceLanguage } from '../../core/storage/settings.ts'
import { getTopics } from '../topics/catalog.ts'

type Localized = Record<InterfaceLanguage, string>
export type Role = 'A' | 'B'
export interface ConversationLine {
  role: Role
  text: string
  translation: Localized
}
export interface Conversation {
  metadata?: ContentMetadata
  id: string
  language: LearningLanguage
  topicId: string
  title: Localized
  category?: Localized
  lines: ConversationLine[]
}

function localized(value: unknown): value is Localized {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return ['vi', 'en', 'zh'].every(
    (key) => typeof record[key] === 'string' && record[key].trim().length > 0,
  )
}

export function parseConversations(
  data: unknown,
  language: LearningLanguage,
  topicIds: readonly string[],
): Conversation[] {
  if (!Array.isArray(data)) throw new Error('Invalid conversation catalog')
  const ids = new Set<string>()
  return data.map((value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw new Error('Invalid conversation')
    const item = value as Record<string, unknown>
    if (
      typeof item.id !== 'string' ||
      !item.id.startsWith(`${language}-`) ||
      item.id.length <= language.length + 1 ||
      ids.has(item.id) ||
      item.language !== language ||
      typeof item.topicId !== 'string' ||
      !topicIds.includes(item.topicId) ||
      !localized(item.title) ||
      (item.category !== undefined && !localized(item.category)) ||
      !Array.isArray(item.lines) ||
      item.lines.length < 2 ||
      !item.lines.every((value: unknown) => {
        if (!value || typeof value !== 'object' || Array.isArray(value))
          return false
        const line = value as Record<string, unknown>
        return (
          (line.role === 'A' || line.role === 'B') &&
          typeof line.text === 'string' &&
          line.text.trim().length > 0 &&
          localized(line.translation)
        )
      }) ||
      !item.lines.some((line: ConversationLine) => line.role === 'A') ||
      !item.lines.some((line: ConversationLine) => line.role === 'B')
    )
      throw new Error('Invalid conversation')
    validateContentMetadata(item.metadata, language, topicIds)
    ids.add(item.id)
    return item as unknown as Conversation
  })
}

const catalogCache = new Map<string, Conversation[]>()

export function getConversations(
  language: LearningLanguage,
  topicId: string,
): Conversation[] {
  const cacheKey = JSON.stringify([language, topicId])
  const cached = catalogCache.get(cacheKey)
  if (cached) return cached.filter((item) => item.topicId === topicId)
  const items = parseConversations(
    getCatalogData(language, 'conversations', topicId),
    language,
    getTopics(language).map((topic) => topic.id),
  )
  catalogCache.set(cacheKey, items)
  return items.filter((item) => item.topicId === topicId)
}
