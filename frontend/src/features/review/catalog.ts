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

const relationLabels: Record<string, Record<InterfaceLanguage, string>> = {
  object_of: { vi: 'Động từ + tân ngữ', en: 'Verb + object', zh: '动词 + 宾语' },
  subject_of: { vi: 'Chủ ngữ + động từ', en: 'Subject + verb', zh: '主语 + 动词' },
  modifier: { vi: 'Từ bổ nghĩa + từ chính', en: 'Modifier + base', zh: '修饰语 + 中心词' },
  preposition: { vi: 'Cấu trúc giới từ', en: 'Preposition pattern', zh: '介词结构' },
  'ADV ADJ*': { vi: 'Trạng từ + tính từ', en: 'Adverb + adjective', zh: '副词 + 形容词' },
  'ADV V*': { vi: 'Trạng từ + động từ', en: 'Adverb + verb', zh: '副词 + 动词' },
  'V* ADV': { vi: 'Động từ + trạng từ', en: 'Verb + adverb', zh: '动词 + 副词' },
}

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
            answer:
              item.meaning[locale] ??
              item.meaning.en ??
              item.meaning.zh ??
              item.meaning.vi ??
              (item.examples?.length ? item.examples.join('\n') : undefined) ??
              item.example ??
              (item.sourceRelation
                ? (relationLabels[item.sourceRelation]?.[locale] ??
                  item.sourceRelation)
                : '') ??
              '',
            speech: item.examples?.[0] ?? item.example ?? item.text,
            reviewStatus: item.metadata?.reviewStatus,
          })),
        ...getGrammar(language, topic.id)
          .filter((item) => included('GRAMMAR', item.id))
          .map((item): ReviewContent => ({
            ...base,
            id: item.id,
            type: 'GRAMMAR',
            title:
              item.title[locale] ??
              item.title.en ??
              item.title.zh ??
              item.title.vi ??
              '',
            answer: `${item.explanation[locale] ?? item.explanation.en ?? item.explanation.zh ?? item.explanation.vi ?? ''} ${item.examples[0]?.text ?? ''}`,
            speech: item.examples[0]?.text,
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
