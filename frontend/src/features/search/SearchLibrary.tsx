import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LearningLanguage } from '../../core/database/database'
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
  onOpen,
}: {
  settings: Settings
  onOpen: (section: ContentSection, topicId: string, itemId: string) => void
}) {
  const { t } = useTranslation()
  const language = settings.learningLanguage
  const [index, setIndex] = useState<SearchIndex | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState('')
  const [type, setType] = useState<ContentSection | ''>('')
  const interfaceLanguage = settings.interfaceLanguage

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
  const result = useMemo(
    () =>
      searchItems(index?.entries ?? [], {
        query,
        level,
        type,
        interfaceLanguage,
      }),
    [index, interfaceLanguage, level, query, type],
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
        <label className="search-query">
          {t('search')}
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('searchPlaceholder')}
            autoComplete="off"
          />
        </label>
        <label>
          {t('filterLevel')}
          <select
            value={level}
            onChange={(event) => setLevel(event.target.value)}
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
            onChange={(event) =>
              setType(event.target.value as ContentSection | '')
            }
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
            {t('searchResultCount', { count: Math.min(total, matches.length) })}
          </p>
          {matches.length === 0 ? (
            <p className="notice">{t('searchNoResults')}</p>
          ) : (
            <div className="search-results">
              {matches.map((item) => {
                const topic: Topic | undefined = topicById.get(item.topicId)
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
                      <span className="topic-level">{item.level}</span>
                      <span>{t(item.type)}</span>
                    </div>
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
          {hasMore && <p className="footnote">{t('searchLimited')}</p>}
        </>
      )}
    </section>
  )
}
