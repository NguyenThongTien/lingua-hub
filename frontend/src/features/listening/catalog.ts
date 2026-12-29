import english from '../../content/en/listening.json' with { type: 'json' }
import chinese from '../../content/zh/listening.json' with { type: 'json' }
import type { LearningLanguage } from '../../core/database/database.ts'
import type { InterfaceLanguage } from '../../core/storage/settings.ts'
import { getTopics } from '../topics/catalog.ts'

type Localized = Record<InterfaceLanguage, string>
export interface ListeningItem {
  id: string
  language: LearningLanguage
  topicId: string
  title: Localized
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
      typeof item.transcript !== 'string' ||
      !item.transcript.trim() ||
      !localized(item.translation)
    )
      throw new Error('Invalid listening item')
    ids.add(item.id)
    return item as unknown as ListeningItem
  })
}
export function getListening(
  language: LearningLanguage,
  topicId: string,
): ListeningItem[] {
  return parseListening(
    language === 'en' ? english : chinese,
    language,
    getTopics(language).map((topic) => topic.id),
  ).filter((item) => item.topicId === topicId)
}
