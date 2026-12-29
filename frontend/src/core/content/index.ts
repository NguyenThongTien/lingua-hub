import type { ContentType, LearningLanguage } from '../database/database.ts'

export type IndexedContent = readonly [ContentType, string]
type TopicIndex = Record<string, IndexedContent[]>
const indexes = new Map<LearningLanguage, TopicIndex>()
const requests = new Map<LearningLanguage, Promise<void>>()
const types = new Set<ContentType>([
  'VOCABULARY',
  'CHUNK',
  'SENTENCE_PATTERN',
  'GRAMMAR',
  'CONVERSATION',
  'LISTENING',
])

export function parseContentIndex(
  data: unknown,
  language: LearningLanguage,
): TopicIndex {
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw new Error('Invalid content index')
  const value = data as Record<string, unknown>
  if (
    value.version !== 1 ||
    value.language !== language ||
    !value.topics ||
    typeof value.topics !== 'object' ||
    Array.isArray(value.topics)
  )
    throw new Error('Invalid content index')
  const topics = value.topics as Record<string, unknown>
  const result: TopicIndex = Object.create(null) as TopicIndex
  for (const [topic, entries] of Object.entries(topics)) {
    if (!topic.startsWith(`${language}-`) || !Array.isArray(entries))
      throw new Error('Invalid indexed topic')
    const seen = new Set<string>()
    result[topic] = entries.map((entry: unknown): IndexedContent => {
      if (
        !Array.isArray(entry) ||
        entry.length !== 2 ||
        typeof entry[0] !== 'string' ||
        !types.has(entry[0] as ContentType) ||
        typeof entry[1] !== 'string' ||
        !entry[1].startsWith(`${language}-`)
      )
        throw new Error('Invalid indexed content')
      const key = JSON.stringify(entry)
      if (seen.has(key)) throw new Error('Duplicate indexed content')
      seen.add(key)
      return [entry[0] as ContentType, entry[1]]
    })
  }
  return result
}

export function loadContentIndex(language: LearningLanguage): Promise<void> {
  if (indexes.has(language)) return Promise.resolve()
  const existing = requests.get(language)
  if (existing) return existing
  const load =
    typeof window === 'undefined'
      ? import(/* @vite-ignore */ `../../content/index/${language}.json`, {
          with: { type: 'json' },
        })
      : language === 'en'
        ? import('../../content/index/en.json')
        : import('../../content/index/zh.json')
  const request = load
    .then((module) => {
      indexes.set(language, parseContentIndex(module.default, language))
    })
    .finally(() => {
      requests.delete(language)
    })
  requests.set(language, request)
  return request
}

export function getContentIndex(language: LearningLanguage): TopicIndex {
  const index = indexes.get(language)
  if (!index) throw new Error(`Content index is not loaded for ${language}`)
  return index
}
