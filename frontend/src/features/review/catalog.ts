import type {
  ContentType,
  LearningLanguage,
} from '../../core/database/database.ts'
import type { InterfaceLanguage } from '../../core/storage/settings.ts'
import type { CustomConversation } from '../conversation/custom.ts'
import type { CustomListening } from '../listening/custom.ts'
import { getConversations } from '../conversation/catalog.ts'
import { getGrammar } from '../grammar/catalog.ts'
import { getListening } from '../listening/catalog.ts'
import { getPhrases } from '../phrases/catalog.ts'
import { getTopics } from '../topics/catalog.ts'
import { getVocabulary } from '../vocabulary/catalog.ts'

export interface ReviewContent {
  id: string
  language: LearningLanguage
  type: ContentType
  topic: string
  title: string
  answer: string
  speech?: string
}
export function getReviewCatalog(
  language: LearningLanguage,
  locale: InterfaceLanguage,
  customConversations: readonly CustomConversation[] = [],
  customListening: readonly CustomListening[] = [],
): ReviewContent[] {
  return getTopics(language).flatMap((topic) => {
    const topicName = topic.title[locale]
    const base = { language, topic: topicName }
    return [
      ...getVocabulary(language, topic.id).map((item): ReviewContent => ({
        ...base,
        id: item.id,
        type: 'VOCABULARY',
        title: item.word,
        answer: item.meaning[locale],
        speech: item.word,
      })),
      ...getPhrases(language, topic.id).map((item): ReviewContent => ({
        ...base,
        id: item.id,
        type: item.type,
        title: item.text,
        answer: item.meaning[locale],
        speech: item.example ?? item.text,
      })),
      ...getGrammar(language, topic.id).map((item): ReviewContent => ({
        ...base,
        id: item.id,
        type: 'GRAMMAR',
        title: item.title[locale],
        answer: `${item.explanation[locale]} ${item.examples[0].text}`,
        speech: item.examples[0].text,
      })),
      ...getConversations(language, topic.id).map((item): ReviewContent => ({
        ...base,
        id: item.id,
        type: 'CONVERSATION',
        title: item.title[locale],
        answer: item.lines
          .map((line) => `${line.role}: ${line.text}`)
          .join('\n'),
        speech: item.lines.map((line) => line.text).join(' '),
      })),
      ...getListening(language, topic.id).map((item): ReviewContent => ({
        ...base,
        id: item.id,
        type: 'LISTENING',
        title: item.title[locale],
        answer: item.transcript,
        speech: item.transcript,
      })),
      ...customConversations
        .filter(
          (item) => item.language === language && item.topicId === topic.id,
        )
        .map((item): ReviewContent => ({
          ...base,
          id: item.id,
          type: 'CONVERSATION',
          title: item.title,
          answer: item.lines
            .map((line) => `${line.role}: ${line.text}`)
            .join('\n'),
          speech: item.lines.map((line) => line.text).join(' '),
        })),
      ...customListening
        .filter(
          (item) => item.language === language && item.topicId === topic.id,
        )
        .map((item): ReviewContent => ({
          ...base,
          id: item.id,
          type: 'LISTENING',
          title: item.title,
          answer: item.transcript,
          speech: item.transcript,
        })),
    ]
  })
}
