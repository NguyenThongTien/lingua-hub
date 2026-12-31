import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getContentIndex } from '../../core/content/index'
import type { ContentType, LearningLanguage } from '../../core/database/database'
import type { Settings } from '../../core/storage/settings'
import { Vocabulary } from '../vocabulary/Vocabulary'
import { Phrases } from '../phrases/Phrases'
import { Grammar } from '../grammar/Grammar'
import { Conversations } from '../conversation/Conversations'
import { ConversationLibrary } from '../conversation/ConversationLibrary'
import { Listening } from '../listening/Listening'
import { ListeningLibrary } from '../listening/ListeningLibrary'
import { Exercises } from '../exercises/Exercises'
import { getLevels, getTopic, getTopics, type Topic } from './catalog'
import { topicsWithContentType, visibleTopics } from './visibility'
import { ContentGate } from '../../core/content/ContentGate'

import { contentSections, type ContentSection } from './sections'

const contentTypeBySection: Record<ContentSection, ContentType> = {
  vocabulary: 'VOCABULARY',
  chunks: 'CHUNK',
  sentencePatterns: 'SENTENCE_PATTERN',
  grammar: 'GRAMMAR',
  conversations: 'CONVERSATION',
  listening: 'LISTENING',
  exercises: 'VOCABULARY',
}

const vocabularyTopicsWithOwnLevelFilters = new Set([
  'en-ngsl-common',
  'en-ngsl-gr',
])

