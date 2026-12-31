import type { Topic } from './catalog.ts'
import type { ContentType } from '../../core/database/database.ts'

// Keep older topic IDs resolvable for saved links, progress and review.
export function visibleTopics(topics: readonly Topic[]): Topic[] {
  return topics.filter((topic) => !topic.id.startsWith('zh-hsk2021-'))
}

export function topicsWithContentType(
  topics: readonly Topic[],
  index: Record<string, readonly (readonly [ContentType, string])[]>,
  type: ContentType,
): Topic[] {
  return topics.filter((topic) =>
    index[topic.id]?.some(([contentType]) => contentType === type),
  )
}
