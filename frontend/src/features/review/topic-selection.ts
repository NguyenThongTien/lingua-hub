import type { LearningProgress } from '../../core/database/database.ts'
import type { IndexedContent } from '../../core/content/index.ts'
import type { CustomConversation } from '../conversation/custom.ts'
import type { CustomListening } from '../listening/custom.ts'
import { isDue, type Bookmark } from './model.ts'

type ReviewData = {
  progress: readonly LearningProgress[]
  bookmarks: readonly Bookmark[]
  conversations: readonly CustomConversation[]
  listening: readonly CustomListening[]
}

export function selectReviewTopics(
  view: 'due' | 'bookmarks',
  index: Readonly<Record<string, readonly IndexedContent[]>>,
  data: ReviewData,
  now: number,
): string[] {
  const wanted = new Set(
    (view === 'due'
      ? data.progress.filter((item) => isDue(item, now))
      : data.bookmarks
    ).map((item) => JSON.stringify([item.contentType, item.contentId])),
  )
  const topics = new Set<string>()
  for (const [topic, entries] of Object.entries(index)) {
    if (entries.some(([type, id]) => wanted.has(JSON.stringify([type, id]))))
      topics.add(topic)
  }
  for (const item of data.conversations)
    if (wanted.has(JSON.stringify(['CONVERSATION', item.id])))
      topics.add(item.topicId)
  for (const item of data.listening)
    if (wanted.has(JSON.stringify(['LISTENING', item.id])))
      topics.add(item.topicId)
  return [...topics].sort()
}
