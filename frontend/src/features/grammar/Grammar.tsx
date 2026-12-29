import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LearningProgress } from '../../core/database/database'
import {
  loadContentProgress,
  saveContentStudy,
} from '../../core/progress/repository'
import { speak, speechSupported } from '../../core/speech/speech'
import type { Settings } from '../../core/storage/settings'
import { getPhrases } from '../phrases/catalog'
import { getGrammar, type GrammarLesson } from './catalog'

export function Grammar({
  topicId,
  settings,
}: {
  topicId: string
  settings: Settings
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
    void loadContentProgress(language, ['GRAMMAR'])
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

  let lessons: GrammarLesson[]
  let phrases
  try {
    lessons = getGrammar(language, topicId)
    phrases = getPhrases(language, topicId)
  } catch {
    return (
      <p role="alert" className="notice error">
        {t('grammarError')}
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

  async function markStudied(lesson: GrammarLesson) {
    setSaving(lesson.id)
    setSaveError(false)
    if (settings.autoPlayAudio && speechSupported())
      play(lesson.examples[0].text)
    try {
      const saved = await saveContentStudy(language, 'GRAMMAR', lesson.id)
      setProgress((current) => [
        ...(current ?? []).filter((item) => item.contentId !== lesson.id),
        saved,
      ])
    } catch {
      setSaveError(true)
    } finally {
      setSaving(null)
    }
  }

  return (
    <section className="vocabulary" aria-labelledby="grammar-heading">
      <h2 id="grammar-heading">{t('grammar')}</h2>
      {loadError && (
        <p role="alert" className="notice error">
          {t('grammarProgressError')}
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
      {lessons.length === 0 ? (
        <p className="notice">{t('noGrammar')}</p>
      ) : (
        <div className="vocabulary-list">
          {lessons.map((lesson) => {
            const record = progress?.find(
              (item) => item.contentId === lesson.id,
            )
            return (
              <article className="vocabulary-card grammar-card" key={lesson.id}>
                <div>
                  <h3>{lesson.title[settings.interfaceLanguage]}</h3>
                  <p>{lesson.explanation[settings.interfaceLanguage]}</p>
                  <p>
                    {t('relatedPatterns')}:{' '}
                    {lesson.phraseIds
                      .map((id) => phrases.find((item) => item.id === id)?.text)
                      .join(', ')}
                  </p>
                  <h4>{t('grammarExamples')}</h4>
                  <ul>
                    {lesson.examples.map((example, index) => (
                      <li key={index}>
                        <span lang={language}>{example.text}</span>
                        {settings.showTranslation && (
                          <span>
                            {' '}
                            — {example.translation[settings.interfaceLanguage]}
                          </span>
                        )}{' '}
                        <button
                          type="button"
                          onClick={() => play(example.text)}
                          disabled={!speechSupported()}
                          aria-label={`${t('pronounce')}: ${example.text}`}
                        >
                          {t('pronounce')}
                        </button>
                      </li>
                    ))}
                  </ul>
                  {record && (
                    <small>
                      {t('studiedCount', { count: record.studyCount })}
                    </small>
                  )}
                </div>
                <div className="vocabulary-actions">
                  <button
                    type="button"
                    onClick={() => void markStudied(lesson)}
                    disabled={progress === null || saving !== null}
                  >
                    {saving === lesson.id ? t('saving') : t('markStudied')}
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
