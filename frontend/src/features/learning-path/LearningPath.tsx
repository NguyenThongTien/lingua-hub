import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LearningProgress } from '../../core/database/database'
import type { Settings } from '../../core/storage/settings'
import { activityStreak, getLearningPath } from './model'
import { loadPathData } from './repository'

type Data = { progress: LearningProgress[]; timestamps: string[] }
export function LearningPath({
  settings,
  onOpenTopic,
}: {
  settings: Settings
  onOpenTopic: (topicId: string) => void
}) {
  const { t } = useTranslation()
  const language = settings.learningLanguage
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState(false)
  const [now] = useState(() => new Date())
  useEffect(() => {
    let active = true
    void loadPathData(language)
      .then(([progress, events, reviews, attempts]) => {
        if (active)
          setData({
            progress,
            timestamps: [
              ...events.map((item) => item.occurredAt),
              ...reviews.map((item) => item.reviewedAt),
              ...attempts.map((item) => item.attemptedAt),
              ...progress.flatMap((item) =>
                item.lastStudiedAt ? [item.lastStudiedAt] : [],
              ),
            ],
          })
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => {
      active = false
    }
  }, [language])
  let path
  try {
    path = getLearningPath(language, data?.progress ?? [])
  } catch {
    return (
      <p role="alert" className="notice error">
        {t('pathDataError')}
      </p>
    )
  }
  const level =
    language === 'en' ? settings.englishLevel : settings.chineseLevel
  const total = path.reduce((sum, item) => sum + item.total, 0)
  const completed = path.reduce((sum, item) => sum + item.completed, 0)
  const streak = activityStreak(data?.timestamps ?? [], now)
  return (
    <section aria-labelledby="path-heading">
      <h1 id="path-heading">{t('learningPath')}</h1>
      <p>{t('pathIntro')}</p>
      {error && (
        <p role="alert" className="notice error">
          {t('pathLoadError')}
        </p>
      )}
      {!error && !data && <p className="notice">{t('load')}</p>}
      {data && (
        <>
          <div className="path-summary">
            <article className="card">
              <span>{t('pathCompleted')}</span>
              <strong>
                {completed} / {total}
              </strong>
            </article>
            <article className="card">
              <span>{t('currentStreak')}</span>
              <strong>{streak.current}</strong>
              <small>{t('streakDays')}</small>
            </article>
            <article className="card">
              <span>{t('activeDays')}</span>
              <strong>{streak.activeDays}</strong>
              <small>{t('streakDays')}</small>
            </article>
          </div>
          <p className="footnote">{t('activityNote')}</p>
          {path.length === 0 ? (
            <p className="notice">{t('noPath')}</p>
          ) : (
            <ol className="path-list">
              {path.map((item) => (
                <li key={item.topic.id}>
                  <article className="path-card">
                    <div>
                      <span className="topic-level">
                        {item.topic.level === 'UNCLASSIFIED'
                          ? t('unclassifiedLevel')
                          : item.topic.level}
                      </span>
                      {item.topic.level === level && (
                        <span className="path-recommended">
                          {t('yourLevel')}
                        </span>
                      )}
                      <h2>{item.topic.title[settings.interfaceLanguage]}</h2>
                      <p>
                        {item.topic.description[settings.interfaceLanguage]}
                      </p>
                      <label htmlFor={`path-${item.topic.id}`}>
                        {t('topicProgress', {
                          completed: item.completed,
                          total: item.total,
                        })}
                      </label>
                      <progress
                        id={`path-${item.topic.id}`}
                        max={100}
                        value={item.percent}
                      >
                        {item.percent}%
                      </progress>
                      <small>{item.percent}%</small>
                    </div>
                    <button
                      type="button"
                      className="topic-open"
                      onClick={() => onOpenTopic(item.topic.id)}
                      aria-label={`${t('viewTopic')}: ${item.topic.title[settings.interfaceLanguage]}`}
                    >
                      {t('viewTopic')}
                    </button>
                  </article>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  )
}
