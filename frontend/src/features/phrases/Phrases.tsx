import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LearningProgress } from '../../core/database/database'
import {
  loadContentProgress,
  saveContentStudy,
} from '../../core/progress/repository'
import { speak, speechSupported } from '../../core/speech/speech'
import type { Settings } from '../../core/storage/settings'
import { getVocabulary } from '../vocabulary/catalog'
import { getPhrases, type Phrase, type PhraseType } from './catalog'

export function Phrases({
  topicId,
  settings,
  type,
}: {
  topicId: string
  settings: Settings
  type?: PhraseType
}) {
  const { t } = useTranslation()
  const language = settings.learningLanguage
  const [progress, setProgress] = useState<LearningProgress[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [speechError, setSpeechError] = useState(false)
  const [saving, setSaving] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void loadContentProgress(language, ['CHUNK', 'SENTENCE_PATTERN'])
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

  let phrases: Phrase[]
  let vocabulary
  try {
    phrases = getPhrases(language, topicId)
    vocabulary = getVocabulary(language, topicId)
  } catch {
    return (
      <p role="alert" className="notice error">
        {t('phraseError')}
      </p>
    )
  }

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

  async function markStudied(item: Phrase) {
    setSaving(item.id)
    setSaveError(false)
    if (settings.autoPlayAudio && speechSupported())
      play(item.example ?? item.text)
    try {
      const saved = await saveContentStudy(language, item.type, item.id)
      setProgress((current) => [
        ...(current ?? []).filter(
          (entry) =>
            entry.contentId !== item.id || entry.contentType !== item.type,
        ),
        saved,
      ])
    } catch {
      setSaveError(true)
    } finally {
      setSaving(null)
    }
  }

  function section(type: PhraseType, heading: string) {
    const items = phrases.filter((item) => item.type === type)
    return (
      <section className="vocabulary" aria-labelledby={`${type}-heading`}>
        <h2 id={`${type}-heading`}>{heading}</h2>
        {items.length === 0 ? (
          <p className="notice">{t('noPhrases')}</p>
        ) : (
          <div className="vocabulary-list">
            {items.map((item) => {
              const record = progress?.find(
                (entry) =>
                  entry.contentId === item.id &&
                  entry.contentType === item.type,
              )
              return (
                <article className="vocabulary-card" key={item.id}>
                  <div>
                    <h3 lang={language}>{item.text}</h3>
                    {settings.showPhonetic && (
                      <p className="vocabulary-phonetic">{item.phonetic}</p>
                    )}
                    {settings.showTranslation && (
                      <p>{item.meaning[settings.interfaceLanguage]}</p>
                    )}
                    {item.example && (
                      <p>
                        {t('example')}:{' '}
                        <span lang={language}>{item.example}</span>
                      </p>
                    )}
                    <p>
                      {t('relatedVocabulary')}:{' '}
                      {item.vocabularyIds
                        .map(
                          (id) =>
                            vocabulary.find((word) => word.id === id)?.word,
                        )
                        .join(', ')}
                    </p>
                    {record && (
                      <small>
                        {t('studiedCount', { count: record.studyCount })}
                      </small>
                    )}
                  </div>
                  <div className="vocabulary-actions">
                    <button
                      type="button"
                      onClick={() => play(item.example ?? item.text)}
                      disabled={!speechSupported()}
                      aria-label={`${t('pronounce')}: ${item.example ?? item.text}`}
                    >
                      {t('pronounce')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void markStudied(item)}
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
      </section>
    )
  }
  return (
    <>
      {loadError && (
        <p role="alert" className="notice error">
          {t('vocabularyProgressError')}
        </p>
      )}
      {saveError && (
        <p role="alert" className="notice error">
          {t('vocabularySaveError')}
        </p>
      )}
      {speechError && (
        <p role="alert" className="notice error">
          {t('speechError')}
        </p>
      )}
      {(!type || type === 'CHUNK') && section('CHUNK', t('chunks'))}
      {(!type || type === 'SENTENCE_PATTERN') &&
        section('SENTENCE_PATTERN', t('sentencePatterns'))}
    </>
  )
}
