import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type {
  ContentType,
  LearningLanguage,
  LearningProgress,
} from '../../core/database/database'
import type { Settings } from '../../core/storage/settings'
import { getLevels, getTopics, type Topic } from '../topics/catalog'
import type { ContentSection } from '../topics/sections'
import { searchItems, type SearchResult } from './model'

type SearchIndex = {
  version: number
  language: LearningLanguage
  entries: SearchResult[]
}

const resultTypes: ContentSection[] = [
  'vocabulary',
  'chunks',
  'sentencePatterns',
  'grammar',
  'conversations',
  'listening',
]
const contentTypes: Partial<Record<ContentSection, ContentType>> = {
  vocabulary: 'VOCABULARY',
  chunks: 'CHUNK',
  sentencePatterns: 'SENTENCE_PATTERN',
  grammar: 'GRAMMAR',
  conversations: 'CONVERSATION',
  listening: 'LISTENING',
}

async function loadIndex(language: LearningLanguage): Promise<SearchIndex> {
  const response = await fetch(
    `${import.meta.env.BASE_URL}search-index/${language}.json`,
  )
  if (!response.ok) throw new Error('Search index request failed')
  const index = (await response.json()) as SearchIndex
  if (
    index.version !== 1 ||
    index.language !== language ||
    !Array.isArray(index.entries)
  )
    throw new Error('Invalid search index')
  return index
}

export function SearchLibrary({
  settings,
  query,
  progress,
  progressError,
  onOpen,
}: {
  settings: Settings
  query: string
  progress: LearningProgress[] | null
  progressError: boolean
  onOpen: (section: ContentSection, topicId: string, itemId: string) => void
}) {
  const { t } = useTranslation()
  const language = settings.learningLanguage
  const [index, setIndex] = useState<SearchIndex | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [level, setLevel] = useState('')
  const [type, setType] = useState<ContentSection | ''>('')
  const [pagination, setPagination] = useState({ key: '', limit: 100 })
  const interfaceLanguage = settings.interfaceLanguage
  const paginationKey = JSON.stringify([query, level, type])
  const resultLimit = pagination.key === paginationKey ? pagination.limit : 100

  useEffect(() => {
    let active = true
    void loadIndex(language)
      .then((loaded) => {
        if (active) setIndex(loaded)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [language])

  const topics = useMemo(() => getTopics(language), [language])
  const topicById = useMemo(
    () => new Map(topics.map((topic) => [topic.id, topic])),
    [topics],
  )
  const progressById = useMemo(
    () =>
      new Map(
        (progress ?? []).map((item) => [
          JSON.stringify([item.contentType, item.contentId]),
          item,
        ]),
      ),
    [progress],
  )
  const result = useMemo(
    () =>
      searchItems(index?.entries ?? [], {
        query,
        level,
        type,
        interfaceLanguage,
        limit: resultLimit,
      }),
    [index, interfaceLanguage, level, query, resultLimit, type],
  )
  const { results: matches, total, hasMore } = result
  const hasQuery = query.normalize('NFKC').trim().length > 0

  return (
    <section className="search-library" aria-labelledby="search-heading">
      <header className="topics-header">
        <div>
          <h1 id="search-heading">{t('search')}</h1>
          <p>{t('searchIntro')}</p>
        </div>
      </header>
      <div className="search-controls">
        <label>
          {t('filterLevel')}
          <select
            value={level}
            onChange={(event) => {
              setLevel(event.target.value)
            }}
          >
            <option value="">{t('allLevels')}</option>
            {getLevels(language).map((item) => (
              <option value={item} key={item}>
                {item === 'UNCLASSIFIED' ? t('unclassifiedLevel') : item}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('filterContentType')}
          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value as ContentSection | '')
            }}
          >
            <option value="">{t('allContentTypes')}</option>
            {resultTypes.map((item) => (
              <option value={item} key={item}>
                {t(item)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {loading && <p className="notice">{t('searchLoading')}</p>}
      {failed && (
        <p role="alert" className="notice error">
          {t('searchError')}
        </p>
      )}
      {!loading && !failed && !hasQuery && (
        <p className="notice">{t('searchPrompt')}</p>
      )}
      {!loading && !failed && hasQuery && (
        <>
          <p className="footnote" aria-live="polite">
            {t('searchResultCount', { shown: matches.length, total })}
          </p>
          {matches.length === 0 ? (
            <p className="notice">{t('searchNoResults')}</p>
          ) : (
            <div className="search-results">
              {matches.map((item) => {
                const topic: Topic | undefined = topicById.get(item.topicId)
                const contentType = contentTypes[item.type]
                const itemProgress = contentType
                  ? progressById.get(JSON.stringify([contentType, item.id]))
                  : undefined
                const statusLabel = progressError
                  ? t('searchProgressUnavailable')
                  : progress === null
                    ? t('searchProgressLoading')
                    : itemProgress?.status === 'LEARNING'
                      ? t('inProgress')
                      : itemProgress?.status === 'COMPLETED'
                        ? t('searchCompleted')
                        : itemProgress?.status === 'MASTERED'
                          ? t('searchMastered')
                          : t('searchNotStarted')
                const summary =
                  item.summary[interfaceLanguage] ||
                  item.summary[language] ||
                  item.summary.vi ||
                  item.summary.en ||
                  item.summary.zh
                return (
                  <article
                    className="search-result card"
                    key={`${item.type}:${item.id}`}
                  >
                    <div className="search-result-heading">
                      <span className="topic-level">
                        {item.level === 'UNCLASSIFIED'
                          ? t('unclassifiedLevel')
                          : item.level}
                      </span>
                      <span>{t(item.type)}</span>
                    </div>
                    <p className="search-progress">
                      <span className="search-progress-status">
                        {statusLabel}
                      </span>
                      {itemProgress && (
                        <small>
                          {t('searchStudyCount', {
                            count: itemProgress.studyCount,
                          })}
                        </small>
                      )}
                    </p>
                    <h2>{item.title[interfaceLanguage] || item.title.vi}</h2>
                    {summary && <p>{summary.slice(0, 240)}</p>}
                    {topic && (
                      <small>
                        {t('searchTopic')}: {topic.title[interfaceLanguage]}
                      </small>
                    )}
                    <button
                      type="button"
                      className="topic-open"
                      onClick={() => onOpen(item.type, item.topicId, item.id)}
                    >
                      {t('searchOpenItem')}
                    </button>
                  </article>
                )
              })}
            </div>
          )}
          {hasMore && (
            <button
              type="button"
              className="topic-open search-load-more"
              onClick={() =>
                setPagination({ key: paginationKey, limit: resultLimit + 100 })
              }
            >
              {t('searchShowMore')}
            </button>
          )}
        </>
      )}
    </section>
  )
}
