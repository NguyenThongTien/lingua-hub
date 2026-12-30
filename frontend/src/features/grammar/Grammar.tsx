import { Explanation, ComparedText } from './Explanation'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LearningProgress } from '../../core/database/database'
import {
  loadContentProgress,
  saveContentStudy,
} from '../../core/progress/repository'
import { speak, speechSupported } from '../../core/speech/speech'
import type { Settings } from '../../core/storage/settings'
import { getPhrases } from '../phrases/catalog'
import { useGeneratedTranslations } from '../phrases/generated-translations'
import {
  vietnameseGrammar,
  vietnameseSentence,
} from '../phrases/vietnamese-reference'
import { getGrammar, type GrammarLesson } from './catalog'

export function Grammar({
  topicId,
  settings,
  initialItemId,
  onDetailChange,
}: {
  topicId: string
  settings: Settings
  initialItemId?: string
  onDetailChange?: (open: boolean) => void
}) {
  const { t } = useTranslation()
  const language = settings.learningLanguage
  const generated = useGeneratedTranslations(topicId)
  const [progress, setProgress] = useState<LearningProgress[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [speechError, setSpeechError] = useState(false)
  const [saving, setSaving] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(
    initialItemId ?? null,
  )
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (selectedId) headingRef.current?.focus()
  }, [selectedId])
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
  const selected = lessons.find((lesson) => lesson.id === selectedId)
  const vietnamese = selected ? vietnameseGrammar(selected.id) : undefined
  const machine = selected ? generated.data?.grammar[selected.id] : undefined
  const record = selected
    ? progress?.find((item) => item.contentId === selected.id)
    : undefined
  const localizedTitle = (lesson: GrammarLesson) =>
    vietnameseGrammar(lesson.id)?.title ??
    lesson.title.vi ??
    generated.data?.grammar[lesson.id]?.title.vi ??
    lesson.title[
      language === 'en' && settings.interfaceLanguage === 'zh'
        ? 'en'
        : settings.interfaceLanguage
    ] ??
    lesson.title.en ??
    (language === 'zh' ? lesson.title.zh : '') ??
    ''
  const search = query.normalize('NFKC').trim().toLocaleLowerCase()
  const filtered = lessons.filter((lesson) => {
    const translated = vietnameseGrammar(lesson.id)
    const automatic = generated.data?.grammar[lesson.id]
    return (
      !search ||
      [
        ...Object.entries(lesson.title)
          .filter(([key]) => language === 'zh' || key !== 'zh')
          .map(([, value]) => value),
        ...Object.entries(lesson.explanation)
          .filter(([key]) => language === 'zh' || key !== 'zh')
          .map(([, value]) => value),
        translated?.title,
        translated?.explanation,
        automatic?.title.vi,
        automatic?.explanation.vi,
      ].some((value) =>
        value?.normalize('NFKC').toLocaleLowerCase().includes(search),
      )
    )
  })
  const pages = Math.ceil(filtered.length / 48)
  const currentPage = Math.min(page, Math.max(0, pages - 1))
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
    if (settings.autoPlayAudio && speechSupported() && lesson.examples[0])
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
    <section className="vocabulary" aria-label={t('grammar')}>
      {!selected && (
        <h2 id="grammar-heading" tabIndex={-1}>
          {t('grammar')}
        </h2>
      )}
      {generated.failed && (
        <p role="alert" className="notice error">
          {t('translationsLoadError')}
        </p>
      )}
      {generated.loading && (
        <p className="footnote">{t('translationsLoading')}</p>
      )}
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
      {!selected && (
        <>
          {generated.data && (
            <p className="footnote">
              {t(
                language === 'en'
                  ? 'englishMachineTranslationNotice'
                  : 'machineTranslationNotice',
              )}
            </p>
          )}
          <div className="phrase-filters">
            <label>
              {t('searchGrammar')}{' '}
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setPage(0)
                }}
              />
            </label>
            <span>{t('phraseResults', { count: filtered.length })}</span>
          </div>
          {filtered.length === 0 ? (
            <p className="notice">{t('noGrammar')}</p>
          ) : (
            <div className="phrase-grid">
              {filtered
                .slice(currentPage * 48, (currentPage + 1) * 48)
                .map((lesson) => {
                  const translation = vietnameseGrammar(lesson.id)
                  const automatic = generated.data?.grammar[lesson.id]
                  const explanation =
                    translation?.explanation ??
                    lesson.explanation.vi ??
                    automatic?.explanation.vi ??
                    lesson.explanation[
                      language === 'en' && settings.interfaceLanguage === 'zh'
                        ? 'en'
                        : settings.interfaceLanguage
                    ] ??
                    lesson.explanation.en ??
                    (language === 'zh' ? lesson.explanation.zh : '')
                  return (
                    <div className="phrase-tile" key={lesson.id}>
                      <button
                        type="button"
                        className="phrase-tile-detail"
                        onClick={() => {
                          setSelectedId(lesson.id)
                          onDetailChange?.(true)
                          window.scrollTo({ top: 0 })
                        }}
                      >
                        <strong>{localizedTitle(lesson)}</strong>
                        <span>{explanation}</span>
                        {automatic && !translation && !lesson.title.vi && (
                          <small>{t('machineShort')}</small>
                        )}
                      </button>
                    </div>
                  )
                })}
            </div>
          )}
          {pages > 1 && (
            <nav className="pagination" aria-label={t('paginationLabel')}>
              <button
                type="button"
                disabled={currentPage === 0}
                onClick={() => setPage(currentPage - 1)}
              >
                {t('previousPage')}
              </button>
              <span>
                {t('pageOf', { current: currentPage + 1, total: pages })}
              </span>
              <button
                type="button"
                disabled={currentPage >= pages - 1}
                onClick={() => setPage(currentPage + 1)}
              >
                {t('nextPage')}
              </button>
            </nav>
          )}
        </>
      )}
      {selected && (
        <section
          className="learning-detail"
          aria-labelledby="grammar-detail-heading"
        >
          <button
            type="button"
            className="topic-back"
            onClick={() => {
              setSelectedId(null)
              onDetailChange?.(false)
              window.setTimeout(
                () => document.getElementById('grammar-heading')?.focus(),
                0,
              )
            }}
          >
            {t('backToGrammarList')}
          </button>
          <div className="learning-detail-header">
            <p className="eyebrow">{t('grammar')}</p>
            <h1 id="grammar-detail-heading" ref={headingRef} tabIndex={-1}>
              {localizedTitle(selected)}
            </h1>
          </div>
          <article className="vocabulary-card grammar-card">
            <div>
              <h3 className="detail-section-heading">
                {t('grammarUsageHeading')}
              </h3>
              {vietnamese?.explanation ||
              selected.explanation.vi ||
              machine?.explanation.vi ? (
                <p>
                  <strong>VI:</strong>{' '}
                  {vietnamese?.explanation ??
                    selected.explanation.vi ??
                    machine?.explanation.vi}
                </p>
              ) : (
                <small>{t('vietnameseMissing')}</small>
              )}
              {(selected.title.en || machine?.title.en) && (
                <p>
                  <strong>EN:</strong> {selected.title.en ?? machine?.title.en}
                </p>
              )}
              {(selected.explanation.en || machine?.explanation.en) && (
                <p>
                  <strong>EN · {t('grammarExplanation')}:</strong>{' '}
                  {selected.explanation.en ?? machine?.explanation.en}
                </p>
              )}
              {language === 'zh' &&
                (selected.title.zh ||
                  vietnamese?.titleZh ||
                  machine?.title.zh) && (
                  <p>
                    <strong>中文:</strong>{' '}
                    {selected.title.zh ??
                      vietnamese?.titleZh ??
                      machine?.title.zh}
                  </p>
                )}
              {language === 'zh' &&
                (selected.explanation.zh ||
                  vietnamese?.explanationZh ||
                  machine?.explanation.zh) && (
                  <p>
                    <strong>中文 · {t('grammarExplanation')}:</strong>{' '}
                    {selected.explanation.zh ??
                      vietnamese?.explanationZh ??
                      machine?.explanation.zh}
                  </p>
                )}
              {(vietnamese || machine) && (
                <small>{t('generatedTranslationPending')}</small>
              )}
              {machine && (
                <p className="footnote">
                  {t(
                    language === 'en'
                      ? 'englishMachineTranslationNotice'
                      : 'machineTranslationNotice',
                  )}{' '}
                  <a
                    href="https://github.com/Helsinki-NLP/OPUS-MT"
                    target="_blank"
                    rel="noreferrer"
                  >
                    OPUS-MT / Argos Translate
                  </a>
                </p>
              )}
              <Explanation language={language} lesson={selected} />
              {selected.examples.some((example) => example.explanation) && (
                <section className="grammar-rule-list">
                  <h4>{t('grammarRulePoints')}</h4>
                  <ul>
                    {selected.examples.map((example, index) => {
                      if (!example.explanation) return null
                      const automatic = machine?.examples[index]
                      return (
                        <li key={`${selected.id}-rule-${index}`}>
                          <p>
                            <strong>EN:</strong> {example.explanation}
                          </p>
                          {automatic?.explanation.vi && (
                            <p>
                              <strong>VI:</strong> {automatic.explanation.vi}
                            </p>
                          )}
                          {language === 'zh' && automatic?.explanation.zh && (
                            <p>
                              <strong>中文:</strong> {automatic.explanation.zh}
                            </p>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}
              {selected.phraseIds.length > 0 && (
                <p>
                  {t('relatedPatterns')}:{' '}
                  {selected.phraseIds
                    .map((id) => phrases.find((item) => item.id === id)?.text)
                    .join(', ')}
                </p>
              )}
              <h3 className="detail-section-heading">
                {t('grammarContextHeading')}
              </h3>
              <p className="footnote">{t('grammarContextNote')}</p>
              <h4>{t('grammarExamples')}</h4>
              {selected.examples.length === 0 && (
                <p className="footnote">{t('grammarExamplesMissing')}</p>
              )}
              <ul>
                {selected.examples.map((example, index) => {
                  const reference = vietnameseSentence(example.text)
                  const automatic = machine?.examples[index]
                  const vi =
                    example.translation.vi ??
                    reference?.vi ??
                    automatic?.text.vi
                  const en = example.translation.en ?? automatic?.text.en
                  return (
                    <li key={index}>
                      {example.incorrect && (
                        <>
                          <span>
                            {t('grammarIncorrect')}:{' '}
                            <ComparedText
                              text={example.incorrect}
                              other={example.text}
                              wrong
                            />
                          </span>
                          <br />
                          {settings.showTranslation &&
                            automatic?.incorrect.vi && (
                              <small>
                                VI · {t('grammarIncorrect')}:{' '}
                                {automatic.incorrect.vi}
                              </small>
                            )}
                          {settings.showTranslation &&
                            language === 'zh' &&
                            automatic?.incorrect.zh && (
                              <small>
                                中文 · {t('grammarIncorrect')}:{' '}
                                {automatic.incorrect.zh}
                              </small>
                            )}
                        </>
                      )}
                      <span lang={language}>
                        <ComparedText
                          text={example.text}
                          other={example.incorrect}
                        />
                      </span>
                      {settings.showTranslation && (
                        <>
                          {vi ? (
                            <p>
                              <strong>VI:</strong> {vi}
                            </p>
                          ) : (
                            <small>{t('exampleVietnameseMissing')}</small>
                          )}
                          {language === 'zh' && en && (
                            <p>
                              <strong>EN:</strong> {en}
                            </p>
                          )}
                          {reference?.attribution && (
                            <small>
                              {reference.attribution} ·{' '}
                              <a
                                href="https://creativecommons.org/licenses/by/2.0/fr/"
                                target="_blank"
                                rel="noreferrer"
                              >
                                CC BY 2.0 FR
                              </a>
                            </small>
                          )}
                        </>
                      )}
                      {example.explanation && (
                        <p>
                          <strong>EN · {t('grammarExplanation')}:</strong>{' '}
                          {example.explanation}
                        </p>
                      )}
                      {(reference?.explanationVi ||
                        automatic?.explanation.vi) && (
                        <p>
                          <strong>VI · {t('grammarExplanation')}:</strong>{' '}
                          {reference?.explanationVi ??
                            automatic?.explanation.vi}
                        </p>
                      )}
                      {language === 'zh' &&
                        (reference?.explanationZh ||
                          automatic?.explanation.zh) && (
                          <p>
                            <strong>中文 · {t('grammarExplanation')}:</strong>{' '}
                            {reference?.explanationZh ??
                              automatic?.explanation.zh}
                          </p>
                        )}
                      {(reference?.origin === 'generated' ||
                        reference?.zhOrigin === 'generated' ||
                        automatic) && (
                        <small>{t('generatedTranslationPending')}</small>
                      )}
                      <button
                        type="button"
                        onClick={() => play(example.text)}
                        disabled={!speechSupported()}
                        aria-label={`${t('pronounce')}: ${example.text}`}
                      >
                        {t('pronounce')}
                      </button>
                    </li>
                  )
                })}
              </ul>
              {selected.metadata?.reviewStatus === 'pending' && (
                <small>{t('contentPendingReview')}</small>
              )}
              {selected.metadata?.source && (
                <small>
                  {t('contentSource')}:{' '}
                  <a
                    href={selected.metadata.source.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {selected.metadata.source.name}
                  </a>{' '}
                  ·{' '}
                  <a
                    href={
                      selected.metadata.source.license === 'CC-BY-SA-4.0'
                        ? 'https://creativecommons.org/licenses/by-sa/4.0/'
                        : 'https://creativecommons.org/licenses/by/4.0/'
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    {selected.metadata.source.license}
                  </a>
                </small>
              )}
              {record && (
                <small>{t('studiedCount', { count: record.studyCount })}</small>
              )}
            </div>
            <div className="vocabulary-actions">
              <button
                type="button"
                onClick={() => void markStudied(selected)}
                disabled={progress === null || saving !== null}
              >
                {saving === selected.id ? t('saving') : t('markStudied')}
              </button>
            </div>
          </article>
        </section>
      )}
      {!speechSupported() && (
        <p className="footnote">{t('speechUnavailable')}</p>
      )}
    </section>
  )
}
