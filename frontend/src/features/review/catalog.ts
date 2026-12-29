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
  referenceUrl?: string
  reviewStatus?: 'pending' | 'reviewed' | 'rejected'
}
export function getReviewCatalog(
  language: LearningLanguage,
  locale: InterfaceLanguage,
  customConversations: readonly CustomConversation[] = [],
  customListening: readonly CustomListening[] = [],
  topicFilter?: ReadonlySet<string>,
  contentFilter?: ReadonlySet<string>,
): ReviewContent[] {
  const seenVocabulary = new Set<string>()
  const included = (type: ContentType, id: string) =>
    !contentFilter || contentFilter.has(JSON.stringify([type, id]))
  return getTopics(language)
    .filter((topic) => !topicFilter || topicFilter.has(topic.id))
    .flatMap((topic) => {
      const topicName = topic.title[locale]
      const base = { language, topic: topicName }
      return [
        ...getVocabulary(language, topic.id)
          .filter((item) => {
            if (!included('VOCABULARY', item.id) || seenVocabulary.has(item.id))
              return false
            seenVocabulary.add(item.id)
            return true
          })
          .map((item): ReviewContent => ({
            ...base,
            id: item.id,
            type: 'VOCABULARY',
            title: item.word,
            answer:
              item.meaning[locale] ??
              (locale === 'vi'
                ? item.dictionaryReference?.senses
                    .slice(0, 3)
                    .map(
                      (sense) =>
                        `${sense.partOfSpeech}: ${sense.glosses.join('; ')}`,
                    )
                    .join('\n')
                : '') ??
              '',
            referenceUrl:
              !item.meaning[locale] &&
              locale === 'vi' &&
              item.dictionaryReference?.senses.length
                ? item.dictionaryReference.entryUrl
                : undefined,
            speech: item.word,
            reviewStatus: item.metadata?.reviewStatus,
          })),
        ...getPhrases(language, topic.id)
          .filter((item) => included(item.type, item.id))
          .map((item): ReviewContent => ({
            ...base,
            id: item.id,
            type: item.type,
            title: item.text,
            answer: item.meaning[locale],
            speech: item.example ?? item.text,
            reviewStatus: item.metadata?.reviewStatus,
          })),
        ...getGrammar(language, topic.id)
          .filter((item) => included('GRAMMAR', item.id))
          .map((item): ReviewContent => ({
            ...base,
            id: item.id,
            type: 'GRAMMAR',
            title: item.title[locale],
            answer: `${item.explanation[locale]} ${item.examples[0].text}`,
            speech: item.examples[0].text,
            reviewStatus: item.metadata?.reviewStatus,
          })),
        ...getConversations(language, topic.id)
          .filter((item) => included('CONVERSATION', item.id))
          .map((item): ReviewContent => ({
            ...base,
            id: item.id,
            type: 'CONVERSATION',
            title: item.title[locale],
            answer: item.lines
              .map((line) => `${line.role}: ${line.text}`)
              .join('\n'),
            speech: item.lines.map((line) => line.text).join(' '),
            reviewStatus: item.metadata?.reviewStatus,
          })),
        ...getListening(language, topic.id)
          .filter((item) => included('LISTENING', item.id))
          .map((item): ReviewContent => ({
            ...base,
            id: item.id,
            type: 'LISTENING',
            title: item.title[locale],
            answer: item.transcript,
            speech: item.transcript,
            reviewStatus: item.metadata?.reviewStatus,
          })),
        ...customConversations
          .filter(
            (item) =>
              item.language === language &&
              item.topicId === topic.id &&
              included('CONVERSATION', item.id),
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
            (item) =>
              item.language === language &&
              item.topicId === topic.id &&
              included('LISTENING', item.id),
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