export function Topics({
  settings,
  initialTopicId,
  initialContentId,
  onBackToList,
  section,
  onOpenSection,
}: {
  settings: Settings
  initialTopicId?: string | null
  initialContentId?: string
  onBackToList?: () => void
  section?: ContentSection
  onOpenSection?: (section: ContentSection, topicId: string) => void
}) {
  const language = settings.learningLanguage
  const interfaceLanguage = settings.interfaceLanguage
  const { t } = useTranslation()
  const [filters, setFilters] = useState<Record<LearningLanguage, string>>({
    en: '',
    zh: '',
  })
  const [selected, setSelected] = useState<
    Record<LearningLanguage, string | null>
  >(() => ({
    en: settings.learningLanguage === 'en' ? (initialTopicId ?? null) : null,
    zh: settings.learningLanguage === 'zh' ? (initialTopicId ?? null) : null,
  }))
  const [initialConversationId, setInitialConversationId] = useState<
    string | null
  >(section === 'conversations' ? (initialContentId ?? null) : null)
  const [initialListeningId, setInitialListeningId] = useState<string | null>(
    section === 'listening' ? (initialContentId ?? null) : null,
  )
  const [openDetail, setOpenDetail] = useState<{
    topic: string
    section: ContentSection | undefined
  } | null>(null)
  const level = filters[language]
  let topics: Topic[]
  let aggregateTopics: Topic[]
  let topic
  try {
    const contentIndex = getContentIndex(language)
    const allTopics = visibleTopics(getTopics(language))
    const sectionTopics = section
      ? topicsWithContentType(
          allTopics,
          contentIndex,
          contentTypeBySection[section],
        )
      : allTopics
    const hasFeatureAggregate =
      section === 'chunks' ||
      section === 'sentencePatterns' ||
      section === 'grammar'
    aggregateTopics = hasFeatureAggregate
      ? sectionTopics
      : sectionTopics.filter((item) => item.level === 'UNCLASSIFIED')
    topics = level
      ? sectionTopics.filter((item) => item.level === level)
      : sectionTopics
    topic = selected[language]
      ? getTopic(language, selected[language])
      : undefined
  } catch {
    return (
      <p role="alert" className="notice error">
        {t('topicsError')}
      </p>
    )
  }
  if (topic) {
    const indexedTypes = getContentIndex(language)[topic.id] ?? []
    const availableSections = contentSections.filter((item) =>
      indexedTypes.some(([type]) => type === contentTypeBySection[item]),
    )
    const initialDetail =
      !!initialContentId &&
      (section === 'chunks' ||
        section === 'sentencePatterns' ||
        section === 'grammar')
    const showingDetail =
      (openDetail?.topic === topic.id && openDetail.section === section) ||
      initialDetail
    return (
      <section
        key="detail"
        className="topic-detail"
        aria-label={topic.title[interfaceLanguage]}
      >
        {!showingDetail && (
          <button
            className="topic-back"
            onClick={() => {
              setSelected((current) => ({ ...current, [language]: null }))
              setInitialConversationId(null)
              setInitialListeningId(null)
              onBackToList?.()
              window.scrollTo({ top: 0 })
            }}
          >
            {section === 'conversations'
              ? t('backToConversationCatalog')
              : section === 'listening'
                ? t('backToListeningCatalog')
                : t('backToTopics')}
          </button>
        )}
        <div
          className={`topic-card${section === 'vocabulary' || section === 'sentencePatterns' || section === 'chunks' || section === 'grammar' ? ' topic-card-wide' : ''}`}
        >
          {!showingDetail && (
            <>
              {!vocabularyTopicsWithOwnLevelFilters.has(topic.id) && (
                <span className="topic-level">
                  {topic.level === 'UNCLASSIFIED'
                    ? t('unclassifiedLevel')
                    : topic.level}
                </span>
              )}
              <h1 id="topic-detail-heading">
                {topic.title[interfaceLanguage]}
              </h1>
              <p>{topic.description[interfaceLanguage]}</p>
            </>
          )}
          {!section && (
            <>
              <h2>{t('topicGoals')}</h2>
              <ul>
                {topic.goals[interfaceLanguage].map((goal) => (
                  <li key={goal}>{goal}</li>
                ))}
              </ul>
              <div className="topic-sections">
                {availableSections.map((item) => (
                  <button
                    type="button"
                    className="topic-open"
                    key={item}
                    onClick={() => onOpenSection?.(item, topic.id)}
                  >
                    {t(item)}
                  </button>
                ))}
              </div>
            </>
          )}
          {section && (
            <ContentGate language={language} topicId={topic.id}>
              {section === 'vocabulary' && (
                <Vocabulary
                  key={`${language}:${topic.id}`}
                  topicId={topic.id}
                  settings={settings}
                  initialItemId={initialContentId}
                />
              )}
              {(section === 'chunks' || section === 'sentencePatterns') && (
                <Phrases
                  key={`${language}:${topic.id}:${section}`}
                  topicId={topic.id}
                  settings={settings}
                  type={section === 'chunks' ? 'CHUNK' : 'SENTENCE_PATTERN'}
                  initialItemId={initialContentId}
                  onDetailChange={(open) =>
                    setOpenDetail(open ? { topic: topic.id, section } : null)
                  }
                />
              )}
              {section === 'grammar' && (
                <Grammar
                  key={`${language}:${topic.id}`}
                  topicId={topic.id}
                  settings={settings}
                  initialItemId={initialContentId}
                  onDetailChange={(open) =>
                    setOpenDetail(open ? { topic: topic.id, section } : null)
                  }
                />
              )}
              {section === 'conversations' && (
                <Conversations
                  key={`${language}:${topic.id}`}
                  topicId={topic.id}
                  settings={settings}
                  initialConversationId={initialConversationId ?? undefined}
                />
              )}
              {section === 'listening' && (
                <Listening
                  key={`${language}:${topic.id}`}
                  topicId={topic.id}
                  settings={settings}
                  initialListeningId={initialListeningId ?? undefined}
                />
              )}
              {section === 'exercises' && (
                <Exercises
                  key={`${language}:${topic.id}`}
                  topicId={topic.id}
                  settings={settings}
                />
              )}
            </ContentGate>
          )}
        </div>
      </section>
    )
  }
  if (section === 'conversations') {
    return (
      <ConversationLibrary
        topics={topics}
        settings={settings}
        onOpen={(topicId, conversationId) => {
          setSelected((current) => ({ ...current, [language]: topicId }))
          setInitialConversationId(conversationId)
          window.scrollTo({ top: 0 })
        }}
      />
    )
  }

  if (section === 'listening') {
    return (
      <ListeningLibrary
        topics={topics}
        settings={settings}
        onOpen={(topicId, listeningId) => {
          setSelected((current) => ({ ...current, [language]: topicId }))
          setInitialListeningId(listeningId)
          window.scrollTo({ top: 0 })
        }}
      />
    )
  }

  const topicGroups = getLevels(language)
    .filter((item) => item !== 'UNCLASSIFIED')
    .map((item) => ({
      level: item,
      topics: topics.filter((entry) => entry.level === item),
    }))
    .filter((group) => group.topics.length > 0)
  const renderTopicCard = (item: Topic) => (
    <article className="topic-card" key={item.id}>
      <h2>{item.title[interfaceLanguage]}</h2>
      <p>{item.description[interfaceLanguage]}</p>
      <button
        className="topic-open"
        onClick={() => setSelected({ ...selected, [language]: item.id })}
        aria-label={`${t('viewTopic')}: ${item.title[interfaceLanguage]}`}
      >
        {t('viewTopic')}
      </button>
    </article>
  )
  const renderAggregateTopicGroup = () =>
    aggregateTopics.length > 0 ? (
      <details
        className="topic-level-group topic-aggregate-group"
        aria-label={`${t('aggregate')} · ${t(section ?? 'topics')}`}
      >
        <summary className="topic-level-group-heading topic-aggregate-summary">
          <span className="topic-level">{t('aggregate')}</span>
          <span className="topic-aggregate-hint">{t('aggregateExpand')}</span>
          <span className="topic-aggregate-chevron" aria-hidden="true">
            ⌄
          </span>
        </summary>
        <div className="topic-grid">
          {aggregateTopics.map(renderTopicCard)}
        </div>
      </details>
    ) : null

  return (
    <section key="list" aria-labelledby="topics-heading">
      <div className="topics-header">
        <div>
          <h1 id="topics-heading">{t(section ?? 'topics')}</h1>
          <p>{t('topicsIntro')}</p>
        </div>
        <label>
          {t('filterLevel')}
          <select
            value={level}
            onChange={(event) =>
              setFilters({ ...filters, [language]: event.target.value })
            }
          >
            <option value="">{t('allLevels')}</option>
            {getLevels(language).map((item) => (
              <option key={item} value={item}>
                {item === 'UNCLASSIFIED' ? t('unclassifiedLevel') : item}
              </option>
            ))}
          </select>
        </label>
      </div>
      {topics.length === 0 && aggregateTopics.length === 0 ? (
        <p className="notice">{t('noTopics')}</p>
      ) : (
        <div className="topic-level-groups">
          {renderAggregateTopicGroup()}
          {topicGroups.map((group) => (
            <section
              className="topic-level-group"
              key={group.level}
              aria-label={group.level}
            >
              <h2 className="topic-level-group-heading">
                <span className="topic-level">{group.level}</span>
              </h2>
              <div className="topic-grid">
                {group.topics.map(renderTopicCard)}
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  )
}
