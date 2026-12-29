import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Settings } from '../../core/storage/settings'
import type { ExerciseAttempt } from './attempt'
import { getExercises, gradeAnswer, type Exercise } from './exercise-model'
import { loadAttempts, saveAttempt } from './repository'

export function Exercises({
  topicId,
  settings,
}: {
  topicId: string
  settings: Settings
}) {
  const { t } = useTranslation()
  const language = settings.learningLanguage
  const [attempts, setAttempts] = useState<ExerciseAttempt[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [results, setResults] = useState<Record<string, boolean>>({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    void loadAttempts(language, topicId)
      .then((items) => {
        if (active) setAttempts(items)
      })
      .catch(() => {
        if (active) setLoadError(true)
      })
    return () => {
      active = false
    }
  }, [language, topicId])

  let exercises: Exercise[]
  try {
    exercises = getExercises(language, topicId, settings.interfaceLanguage)
  } catch {
    return (
      <p role="alert" className="notice error">
        {t('exerciseDataError')}
      </p>
    )
  }

  async function submit(exercise: Exercise) {
    const response = answers[exercise.id]?.trim() ?? ''
    if (!response || busy || attempts === null) return
    setBusy(true)
    setSaveError(false)
    try {
      const correct = gradeAnswer(response, exercise.answer)
      const attempt: ExerciseAttempt = {
        id: crypto.randomUUID(),
        language,
        topicId,
        exerciseId: exercise.id,
        kind: exercise.kind,
        response,
        correct,
        attemptedAt: new Date().toISOString(),
      }
      await saveAttempt(attempt)
      setAttempts((current) => [...(current ?? []), attempt])
      setResults((current) => ({ ...current, [exercise.id]: correct }))
    } catch {
      setSaveError(true)
    } finally {
      setBusy(false)
    }
  }
  function retry(exerciseId: string) {
    setAnswers((current) => ({ ...current, [exerciseId]: '' }))
    setResults((current) => {
      const next = { ...current }
      delete next[exerciseId]
      return next
    })
  }
  return (
    <section
      className="vocabulary exercises"
      aria-labelledby="exercises-heading"
    >
      <h2 id="exercises-heading">{t('exercises')}</h2>
      <p>{t('exerciseIntro')}</p>
      {loadError && (
        <p role="alert" className="notice error">
          {t('exerciseLoadError')}
        </p>
      )}
      {saveError && (
        <p role="alert" className="notice error">
          {t('exerciseSaveError')}
        </p>
      )}
      {attempts !== null && (
        <p>
          {t('exerciseHistory', {
            total: attempts.length,
            correct: attempts.filter((item) => item.correct).length,
          })}
        </p>
      )}
      {exercises.length === 0 ? (
        <p className="notice">{t('noExercises')}</p>
      ) : (
        <div className="vocabulary-list">
          {exercises.map((exercise) => {
            const result = results[exercise.id]
            return (
              <form
                className="exercise-card"
                key={exercise.id}
                onSubmit={(event) => {
                  event.preventDefault()
                  void submit(exercise)
                }}
              >
                <fieldset
                  disabled={busy || result !== undefined || attempts === null}
                >
                  <legend>
                    {exercise.kind === 'choice'
                      ? t('exerciseChoice')
                      : t('exerciseText')}
                  </legend>
                  <p>
                    {t('exerciseClue')}: <strong>{exercise.clue}</strong>
                  </p>
                  {exercise.kind === 'choice' ? (
                    <div className="exercise-options">
                      {exercise.options.map((option, index) => (
                        <label key={`${index}:${option}`}>
                          <input
                            type="radio"
                            name={exercise.id}
                            value={option}
                            checked={answers[exercise.id] === option}
                            onChange={() =>
                              setAnswers((current) => ({
                                ...current,
                                [exercise.id]: option,
                              }))
                            }
                          />{' '}
                          <span lang={language}>{option}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <label className="exercise-input">
                      {t('yourAnswer')}
                      <input
                        lang={language}
                        value={answers[exercise.id] ?? ''}
                        maxLength={200}
                        onChange={(event) =>
                          setAnswers((current) => ({
                            ...current,
                            [exercise.id]: event.target.value,
                          }))
                        }
                      />
                    </label>
                  )}
                  {exercise.kind === 'text' && (
                    <p className="exercise-hint">{t('answerMatchingNotice')}</p>
                  )}
                  <div className="vocabulary-actions">
                    <button
                      type="submit"
                      disabled={!answers[exercise.id]?.trim()}
                    >
                      {t('checkAnswer')}
                    </button>
                  </div>
                </fieldset>
                {result !== undefined && (
                  <div className="exercise-result" role="status">
                    <p>{result ? t('answerCorrect') : t('answerIncorrect')}</p>
                    <p>
                      {t('modelAnswer')}:{' '}
                      <strong lang={language}>{exercise.answer}</strong>
                    </p>
                    <div className="vocabulary-actions">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => retry(exercise.id)}
                      >
                        {t('tryAgain')}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            )
          })}
        </div>
      )}
    </section>
  )
}
