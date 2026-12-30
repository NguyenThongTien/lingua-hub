import type { Topic } from './catalog.ts'

// Keep older topic IDs resolvable for saved links, progress and review.
export function visibleTopics(topics: readonly Topic[]): Topic[] {
  return topics.filter((topic) => !topic.id.startsWith('zh-hsk2021-'))
}
