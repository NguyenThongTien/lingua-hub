import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LearningLanguage } from '../../core/database/database'
import type { Settings } from '../../core/storage/settings'
import { Vocabulary } from '../vocabulary/Vocabulary'
import { Phrases } from '../phrases/Phrases'
import { Grammar } from '../grammar/Grammar'
import { Conversations } from '../conversation/Conversations'
import { ConversationLibrary } from '../conversation/ConversationLibrary'
import { Listening } from '../listening/Listening'
import { ListeningLibrary } from '../listening/ListeningLibrary'
import { Exercises } from '../exercises/Exercises'
import { getLevels, getTopic, getTopics } from './catalog'
import { visibleTopics } from './visibility'
import { ContentGate } from '../../core/content/ContentGate'

import { contentSections, type ContentSection } from './sections'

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
  let topics
  let topic
  try {
    topics = visibleTopics(getTopics(language, level))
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
              <span className="topic-level">
                {topic.level === 'UNCLASSIFIED'
                  ? t('unclassifiedLevel')
                  : topic.level}
              </span>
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
                {contentSections.map((item) => (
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
      {topics.length === 0 ? (
        <p className="notice">{t('noTopics')}</p>
      ) : (
        <div className="topic-grid">
          {topics.map((topic) => (
            <article className="topic-card" key={topic.id}>
              <span className="topic-level">
                {topic.level === 'UNCLASSIFIED'
                  ? t('unclassifiedLevel')
                  : topic.level}
              </span>
              <h2>{topic.title[interfaceLanguage]}</h2>
              <p>{topic.description[interfaceLanguage]}</p>
              <button
                className="topic-open"
                onClick={() =>
                  setSelected({ ...selected, [language]: topic.id })
                }
                aria-label={`${t('viewTopic')}: ${topic.title[interfaceLanguage]}`}
              >
                {t('viewTopic')}
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
