import type { InterfaceLanguage } from '../../core/storage/settings'
import type { ContentSection } from '../topics/sections'

export type SearchResult = {
  id: string
  topicId: string
  type: ContentSection
  level: string
  title: Record<InterfaceLanguage, string>
  summary: Record<InterfaceLanguage, string>
  search: string
}

export type SearchCriteria = {
  query: string
  level?: string
  type?: ContentSection | ''
  interfaceLanguage: InterfaceLanguage
  limit?: number
}

function normalize(value: string) {
  return value.normalize('NFKC').trim().toLocaleLowerCase()
}

export function searchItems(
  entries: readonly SearchResult[],
  criteria: SearchCriteria,
) {
  const query = normalize(criteria.query)
  const tokens = query.split(/\s+/).filter(Boolean)
  if (!tokens.length) return { results: [], total: 0, hasMore: false }

  const matches = entries.filter(
    (entry) =>
      (!criteria.level || entry.level === criteria.level) &&
      (!criteria.type || entry.type === criteria.type) &&
      tokens.every((token) => entry.search.includes(token)),
  )
  const interfaceLanguage = criteria.interfaceLanguage
  matches.sort((left, right) => {
    const leftTitle = normalize(left.title[interfaceLanguage])
    const rightTitle = normalize(right.title[interfaceLanguage])
    const leftRank =
      leftTitle === query ? 0 : leftTitle.startsWith(query) ? 1 : 2
    const rightRank =
      rightTitle === query ? 0 : rightTitle.startsWith(query) ? 1 : 2
    return leftRank - rightRank || leftTitle.localeCompare(rightTitle)
  })

  const limit = Math.max(1, criteria.limit ?? 100)
  return {
    results: matches.slice(0, limit),
    total: matches.length,
    hasMore: matches.length > limit,
  }
}
