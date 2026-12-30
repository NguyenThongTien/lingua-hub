import manifest from '../../content/manifest.json' with { type: 'json' }
import type { LearningLanguage } from '../database/database.ts'

type CatalogType =
  | 'topics'
  | 'vocabulary'
  | 'phrases'
  | 'grammar'
  | 'conversations'
  | 'listening'
type CatalogModule = { default: unknown }
export type ContentScope =
  'all' | 'topics' | 'conversations' | 'listening' | { topicId: string }
const types: CatalogType[] = [
  'topics',
  'vocabulary',
  'phrases',
  'grammar',
  'conversations',
  'listening',
]
const browserFiles =
  typeof window === 'undefined'
    ? {}
    : import.meta.glob<CatalogModule>('../../content/{en,zh}/**/*.json')
const loaded = new Map<string, unknown[]>()
const pending = new Map<string, Promise<void>>()

function entriesFor(language: LearningLanguage, scope: ContentScope) {
  return manifest.datasets.filter(
    (item) =>
      item.language === language &&
      (scope === 'all' ||
        item.type === 'topics' ||
        (scope === 'conversations' && item.type === 'conversations') ||
        (scope === 'listening' &&
          (item.type === 'listening' || item.type === 'conversations')) ||
        (typeof scope === 'object' &&
          (item.global || item.topicIds.includes(scope.topicId)))),
  )
}
async function loadFile(
  entry: (typeof manifest.datasets)[number],
): Promise<void> {
  if (loaded.has(entry.path)) return
  const current = pending.get(entry.path)
  if (current) return current
  const request = (async () => {
    if (!types.includes(entry.type as CatalogType))
      throw new Error(`Unknown catalog type: ${entry.type}`)
    const relative = entry.path.replace(/^src\/content\//, '../../content/')
    const loader = browserFiles[relative]
    const module =
      typeof window === 'undefined'
        ? await import(/* @vite-ignore */ relative, { with: { type: 'json' } })
        : loader
          ? await loader()
          : undefined
    if (
      !module ||
      !Array.isArray(module.default) ||
      module.default.length !== entry.count
    )
      throw new Error(`Invalid content file: ${entry.path}`)
    loaded.set(entry.path, module.default)
  })().finally(() => {
    pending.delete(entry.path)
  })
  pending.set(entry.path, request)
  return request
}

export async function loadLearningContent(
  language: LearningLanguage,
  scope: ContentScope = 'all',
): Promise<void> {
  const entries = entriesFor(language, scope)
  if (!entries.some((item) => item.type === 'topics'))
    throw new Error(`Missing topics for ${language}`)
  await Promise.all(entries.map(loadFile))
}

export function getCatalogData(
  language: LearningLanguage,
  type: CatalogType,
  topicId?: string,
): unknown {
  const entries = entriesFor(
    language,
    topicId ? { topicId } : type === 'topics' ? 'topics' : 'all',
  ).filter((entry) => entry.type === type)
  if (entries.some((entry) => !loaded.has(entry.path)))
    throw new Error(`Learning content is not loaded for ${language}/${type}`)
  const items = entries.flatMap((entry) => loaded.get(entry.path) ?? [])
  if (!topicId || type === 'topics') return items
  return items.filter((value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return true
    const item = value as Record<string, unknown>
    if (Array.isArray(item.topicIds)) return item.topicIds.includes(topicId)
    if (typeof item.topicId === 'string') return item.topicId === topicId
    return true
  })
}
