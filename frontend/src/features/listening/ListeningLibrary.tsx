import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ContentLevel } from '../../core/content/metadata'
import type { Settings } from '../../core/storage/settings'
import { getLevels, type Topic } from '../topics/catalog'
import { getListening } from './catalog'

function levelLabel(topic: Topic, level?: ContentLevel) {
  if (!level || level.system === 'unclassified') return topic.level
  return level.system === 'HSK' ? `HSK${level.level}` : level.level
}

export function ListeningLibrary({
  topics,
  settings,
  onOpen,
}: {
  topics: readonly Topic[]
  settings: Settings
  onOpen: (topicId: string, listeningId: string) => void
}) {
  const { t } = useTranslation()
  const [filter, setFilter] = useState('')
  const entries = topics.flatMap((topic) =>
    getListening(settings.learningLanguage, topic.id).map((item) => ({
      topic,
      item,
      level: levelLabel(topic, item.metadata?.level),
      category:
        item.category?.[settings.interfaceLanguage] ??
        topic.title[settings.interfaceLanguage],
    })),
  )
  const levelOrder = getLevels(settings.learningLanguage)
  const levels = [...new Set(entries.map((entry) => entry.level))].sort(
    (left, right) => levelOrder.indexOf(left) - levelOrder.indexOf(right),
  )
  const filtered = filter
    ? entries.filter((entry) => entry.level === filter)
    : entries
  const grouped = new Map<string, typeof filtered>()
  for (const entry of filtered) {
    const current = grouped.get(entry.category) ?? []
    current.push(entry)
    grouped.set(entry.category, current)
  }

  return (
    <section aria-labelledby="listening-library-heading">
      <header className="topics-header">
        <div>
          <h1 id="listening-library-heading">{t('listening')}</h1>
          <p>{t('listeningLibraryIntro')}</p>
        </div>
        <label>
          {t('filterLevel')}
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="">{t('allLevels')}</option>
            {levels.map((level) => (
              <option value={level} key={level}>
                {level}
              </option>
            ))}
          </select>
        </label>
      </header>
      {grouped.size === 0 ? (
        <p className="notice">{t('noListening')}</p>
      ) : (
        <div className="conversation-library">
          {[...grouped.entries()].map(([category, group]) => (
            <section
              className="conversation-topic-group"
              key={category}
              aria-labelledby={`listening-category-${category}`}
            >
              <div className="section-title">
                <h2 id={`listening-category-${category}`}>{category}</h2>
                <span className="footnote">
                  {t('listeningCount', { count: group.length })}
                </span>
              </div>
              <div className="topic-grid">
                {group.map(({ topic, item, level }) => (
                  <article className="topic-card" key={item.id}>
                    <span className="topic-level">{level}</span>
                    <h3>{item.title[settings.interfaceLanguage]}</h3>
                    <p>
                      {t('listeningLineCount', {
                        count: item.transcript.split('\n').filter(Boolean)
                          .length,
                      })}
                    </p>
                    {item.sourceConversationId && (
                      <small>{t('listeningFromConversation')}</small>
                    )}
                    {item.metadata?.reviewStatus === 'pending' && (
                      <small>{t('listeningPendingReview')}</small>
                    )}
                    <div className="vocabulary-actions">
                      <button
                        type="button"
                        className="topic-open"
                        onClick={() => onOpen(topic.id, item.id)}
                      >
                        {t('openListening')}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  )
}
