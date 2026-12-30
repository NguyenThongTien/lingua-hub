import { getCatalogData } from '../../core/content/repository.ts'
import {
  validateContentMetadata,
  type ContentMetadata,
} from '../../core/content/metadata.ts'
import type { LearningLanguage } from '../../core/database/database.ts'
import type { InterfaceLanguage } from '../../core/storage/settings.ts'
import { getTopics } from '../topics/catalog.ts'
import { getConversations } from '../conversation/catalog.ts'

type Localized = Record<InterfaceLanguage, string>
export interface ListeningItem {
  metadata?: ContentMetadata
  id: string
  language: LearningLanguage
  topicId: string
  title: Localized
  category?: Localized
  sourceConversationId?: string
  transcript: string
  translation: Localized
}
function localized(value: unknown): value is Localized {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const item = value as Record<string, unknown>
  return ['vi', 'en', 'zh'].every(
    (key) => typeof item[key] === 'string' && item[key].trim().length > 0,
  )
}
export function parseListening(
  data: unknown,
  language: LearningLanguage,
  topicIds: readonly string[],
): ListeningItem[] {
  if (!Array.isArray(data)) throw new Error('Invalid listening catalog')
  const ids = new Set<string>()
  return data.map((value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw new Error('Invalid listening item')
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
      (item.sourceConversationId !== undefined &&
        (typeof item.sourceConversationId !== 'string' ||
          !item.sourceConversationId.startsWith(`${language}-`))) ||
      typeof item.transcript !== 'string' ||
      !item.transcript.trim() ||
      !localized(item.translation)
    )
      throw new Error('Invalid listening item')
    validateContentMetadata(item.metadata, language, topicIds)
    ids.add(item.id)
    return item as unknown as ListeningItem
  })
}
const catalogCache = new Map<string, ListeningItem[]>()

export function getListening(
  language: LearningLanguage,
  topicId: string,
): ListeningItem[] {
  const cacheKey = JSON.stringify([language, topicId])
  const cached = catalogCache.get(cacheKey)
  if (cached) return cached.filter((item) => item.topicId === topicId)
  const items = parseListening(
    getCatalogData(language, 'listening', topicId),
    language,
    getTopics(language).map((topic) => topic.id),
  )
  const conversationIds = new Set(
    getConversations(language, topicId).map((conversation) => conversation.id),
  )
  if (
    items.some(
      (item) =>
        item.sourceConversationId &&
        !conversationIds.has(item.sourceConversationId),
    )
  )
    throw new Error('Invalid listening source conversation link')
  catalogCache.set(cacheKey, items)
  return items.filter((item) => item.topicId === topicId)
}
