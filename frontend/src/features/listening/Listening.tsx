import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LearningProgress } from '../../core/database/database'
import {
  loadContentProgress,
  saveContentStudy,
} from '../../core/progress/repository'
import {
  pauseSpeech,
  resumeSpeech,
  speak,
  speechSupported,
  stopSpeech,
  type SpeechPlaybackState,
} from '../../core/speech/speech'
import type { Settings } from '../../core/storage/settings'
import { getListening } from './catalog'
import {
  listeningRate,
  validateCustomListening,
  type CustomListening,
} from './custom'
import {
  deleteCustomListening,
  loadCustomListening,
  saveCustomListening,
} from './repository'

type DisplayItem = {
  id: string
  title: string
  transcript: string
  translation?: string
  custom: boolean
  sourceConversationId?: string
  reviewStatus?: 'pending' | 'reviewed' | 'rejected'
}
export function Listening({
  topicId,
  settings,
  initialListeningId,
}: {
  topicId: string
  settings: Settings
  initialListeningId?: string
}) {
  const { t } = useTranslation()
  const language = settings.learningLanguage
  const [custom, setCustom] = useState<CustomListening[] | null>(null)
  const [progress, setProgress] = useState<LearningProgress[] | null>(null)
  const [storageError, setStorageError] = useState(false)
  const [speechError, setSpeechError] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [busy, setBusy] = useState(false)
  const [title, setTitle] = useState('')
  const [transcript, setTranscript] = useState('')
  const [selected, setSelected] = useState<string | null>(
    initialListeningId ?? null,
  )
  const [showTranscript, setShowTranscript] = useState(false)
  const [rate, setRate] = useState(() => listeningRate(settings.speechRate))
  const [playback, setPlayback] = useState<SpeechPlaybackState | 'idle'>('idle')
  const [elapsed, setElapsed] = useState(0)
  const [characterIndex, setCharacterIndex] = useState(0)

  useEffect(() => {
    if (playback !== 'playing') return
    const timer = window.setInterval(
      () => setElapsed((value) => value + 1),
      1000,
    )
    return () => window.clearInterval(timer)
  }, [playback])

  useEffect(() => {
    let active = true
    void Promise.all([
      loadCustomListening(language, topicId),
      loadContentProgress(language, ['LISTENING']),
    ])
      .then(([items, records]) => {
        if (active) {
          setCustom(items)
          setProgress(records)
        }
      })
      .catch(() => {
        if (active) setStorageError(true)
      })
    return () => {
      active = false
    }
  }, [language, topicId])

  let presets
  try {
    presets = getListening(language, topicId)
  } catch {
    return (
      <p role="alert" className="notice error">
        {t('listeningCatalogError')}
      </p>
    )
  }
  const items: DisplayItem[] = [
    ...presets.map((item) => ({
      id: item.id,
      title: item.title[settings.interfaceLanguage],
      transcript: item.transcript,
      translation: item.translation[settings.interfaceLanguage],
      custom: false,
      sourceConversationId: item.sourceConversationId,
      reviewStatus: item.metadata?.reviewStatus,
    })),
    ...(custom ?? []).map((item) => ({ ...item, custom: true })),
  ]
  const current = items.find((item) => item.id === selected)
  const record =
    current && progress?.find((item) => item.contentId === current.id)
  const estimatedDuration = (() => {
    if (!current?.transcript) return 0
    const text = current.transcript
    const units =
      language === 'zh'
        ? [...text.replace(/\s/g, '')].length / 3.5
        : text.trim().split(/\s+/).filter(Boolean).length / 2.6
    return Math.max(1, Math.ceil(units / listeningRate(rate)))
  })()
  function open(id: string | null) {
    stopSpeech()
    setPlayback('idle')
    setElapsed(0)
    setCharacterIndex(0)
    setSelected(id)
    setShowTranscript(false)
    setSpeechError(false)
  }
  function play(item: DisplayItem) {
    try {
      setElapsed(0)
      setCharacterIndex(0)
      setPlayback('playing')
      speak(item.transcript, {
        language,
        rate: listeningRate(rate),
        voiceURI: settings.voiceURI,
        onStateChange: setPlayback,
        onProgress: setCharacterIndex,
      })
      setSpeechError(false)
    } catch {
      setPlayback('error')
      setSpeechError(true)
    }
  }
  function formatTime(seconds: number) {
    const safe = Math.max(0, Math.floor(seconds))
    return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`
  }
  const timeProgress = estimatedDuration
    ? Math.min(0.95, elapsed / estimatedDuration)
    : 0
  const progressValue =
    playback === 'ended'
      ? (current?.transcript.length ?? 0)
      : characterIndex > 0
        ? Math.min(characterIndex, current?.transcript.length ?? 0)
        : Math.round((current?.transcript.length ?? 0) * timeProgress)
  async function add() {
    let fields
    try {
      fields = validateCustomListening(title, transcript)
    } catch {
      setInvalid(true)
      return
    }
    setInvalid(false)
    setStorageError(false)
    setBusy(true)
    try {
      const item: CustomListening = {
        id: `listening:${language}:${crypto.randomUUID()}`,
        language,
        topicId,
        ...fields,
      }
      await saveCustomListening(item)
      setCustom((current) => [...(current ?? []), item])
      setTitle('')
      setTranscript('')
      open(item.id)
    } catch {
      setStorageError(true)
    } finally {
      setBusy(false)
    }
  }
  async function remove(item: DisplayItem) {
    if (!window.confirm(t('confirmDeleteListening'))) return
    setBusy(true)
    setStorageError(false)
    try {
      await deleteCustomListening(language, item.id)
      setCustom((current) =>
        (current ?? []).filter((entry) => entry.id !== item.id),
      )
      setProgress((current) =>
        (current ?? []).filter((entry) => entry.contentId !== item.id),
      )
      open(null)
    } catch {
      setStorageError(true)
    } finally {
      setBusy(false)
    }
  }
  async function markStudied(item: DisplayItem) {
    setBusy(true)
    setStorageError(false)
    try {
      const saved = await saveContentStudy(language, 'LISTENING', item.id)
      setProgress((current) => [
        ...(current ?? []).filter((entry) => entry.contentId !== item.id),
        saved,
      ])
    } catch {
      setStorageError(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section
      className="vocabulary listening"
      aria-labelledby="listening-heading"
    >
      <h2 id="listening-heading">{t('listening')}</h2>
      {storageError && (
        <p role="alert" className="notice error">
          {t('listeningStorageError')}
        </p>
      )}
      {speechError && (
        <p role="alert" className="notice error">
          {t('speechError')}
        </p>
      )}
      {current ? (
        <article className="conversation-detail">
          <button
            type="button"
            className="topic-back"
            onClick={() => open(null)}
          >
            {t('backToListening')}
          </button>
          <h3>{current.title}</h3>
          {current.sourceConversationId && (
            <p className="footnote">{t('listeningFromConversation')}</p>
          )}
          {current.reviewStatus === 'pending' && (
            <p className="footnote">{t('listeningPendingReview')}</p>
          )}
          <p>{t('listeningVoiceHelp')}</p>
          <label className="listening-rate">
            {t('listeningSpeed')}: {rate.toFixed(1)}×
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={rate}
              onChange={(event) =>
                setRate(listeningRate(Number(event.target.value)))
              }
            />
          </label>
          <p>{t('listeningRateHelp')}</p>
          <div className="vocabulary-actions listening-controls">
            <button
              type="button"
              disabled={!speechSupported()}
              onClick={() => play(current)}
            >
              {playback === 'playing'
                ? t('restartListening')
                : t('playListening')}
            </button>
            <button
              type="button"
              disabled={!speechSupported() || playback !== 'playing'}
              onClick={() => {
                pauseSpeech()
                setPlayback('paused')
              }}
            >
              {t('pauseListening')}
            </button>
            <button
              type="button"
              disabled={!speechSupported() || playback !== 'paused'}
              onClick={() => {
                resumeSpeech()
                setPlayback('playing')
              }}
            >
              {t('resumeListening')}
            </button>
            <button
              type="button"
              disabled={
                !speechSupported() ||
                playback === 'idle' ||
                playback === 'ended'
              }
              onClick={() => {
                stopSpeech()
                setPlayback('idle')
                setElapsed(0)
                setCharacterIndex(0)
              }}
            >
              {t('stopListening')}
            </button>
          </div>
          <div className="listening-playback" aria-live="polite">
            <div className="listening-playback-meta">
              <span>{t(`listeningState_${playback}`)}</span>
              <span>
                {formatTime(elapsed)} / ~{formatTime(estimatedDuration)}
              </span>
            </div>
            <progress
              aria-label={t('listeningProgress')}
              max={current.transcript.length || 1}
              value={progressValue}
            />
            <small>{t('listeningProgressHelp')}</small>
          </div>
          <p>
            <button
              type="button"
              aria-expanded={showTranscript}
              onClick={() => setShowTranscript((visible) => !visible)}
            >
              {showTranscript ? t('hideTranscript') : t('showTranscript')}
            </button>
          </p>
          {showTranscript && (
            <div className="listening-transcript">
              <p lang={language}>{current.transcript}</p>
              {settings.showTranslation && current.translation && (
                <p>{current.translation}</p>
              )}
            </div>
          )}
          {record && <p>{t('studiedCount', { count: record.studyCount })}</p>}
          <div className="vocabulary-actions">
            <button
              type="button"
              disabled={busy || progress === null}
              onClick={() => void markStudied(current)}
            >
              {t('markStudied')}
            </button>
            {current.custom && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void remove(current)}
              >
                {t('deleteListening')}
              </button>
            )}
          </div>
        </article>
      ) : (
        <>
          {items.length === 0 && custom !== null && (
            <p className="notice">{t('noListening')}</p>
          )}
          <div className="vocabulary-list">
            {items.map((item) => (
              <article className="vocabulary-card" key={item.id}>
                <div>
                  <h3>{item.title}</h3>
                  {item.custom && <small>{t('customListening')}</small>}
                  {item.sourceConversationId && (
                    <small>{t('listeningFromConversation')}</small>
                  )}
                  {item.reviewStatus === 'pending' && (
                    <small>{t('listeningPendingReview')}</small>
                  )}
                </div>
                <div className="vocabulary-actions">
                  <button
                    type="button"
                    onClick={() => open(item.id)}
                    aria-label={`${t('openListening')}: ${item.title}`}
                  >
                    {t('openListening')}
                  </button>
                </div>
              </article>
            ))}
          </div>
          <form
            className="conversation-form"
            onSubmit={(event) => {
              event.preventDefault()
              void add()
            }}
          >
            <h3>{t('addListening')}</h3>
            <label>
              {t('listeningTitle')}
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={120}
              />
            </label>
            <label>
              {t('listeningText')}
              <textarea
                value={transcript}
                onChange={(event) => setTranscript(event.target.value)}
                rows={5}
                maxLength={5000}
              />
            </label>
            {invalid && (
              <p role="alert" className="error">
                {t('listeningInvalid')}
              </p>
            )}
            <div className="vocabulary-actions">
              <button type="submit" disabled={busy || custom === null}>
                {t('saveListening')}
              </button>
            </div>
          </form>
        </>
      )}
      {!speechSupported() && (
        <p className="footnote">{t('speechUnavailable')}</p>
      )}
    </section>
  )
}
