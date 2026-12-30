import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LearningProgress } from '../../core/database/database'
import {
  loadContentProgress,
  saveContentStudy,
} from '../../core/progress/repository'
import { speak, speechSupported } from '../../core/speech/speech'
import type { Settings } from '../../core/storage/settings'
import { getConversations, type Conversation, type Role } from './catalog'
import { parseCustomLines, type CustomConversation } from './custom'
import { lineIsHidden } from './practice'
import {
  deleteCustomConversation,
  loadCustomConversations,
  saveCustomConversation,
} from './repository'

type DisplayConversation = {
  id: string
  title: string
  lines: { role: Role; text: string; translation?: string }[]
  custom: boolean
  reviewStatus?: 'pending' | 'reviewed' | 'rejected'
}

export function Conversations({
  topicId,
  settings,
  initialConversationId,
}: {
  topicId: string
  settings: Settings
  initialConversationId?: string
}) {
  const { t } = useTranslation()
  const language = settings.learningLanguage
  const [custom, setCustom] = useState<CustomConversation[] | null>(null)
  const [progress, setProgress] = useState<LearningProgress[] | null>(null)
  const [error, setError] = useState(false)
  const [speechError, setSpeechError] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [busy, setBusy] = useState(false)
  const [title, setTitle] = useState('')
  const [input, setInput] = useState('')
  const [selected, setSelected] = useState<string | null>(
    initialConversationId ?? null,
  )
  const [role, setRole] = useState<Role | ''>('')
  const [revealed, setRevealed] = useState<number[]>([])

  useEffect(() => {
    let active = true
    void Promise.all([
      loadCustomConversations(language, topicId),
      loadContentProgress(language, ['CONVERSATION']),
    ])
      .then(([items, records]) => {
        if (active) {
          setCustom(items)
          setProgress(records)
        }
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => {
      active = false
    }
  }, [language, topicId])

  let presets: Conversation[]
  try {
    presets = getConversations(language, topicId)
  } catch {
    return (
      <p role="alert" className="notice error">
        {t('conversationError')}
      </p>
    )
  }
  const items: DisplayConversation[] = [
    ...presets.map((item) => ({
      id: item.id,
      title: item.title[settings.interfaceLanguage],
      custom: false,
      reviewStatus: item.metadata?.reviewStatus,
      lines: item.lines.map((line) => ({
        ...line,
        translation: line.translation[settings.interfaceLanguage],
      })),
    })),
    ...(custom ?? []).map((item) => ({ ...item, custom: true })),
  ]
  const current = items.find((item) => item.id === selected)
  const record =
    current && progress?.find((item) => item.contentId === current.id)

  function play(text: string) {
    try {
      speak(text, {
        language,
        rate: settings.speechRate,
        voiceURI: settings.voiceURI,
      })
      setSpeechError(false)
    } catch {
      setSpeechError(true)
    }
  }
  function open(id: string | null) {
    setSelected(id)
    setRole('')
    setRevealed([])
  }
  async function addCustom() {
    let lines: CustomConversation['lines']
    try {
      if (!title.trim()) throw new Error('Missing title')
      lines = parseCustomLines(input)
    } catch {
      setInvalid(true)
      return
    }
    setInvalid(false)
    setError(false)
    setBusy(true)
    try {
      const item: CustomConversation = {
        id: `custom:${language}:${crypto.randomUUID()}`,
        language,
        topicId,
        title: title.trim(),
        lines,
      }
      await saveCustomConversation(item)
      setCustom((current) => [...(current ?? []), item])
      setTitle('')
      setInput('')
      open(item.id)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  async function removeCustom(item: DisplayConversation) {
    if (!window.confirm(t('confirmDeleteConversation'))) return
    setBusy(true)
    setError(false)
    try {
      await deleteCustomConversation(language, item.id)
      setCustom((current) =>
        (current ?? []).filter((entry) => entry.id !== item.id),
      )
      setProgress((current) =>
        (current ?? []).filter((entry) => entry.contentId !== item.id),
      )
      open(null)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  async function markStudied(item: DisplayConversation) {
    setBusy(true)
    setError(false)
    try {
      const saved = await saveContentStudy(language, 'CONVERSATION', item.id)
      setProgress((current) => [
        ...(current ?? []).filter((entry) => entry.contentId !== item.id),
        saved,
      ])
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      className="vocabulary conversation"
      aria-labelledby="conversation-heading"
    >
      <h2 id="conversation-heading">{t('conversations')}</h2>
      {error && (
        <p role="alert" className="notice error">
          {t('conversationStorageError')}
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
            {t('backToConversations')}
          </button>
          <h3>{current.title}</h3>
          {current.reviewStatus === 'pending' && (
            <p className="footnote">{t('conversationPendingReview')}</p>
          )}
          <label>
            {t('practiceRole')}{' '}
            <select
              value={role}
              onChange={(event) => {
                setRole(event.target.value as Role | '')
                setRevealed([])
              }}
            >
              <option value="">{t('readAll')}</option>
              <option value="A">{t('roleA')}</option>
              <option value="B">{t('roleB')}</option>
            </select>
          </label>
          <p>{t('roleInstructions')}</p>
          <ol className="conversation-lines">
            {current.lines.map((line, index) => {
              const hidden = lineIsHidden(line.role, role, index, revealed)
              return (
                <li key={index}>
                  <strong>{line.role}:</strong>{' '}
                  {hidden ? (
                    <button
                      type="button"
                      onClick={() => setRevealed((items) => [...items, index])}
                    >
                      {t('showLine')}
                    </button>
                  ) : (
                    <>
                      <span lang={language}>{line.text}</span>
                      {settings.showTranslation && line.translation && (
                        <span> — {line.translation}</span>
                      )}{' '}
                      <button
                        type="button"
                        disabled={!speechSupported()}
                        onClick={() => play(line.text)}
                        aria-label={`${t('pronounce')}: ${line.text}`}
                      >
                        {t('pronounce')}
                      </button>
                    </>
                  )}
                </li>
              )
            })}
          </ol>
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
                onClick={() => void removeCustom(current)}
              >
                {t('deleteConversation')}
              </button>
            )}
          </div>
        </article>
      ) : (
        <>
          {items.length === 0 && custom !== null && (
            <p className="notice">{t('noConversations')}</p>
          )}
          <div className="vocabulary-list">
            {items.map((item) => (
              <article className="vocabulary-card" key={item.id}>
                <div>
                  <h3>{item.title}</h3>
                  {item.custom && <small>{t('customConversation')}</small>}
                  {item.reviewStatus === 'pending' && (
                    <small>{t('conversationPendingReview')}</small>
                  )}
                </div>
                <div className="vocabulary-actions">
                  <button
                    type="button"
                    onClick={() => open(item.id)}
                    aria-label={`${t('openConversation')}: ${item.title}`}
                  >
                    {t('openConversation')}
                  </button>
                </div>
              </article>
            ))}
          </div>
          <form
            className="conversation-form"
            onSubmit={(event) => {
              event.preventDefault()
              void addCustom()
            }}
          >
            <h3>{t('addConversation')}</h3>
            <p>{t('conversationInputHelp')}</p>
            <label>
              {t('conversationTitle')}
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={120}
              />
            </label>
            <label>
              {t('conversationLines')}
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                rows={5}
                maxLength={5000}
                placeholder={'A: Hello!\nB: Hi!'}
              />
            </label>
            {invalid && (
              <p role="alert" className="error">
                {t('conversationInvalid')}
              </p>
            )}
            <div className="vocabulary-actions">
              <button type="submit" disabled={busy || custom === null}>
                {t('saveConversation')}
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
