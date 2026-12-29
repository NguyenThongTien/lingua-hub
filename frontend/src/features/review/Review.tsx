import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LearningProgress } from '../../core/database/database'
import { speak, speechSupported } from '../../core/speech/speech'
import type { Settings } from '../../core/storage/settings'
import type { CustomConversation } from '../conversation/custom'
import type { CustomListening } from '../listening/custom'
import { getReviewCatalog, type ReviewContent } from './catalog'
import { contentKey, isDue, type Bookmark } from './model'
import { loadReviewData, saveReview, setBookmark } from './repository'

type View = 'due' | 'bookmarks' | 'all'
type Loaded = {
  bookmarks: Bookmark[]
  progress: LearningProgress[]
  conversations: CustomConversation[]
  listening: CustomListening[]
}
export function Review({
  settings,
  initialView = 'due',
}: {
  settings: Settings
  initialView?: View
}) {
  const { t } = useTranslation()
  const language = settings.learningLanguage
  const [data, setData] = useState<Loaded | null>(null)
  const [view, setView] = useState<View>(initialView)
  const [error, setError] = useState(false)
  const [speechError, setSpeechError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [revealed, setRevealed] = useState<string[]>([])
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    let active = true
    void loadReviewData(language)
      .then(([bookmarks, progress, conversations, listening]) => {
        if (active) setData({ bookmarks, progress, conversations, listening })
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => {
      active = false
    }
  }, [language])
  let items: ReviewContent[]
  try {
    items = getReviewCatalog(
      language,
      settings.interfaceLanguage,
      data?.conversations,
      data?.listening,
    )
  } catch {
    return (
      <p className="notice error" role="alert">
        {t('reviewDataError')}
      </p>
    )
  }
  const keyOf = (item: ReviewContent) =>
    contentKey(language, item.type, item.id)
  const progressFor = (item: ReviewContent) =>
    data?.progress.find(
      (entry) => entry.contentType === item.type && entry.contentId === item.id,
    )
  const bookmarked = (item: ReviewContent) =>
    data?.bookmarks.some((entry) => entry.id === keyOf(item)) ?? false
  const visible = items.filter(
    (item) =>
      view === 'all' ||
      (view === 'bookmarks' ? bookmarked(item) : isDue(progressFor(item), now)),
  )
  async function refresh() {
    const [bookmarks, progress, conversations, listening] =
      await loadReviewData(language)
    setData({ bookmarks, progress, conversations, listening })
    setNow(() => Date.now())
  }
  async function toggleBookmark(item: ReviewContent) {
    setBusy(true)
    setError(false)
    try {
      await setBookmark(language, item.type, item.id, !bookmarked(item))
      await refresh()
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  async function review(item: ReviewContent, remembered: boolean) {
    setBusy(true)
    setError(false)
    try {
      await saveReview(language, item.type, item.id, remembered)
      await refresh()
      setRevealed((current) => current.filter((key) => key !== keyOf(item)))
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  function play(item: ReviewContent) {
    try {
      speak(item.speech ?? item.title, {
        language,
        rate: settings.speechRate,
        voiceURI: settings.voiceURI,
      })
      setSpeechError(false)
    } catch {
      setSpeechError(true)
    }
  }
  return (
    <section aria-labelledby="review-page-heading">
      <h1 id="review-page-heading">{t('reviewPage')}</h1>
      <p>{t('reviewIntro')}</p>
      <div className="review-tabs" aria-label={t('reviewPage')}>
        {(['due', 'bookmarks', 'all'] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={view === item}
            onClick={() => {
              setView(item)
              setRevealed([])
            }}
          >
            {t(
              item === 'due'
                ? 'reviewDueTab'
                : item === 'bookmarks'
                  ? 'bookmarks'
                  : 'reviewAllTab',
            )}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="notice error">
          {t('reviewStorageError')}
        </p>
      )}
      {speechError && (
        <p role="alert" className="notice error">
          {t('speechError')}
        </p>
      )}
      {data === null && !error && <p className="notice">{t('load')}</p>}
      {data && visible.length === 0 && (
        <p className="notice">
          {t(
            view === 'due'
              ? 'reviewNoneDue'
              : view === 'bookmarks'
                ? 'noBookmarks'
                : 'reviewNoContent',
          )}
        </p>
      )}
      {data && (
        <div className="vocabulary-list">
          {visible.map((item) => {
            const id = keyOf(item)
            const shown = revealed.includes(id)
            const progress = progressFor(item)
            return (
              <article className="review-card" key={id}>
                <div>
                  <small>
                    {item.topic} · {t(`reviewType_${item.type}`)}
                  </small>
                  <h2>{item.title}</h2>
                  {shown && <p className="review-answer">{item.answer}</p>}
                  {progress?.nextReviewAt && (
                    <small>
                      {t('reviewNext')}:{' '}
                      {new Date(progress.nextReviewAt).toLocaleString(
                        settings.interfaceLanguage,
                      )}
                    </small>
                  )}
                </div>
                <div className="vocabulary-actions">
                  <button
                    type="button"
                    disabled={busy}
                    aria-pressed={bookmarked(item)}
                    onClick={() => void toggleBookmark(item)}
                  >
                    {bookmarked(item) ? t('removeBookmark') : t('addBookmark')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRevealed((current) =>
                        shown
                          ? current.filter((entry) => entry !== id)
                          : [...current, id],
                      )
                    }
                  >
                    {shown ? t('reviewHide') : t('reviewReveal')}
                  </button>
                  <button
                    type="button"
                    disabled={!speechSupported()}
                    onClick={() => play(item)}
                  >
                    {t('pronounce')}
                  </button>
                  {shown && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void review(item, false)}
                      >
                        {t('reviewAgain')}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void review(item, true)}
                      >
                        {t('reviewRemembered')}
                      </button>
                    </>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
