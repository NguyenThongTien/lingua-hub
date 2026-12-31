import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { useTranslation } from 'react-i18next'
import {
  contentSections,
  type ContentSection,
} from './features/topics/sections'
import { Sidebar, type Page } from './features/navigation/Sidebar'
import { isDue } from './features/review/model'
import { database, type LearningProgress } from './core/database/database'
import {
  availableVoices,
  deviceVoice,
  speechSupported,
} from './core/speech/speech'
import { ContentGate } from './core/content/ContentGate'
import { SearchLibrary } from './features/search/SearchLibrary'
import {
  readSettings,
  writeSettings,
  type Settings,
} from './core/storage/settings'

const Topics = lazy(() =>
  import('./features/topics/Topics').then((module) => ({
    default: module.Topics,
  })),
)
const Review = lazy(() =>
  import('./features/review/Review').then((module) => ({
    default: module.Review,
  })),
)
const LearningPath = lazy(() =>
  import('./features/learning-path/LearningPath').then((module) => ({
    default: module.LearningPath,
  })),
)

class ContentErrorBoundary extends Component<
  { children: ReactNode; message: string },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <p role="alert" className="notice error">
        {this.props.message}
      </p>
    ) : (
      this.props.children
    )
  }
}

function App() {
  const { t, i18n } = useTranslation()
  const [settings, setSettings] = useState(readSettings)
  const [page, setPage] = useState<Page>('dashboard')
  const [searchQuery, setSearchQuery] = useState('')
  const [initialTopicId, setInitialTopicId] = useState<string | null>(null)
  const [initialContent, setInitialContent] = useState<{
    section: ContentSection
    id: string
  } | null>(null)
  const [topicsViewVersion, setTopicsViewVersion] = useState(0)
  const [progress, setProgress] = useState<LearningProgress[] | null>(null)
  const [progressError, setProgressError] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [referenceTime, setReferenceTime] = useState(() => Date.now())

  useEffect(() => {
    void i18n.changeLanguage(settings.interfaceLanguage)
    document.documentElement.lang = settings.interfaceLanguage
  }, [i18n, settings.interfaceLanguage])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark =
        settings.theme === 'dark' ||
        (settings.theme === 'system' && media.matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [settings.theme])

  useEffect(() => {
    let active = true
    void database.learningProgress
      .where('language')
      .equals(settings.learningLanguage)
      .toArray()
      .then((items: LearningProgress[]) => {
        if (active) {
          setProgress(items)
          setProgressError(false)
          setReferenceTime(Date.now())
        }
      })
      .catch(() => {
        if (active) setProgressError(true)
      })
    return () => {
      active = false
    }
  }, [settings.learningLanguage, page])

  useEffect(() => {
    if (!speechSupported()) return
    const update = () => setVoices(availableVoices())
    update()
    window.speechSynthesis.addEventListener('voiceschanged', update)
    return () =>
      window.speechSynthesis.removeEventListener('voiceschanged', update)
  }, [])

  function updateSettings(patch: Partial<Settings>) {
    const next = { ...settings, ...patch }
    try {
      writeSettings(next)
      if (next.learningLanguage !== settings.learningLanguage) {
        setProgress(null)
        setProgressError(false)
      }
      setSettings(next)
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }

  const filteredVoices = voices.filter((voice) =>
    voice.lang.toLowerCase().startsWith(settings.learningLanguage),
  )
  const studied =
    progress?.filter((item) => item.status !== 'NOT_STARTED').length ?? 0
  const learning =
    progress?.filter((item) => item.status === 'LEARNING').length ?? 0
  const due = progress?.filter((item) => isDue(item, referenceTime)).length ?? 0

  return (
    <div className="app-shell">
      <Sidebar
        page={page}
        onNavigate={(next) => {
          setInitialTopicId(null)
          setInitialContent(null)
          setTopicsViewVersion((version) => version + 1)
          setPage(next)
          window.scrollTo({ top: 0 })
        }}
      />
      <div className="workspace">
        <header className="topbar">
          <span>
            {t(
              page === 'progressPage'
                ? 'progress'
                : page === 'reviewPage'
                  ? 'reviewPageShort'
                  : page,
            )}
          </span>
          <form
            className="global-search"
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              setInitialTopicId(null)
              setInitialContent(null)
              setPage('search')
              window.scrollTo({ top: 0 })
            }}
          >
            <label className="visually-hidden" htmlFor="global-search-input">
              {t('search')}
            </label>
            <input
              id="global-search-input"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t('searchPlaceholder')}
              autoComplete="off"
            />
            <button type="submit" aria-label={t('searchSubmit')}>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m16 16 5 5" />
              </svg>
            </button>
          </form>
          <label className="language-switch">
            {t('language')}
            <select
              value={settings.learningLanguage}
              onChange={(event) =>
                updateSettings({
                  learningLanguage: event.target
                    .value as Settings['learningLanguage'],
                  voiceURI: null,
                })
              }
            >
              <option value="en">{t('english')}</option>
              <option value="zh">{t('chinese')}</option>
            </select>
          </label>
        </header>
        <main className="content">
          <ContentErrorBoundary
            key={`${page}:${settings.learningLanguage}`}
            message={t('contentLoadError')}
          >
            <Suspense
              fallback={<p className="notice">{t('contentLoading')}</p>}
            >
              {saveError && (
                <p role="alert" className="notice error">
                  {t('saveError')}
                </p>
              )}
              {page === 'search' ? (
                <ContentGate
                  language={settings.learningLanguage}
                  scope="topics"
                >
                  <SearchLibrary
                    key={settings.learningLanguage}
                    settings={settings}
                    query={searchQuery}
                    progress={progress}
                    progressError={progressError}
                    onOpen={(section, topicId, itemId) => {
                      setInitialTopicId(topicId)
                      setInitialContent({ section, id: itemId })
                      setPage(section)
                      window.scrollTo({ top: 0 })
                    }}
                  />
                </ContentGate>
              ) : page === 'dashboard' ? (
                <>
                  <section className="hero">
                    <p className="eyebrow">
                      {t('title')} ·{' '}
                      {settings.learningLanguage === 'en'
                        ? t('english')
                        : t('chinese')}
                    </p>
                    <h1>{t('welcome')}</h1>
                    <p>{t('intro')}</p>
                    <div className="goal-pill">
                      {t('dailyGoal')} · {settings.dailyGoalMinutes}{' '}
                      {t('minutes')}
                    </div>
                  </section>
                  <section aria-labelledby="progress-heading">
                    <div className="section-title">
                      <h2 id="progress-heading">{t('progress')}</h2>
                    </div>
                    {progressError ? (
                      <p role="alert" className="notice error">
                        {t('error')}
                      </p>
                    ) : progress === null ? (
                      <p className="notice">{t('load')}</p>
                    ) : (
                      <>
                        <div className="stats">
                          <article className="card">
                            <span>{t('learned')}</span>
                            <strong>{studied}</strong>
                          </article>
                          <article className="card">
                            <span>{t('inProgress')}</span>
                            <strong>{learning}</strong>
                          </article>
                          <article className="card">
                            <span>{t('review')}</span>
                            <strong>{due}</strong>
                          </article>
                        </div>
                        {progress.length === 0 && (
                          <p className="notice">{t('empty')}</p>
                        )}
                      </>
                    )}
                  </section>
                  <p className="footnote">{t('coming')}</p>
                </>
              ) : page === 'topics' ||
                contentSections.includes(page as ContentSection) ? (
                <ContentGate
                  language={settings.learningLanguage}
                  scope={
                    page === 'conversations'
                      ? 'conversations'
                      : page === 'listening'
                        ? 'listening'
                        : 'topics'
                  }
                >
                  <Topics
                    key={topicsViewVersion}
                    settings={settings}
                    section={
                      page === 'topics' ? undefined : (page as ContentSection)
                    }
                    initialTopicId={initialTopicId}
                    initialContentId={
                      initialContent?.section === page
                        ? initialContent.id
                        : undefined
                    }
                    onBackToList={() => setInitialTopicId(null)}
                    onOpenSection={(section, id) => {
                      setInitialTopicId(id)
                      setPage(section)
                      window.scrollTo({ top: 0 })
                    }}
                  />
                </ContentGate>
              ) : page === 'learningPath' || page === 'progressPage' ? (
                <ContentGate language={settings.learningLanguage} scope="path">
                  <LearningPath
                    key={settings.learningLanguage}
                    settings={settings}
                    onOpenTopic={(id) => {
                      setInitialTopicId(id)
                      setPage('topics')
                    }}
                  />
                </ContentGate>
              ) : page === 'reviewPage' || page === 'bookmarks' ? (
                <ContentGate language={settings.learningLanguage} scope="path">
                  <Review
                    key={`${settings.learningLanguage}:${page}`}
                    settings={settings}
                    initialView={page === 'bookmarks' ? 'bookmarks' : 'due'}
                  />
                </ContentGate>
              ) : (
                <section className="settings-panel">
                  <h1>{t('settings')}</h1>
                  <div className="settings-grid">
                    <label>
                      {t('interface')}
                      <select
                        value={settings.interfaceLanguage}
                        onChange={(e) =>
                          updateSettings({
                            interfaceLanguage: e.target
                              .value as Settings['interfaceLanguage'],
                          })
                        }
                      >
                        <option value="vi">{t('vietnamese')}</option>
                        <option value="en">{t('english')}</option>
                        <option value="zh">{t('chinese')}</option>
                      </select>
                    </label>
                    <label>
                      {t('language')}
                      <select
                        value={settings.learningLanguage}
                        onChange={(e) =>
                          updateSettings({
                            learningLanguage: e.target
                              .value as Settings['learningLanguage'],
                            voiceURI: null,
                          })
                        }
                      >
                        <option value="en">{t('english')}</option>
                        <option value="zh">{t('chinese')}</option>
                      </select>
                    </label>
                    <label>
                      {t('theme')}
                      <select
                        value={settings.theme}
                        onChange={(e) =>
                          updateSettings({
                            theme: e.target.value as Settings['theme'],
                          })
                        }
                      >
                        <option value="light">{t('light')}</option>
                        <option value="dark">{t('dark')}</option>
                        <option value="system">{t('system')}</option>
                      </select>
                    </label>
                    <label>
                      {t('goal')}
                      <input
                        type="number"
                        min="1"
                        max="1440"
                        value={settings.dailyGoalMinutes}
                        onChange={(e) => {
                          const value = e.currentTarget.valueAsNumber
                          if (
                            Number.isFinite(value) &&
                            value >= 1 &&
                            value <= 1440
                          )
                            updateSettings({ dailyGoalMinutes: value })
                        }}
                      />
                    </label>
                    <label>
                      {t('rate')}
                      <input
                        type="range"
                        min="0.5"
                        max="2"
                        step="0.1"
                        value={settings.speechRate}
                        onChange={(e) =>
                          updateSettings({ speechRate: Number(e.target.value) })
                        }
                      />
                      <span>{settings.speechRate.toFixed(1)}×</span>
                    </label>
                    <label>
                      {t('voice')}
                      <select
                        value={settings.voiceURI ?? ''}
                        onChange={(e) =>
                          updateSettings({ voiceURI: e.target.value || null })
                        }
                      >
                        <option value="">{t('autoVoice')}</option>
                        <option value={deviceVoice}>{t('defaultVoice')}</option>
                        {filteredVoices.map((voice) => (
                          <option key={voice.voiceURI} value={voice.voiceURI}>
                            {voice.name} ({voice.lang})
                          </option>
                        ))}
                      </select>
                      {filteredVoices.length === 0 && (
                        <small>{t('noVoice')}</small>
                      )}
                    </label>
                    <label>
                      {t('englishLevel')}
                      <select
                        value={settings.englishLevel}
                        onChange={(e) =>
                          updateSettings({ englishLevel: e.target.value })
                        }
                      >
                        {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((level) => (
                          <option key={level}>{level}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {t('chineseLevel')}
                      <select
                        value={settings.chineseLevel}
                        onChange={(e) =>
                          updateSettings({ chineseLevel: e.target.value })
                        }
                      >
                        {['HSK1', 'HSK2', 'HSK3', 'HSK4', 'HSK5', 'HSK6'].map(
                          (level) => (
                            <option key={level}>{level}</option>
                          ),
                        )}
                      </select>
                    </label>
                  </div>
                  <div className="toggles">
                    {(
                      [
                        'showTranslation',
                        'showPhonetic',
                        'autoPlayAudio',
                      ] as const
                    ).map((key, index) => (
                      <label key={key}>
                        <input
                          type="checkbox"
                          checked={settings[key]}
                          onChange={(e) =>
                            updateSettings({ [key]: e.target.checked })
                          }
                        />
                        {t(['translation', 'phonetic', 'autoplay'][index])}
                      </label>
                    ))}
                  </div>
                </section>
              )}
            </Suspense>
          </ContentErrorBoundary>
        </main>
      </div>
    </div>
  )
}
export default App
