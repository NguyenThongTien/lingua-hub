import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LearningProgress } from '../../core/database/database'
import { speak, speechSupported } from '../../core/speech/speech'
import type { Settings } from '../../core/storage/settings'
import { getVocabulary } from './catalog'
import { loadVocabularyProgress, saveVocabularyStudy } from './repository'

export function Vocabulary({
  topicId,
  settings,
}: {
  topicId: string
  settings: Settings
}) {
  const { t } = useTranslation()
  const [progress, setProgress] = useState<LearningProgress[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState(false)
  const [speechError, setSpeechError] = useState(false)
  const [saving, setSaving] = useState<string | null>(null)
  const language = settings.learningLanguage

  useEffect(() => {
    let active = true
    void loadVocabularyProgress(language)
      .then((items) => {
        if (active) setProgress(items)
      })
      .catch(() => {
        if (active) setLoadError(true)
      })
    return () => {
      active = false
    }
  }, [language])

  let words
  try {
    words = getVocabulary(language, topicId)
  } catch {
    return (
      <p role="alert" className="notice error">
        {t('vocabularyError')}
      </p>
    )
  }

  function play(word: string) {
    try {
      speak(word, {
        language,
        rate: settings.speechRate,
        voiceURI: settings.voiceURI,
      })
      setSpeechError(false)
    } catch {
      setSpeechError(true)
    }
  }

  async function markStudied(id: string, word: string) {
    setSaving(id)
    setActionError(false)
    if (settings.autoPlayAudio && speechSupported()) play(word)
    try {
      const saved = await saveVocabularyStudy(language, id)
      setProgress((current) => [
        ...(current ?? []).filter((item) => item.contentId !== id),
        saved,
      ])
    } catch {
      setActionError(true)
    } finally {
      setSaving(null)
    }
  }

  return (
    <section className="vocabulary" aria-labelledby="vocabulary-heading">
      <h2 id="vocabulary-heading">{t('vocabulary')}</h2>
      {loadError && (
        <p role="alert" className="notice error">
          {t('vocabularyProgressError')}
        </p>
      )}
      {actionError && (
        <p role="alert" className="notice error">
          {t('vocabularySaveError')}
        </p>
      )}
      {speechError && (
        <p role="alert" className="notice error">
          {t('speechError')}
        </p>
      )}
      {words.length === 0 ? (
        <p className="notice">{t('noVocabulary')}</p>
      ) : (
        <div className="vocabulary-list">
          {words.map((item) => {
            const record = progress?.find(
              (entry) => entry.contentId === item.id,
            )
            return (
              <article className="vocabulary-card" key={item.id}>
                <div>
                  <h3 lang={language}>{item.word}</h3>
                  {settings.showPhonetic && (
                    <p className="vocabulary-phonetic">{item.phonetic}</p>
                  )}
                  {settings.showTranslation && (
                    <p>{item.meaning[settings.interfaceLanguage]}</p>
                  )}
                  {record && (
                    <small>
                      {t('studiedCount', { count: record.studyCount })}
                    </small>
                  )}
                </div>
                <div className="vocabulary-actions">
                  <button
                    type="button"
                    onClick={() => play(item.word)}
                    disabled={!speechSupported()}
                    aria-label={`${t('pronounce')}: ${item.word}`}
                  >
                    {t('pronounce')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void markStudied(item.id, item.word)}
                    disabled={progress === null || saving !== null}
                  >
                    {saving === item.id ? t('saving') : t('markStudied')}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
      {!speechSupported() && (
        <p className="footnote">{t('speechUnavailable')}</p>
      )}
    </section>
  )
}
