import { Explanation, ComparedText } from '../grammar/Explanation'
import { useEffect, useRef, useState } from 'react'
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
import { vietnameseGrammar, vietnameseSentence } from './vietnamese-reference'
import { getGrammar } from '../grammar/catalog'
import { relatedGrammar } from './analysis'
import { phraseSubjectName } from './subjects'
import { useGeneratedTranslations } from './generated-translations'

const PAGE_SIZE = 60

type TopicIndex = Record<string, string[]>
type SourceToken = { word: string; pinyin: string; gloss: string }
const tokenLoaders: Record<string, () => Promise<{ default: unknown }>> = {
  '1': () => import('../../content/phrase-tokens/hsk1.json'),
  '2': () => import('../../content/phrase-tokens/hsk2.json'),
  '3': () => import('../../content/phrase-tokens/hsk3.json'),
  '4': () => import('../../content/phrase-tokens/hsk4.json'),
  '5': () => import('../../content/phrase-tokens/hsk5.json'),
  '6': () => import('../../content/phrase-tokens/hsk6.json'),
}
const glossLoaders: Record<
  string,
  () => Promise<{ default: { glosses: Record<string, string> } }>
> = {
  '1': () => import('../../content/phrase-token-translations/hsk1.json'),
  '2': () => import('../../content/phrase-token-translations/hsk2.json'),
  '3': () => import('../../content/phrase-token-translations/hsk3.json'),
  '4': () => import('../../content/phrase-token-translations/hsk4.json'),
  '5': () => import('../../content/phrase-token-translations/hsk5.json'),
  '6': () => import('../../content/phrase-token-translations/hsk6.json'),
}

export function Phrases({
  topicId,
  settings,
  type,
  initialItemId,
  onDetailChange,
}: {
  topicId: string
  settings: Settings
  type?: PhraseType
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
  const [topics, setTopics] = useState<TopicIndex>({})
  const [topicsError, setTopicsError] = useState(false)
  const [grammarLinks, setGrammarLinks] = useState<Record<string, string[]>>({})
  const [grammarLinksError, setGrammarLinksError] = useState(false)
  const [subject, setSubject] = useState('all')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(
    initialItemId ?? null,
  )
  const [tokenState, setTokenState] = useState<{
    id: string
    tokens: SourceToken[]
    failed: boolean
  } | null>(null)
  const [glossState, setGlossState] = useState<{
    level: string
    glosses: Record<string, string>
  } | null>(null)
  const detailHeading = useRef<HTMLHeadingElement>(null)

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
  useEffect(() => {
    let active = true
    void Promise.all([
      import('../../content/phrase-topics.json'),
      import('../../content/phrase-collocation-topics.json'),
    ])
      .then(([sentenceTopics, collocationTopics]) => {
        if (active)
          setTopics({
            ...sentenceTopics.default,
            ...collocationTopics.default.topics,
          })
      })
      .catch(() => {
        if (active) setTopicsError(true)
      })
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    if (language !== 'zh') return
    let active = true
    void import('../../content/phrase-grammar-index.json')
      .then((module) => {
        if (active) setGrammarLinks(module.default)
      })
      .catch(() => {
        if (active) setGrammarLinksError(true)
      })
    return () => {
      active = false
    }
  }, [language])
  useEffect(() => {
    const match = selectedId?.match(/^zh-hsk-example-hsk([1-6])-/)
    if (!selectedId || !match) return
    const id = selectedId
    let active = true
    void tokenLoaders[match[1]]()
      .then((module) => {
        const records = module.default as Record<string, SourceToken[]>
        if (active)
          setTokenState({ id, tokens: records[id] ?? [], failed: false })
      })
      .catch(() => {
        if (active) setTokenState({ id, tokens: [], failed: true })
      })
    return () => {
      active = false
    }
  }, [selectedId])
  useEffect(() => {
    const match = selectedId?.match(/^zh-hsk-example-hsk([1-6])-/)
    if (!match) return
    let active = true
    void glossLoaders[match[1]]()
      .then((module) => {
        if (active)
          setGlossState({ level: match[1], glosses: module.default.glosses })
      })
      .catch(() => {
        if (active) setGlossState({ level: match[1], glosses: {} })
      })
    return () => {
      active = false
    }
  }, [selectedId])
  useEffect(() => {
    if (selectedId) detailHeading.current?.focus()
  }, [selectedId])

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
  const selected = phrases.find((item) => item.id === selectedId)
  const byId = new Map(
    progress?.map((item) => [
      JSON.stringify([item.contentType, item.contentId]),
      item,
    ]) ?? [],
  )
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
      play(item.examples?.[0] ?? item.example ?? item.text)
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
  function renderSection(kind: PhraseType, heading: string) {
    const all = phrases.filter((item) => item.type === kind)
    const options = [
      ...new Set(all.flatMap((item) => topics[item.id] ?? [])),
    ].sort((a, b) =>
      phraseSubjectName(a, settings.interfaceLanguage).localeCompare(
        phraseSubjectName(b, settings.interfaceLanguage),
        settings.interfaceLanguage,
      ),
    )
    const search = query.normalize('NFKC').trim().toLocaleLowerCase()
    const filtered = all.filter((item) => {
      const groups = topics[item.id] ?? []
      if (
        subject === 'unclassified'
          ? groups.length > 0
          : subject !== 'all' && !groups.includes(subject)
      )
        return false
      const translation = vietnameseSentence(item.text)
      return (
        !search ||
        [
          item.text,
          item.phonetic,
          item.example,
          ...Object.values(item.meaning),
          translation?.vi,
          generated.data?.phrases[item.id]?.text.vi,
        ].some((value) =>
          value?.normalize('NFKC').toLocaleLowerCase().includes(search),
        )
      )
    })
    const pages = Math.ceil(filtered.length / PAGE_SIZE)
    const current = Math.min(page, Math.max(0, pages - 1))
    return (
      <section className="vocabulary" aria-labelledby={`${kind}-heading`}>
        <h2 id={`${kind}-heading`} tabIndex={-1}>
          {heading}
        </h2>
        {generated.data && (
          <p className="footnote">
            {t(
              language === 'en'
                ? 'englishMachineTranslationNotice'
                : 'machineTranslationNotice',
            )}
          </p>
        )}
        {kind === 'CHUNK' && (
          <p className="footnote">{t('collocationClassificationNotice')}</p>
        )}
        {language === 'zh' && topicId.startsWith('zh-hsk30-2025-') && (
          <p className="footnote">{t('hskGrammarNote')}</p>
        )}
        <div className="phrase-filters">
          <label>
            {t('searchPhrases')}{' '}
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(0)
              }}
            />
          </label>
          <label>
            {t('vocabularySubject')}{' '}
            <select
              value={subject}
              onChange={(event) => {
                setSubject(event.target.value)
                setPage(0)
              }}
            >
              <option value="all">{t('allVocabularySubjects')}</option>
              {options.map((option) => (
                <option key={option} value={option}>
                  {phraseSubjectName(option, settings.interfaceLanguage)}
                </option>
              ))}
              <option value="unclassified">{t('subjectUnclassified')}</option>
            </select>
          </label>
          <span>{t('phraseResults', { count: filtered.length })}</span>
        </div>
        {topicsError && (
          <p className="notice error" role="alert">
            {t('classificationError')}
          </p>
        )}
        {filtered.length === 0 ? (
          <p className="notice">{t('noPhrases')}</p>
        ) : (
          <div className="phrase-grid">
            {filtered
              .slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)
              .map((item) => {
                const reference = vietnameseSentence(item.text)
                const machine = generated.data?.phrases[item.id]
                const vi = item.meaning.vi ?? reference?.vi ?? machine?.text.vi
                return (
                  <div className="phrase-tile" key={item.id}>
                    <button
                      type="button"
                      className="phrase-tile-detail"
                      onClick={() => {
                        setSelectedId(item.id)
                        onDetailChange?.(true)
                        window.scrollTo({ top: 0 })
                      }}
                    >
                      <strong lang={language}>{item.text}</strong>
                      {settings.showPhonetic && item.phonetic && (
                        <span className="vocabulary-phonetic">
                          {item.phonetic}
                        </span>
                      )}
                      {settings.showTranslation && (
                        <span>
                          {vi ?? t('vietnameseMissing')}
                          {!item.meaning.vi &&
                          !reference?.vi &&
                          machine?.text.vi
                            ? ` · ${t('machineShort')}`
                            : ''}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      className="vocabulary-tag-speech"
                      onClick={() =>
                        play(item.examples?.[0] ?? item.example ?? item.text)
                      }
                      disabled={!speechSupported()}
                      aria-label={`${t('pronounce')}: ${item.text}`}
                      title={t('pronounce')}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                        <path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" />
                      </svg>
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
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
            >
              {t('previousPage')}
            </button>
            <span>{t('pageOf', { current: current + 1, total: pages })}</span>
            <button
              type="button"
              disabled={current >= pages - 1}
              onClick={() => setPage(current + 1)}
            >
              {t('nextPage')}
            </button>
          </nav>
        )}
      </section>
    )
  }
  const linkedLessons = selected
    ? relatedGrammar(
        selected,
        getGrammar(language, topicId),
        grammarLinks[selected.id] ?? [],
      )
    : []
  const ref = selected ? vietnameseSentence(selected.text) : undefined
  const examples = selected?.examples?.length
    ? selected.examples
    : selected?.type === 'SENTENCE_PATTERN' && selected.example
      ? [selected.example]
      : selected?.example && selected.example !== selected.text
        ? [selected.example]
        : []
  const machine = selected ? generated.data?.phrases[selected.id] : undefined
  const record = selected
    ? byId.get(JSON.stringify([selected.type, selected.id]))
    : undefined
  return (
    <>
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
      {!selected &&
        (!type || type === 'CHUNK') &&
        renderSection('CHUNK', t('chunks'))}
      {!selected &&
        (!type || type === 'SENTENCE_PATTERN') &&
        renderSection('SENTENCE_PATTERN', t('sentencePatterns'))}
      {selected && (
        <section
          className="learning-detail"
          aria-labelledby="phrase-dialog-title"
        >
          {selected && (
            <>
              <button
                type="button"
                className="topic-back"
                onClick={() => {
                  setSelectedId(null)
                  onDetailChange?.(false)
                  window.setTimeout(
                    () =>
                      document
                        .getElementById(`${selected.type}-heading`)
                        ?.focus(),
                    0,
                  )
                }}
              >
                {t('backToPhraseList')}
              </button>
              <div className="learning-detail-header">
                <p className="eyebrow">
                  {t(selected.type === 'CHUNK' ? 'chunks' : 'sentencePatterns')}
                </p>
                <h1
                  id="phrase-dialog-title"
                  ref={detailHeading}
                  tabIndex={-1}
                  lang={language}
                >
                  {selected.text}
                </h1>
              </div>
              <div className="learning-detail-body">
                {settings.showPhonetic && selected.phonetic && (
                  <p className="vocabulary-phonetic">{selected.phonetic}</p>
                )}
                {(topics[selected.id] ?? []).length > 0 && (
                  <p>
                    <strong>{t('vocabularySubject')}:</strong>{' '}
                    {(topics[selected.id] ?? [])
                      .map((name) =>
                        phraseSubjectName(name, settings.interfaceLanguage),
                      )
                      .join(', ')}
                  </p>
                )}
                {selected.type === 'SENTENCE_PATTERN' && (
                  <h3 className="detail-section-heading">
                    {t('sentencePatternUsageHeading')}
                  </h3>
                )}
                {settings.showTranslation && (
                  <>
                    {selected.meaning.vi || ref?.vi || machine?.text.vi ? (
                      <p>
                        <strong>VI:</strong>{' '}
                        {selected.meaning.vi ?? ref?.vi ?? machine?.text.vi}
                      </p>
                    ) : (
                      <small>{t('vietnameseMissing')}</small>
                    )}
                    {language === 'zh' &&
                    (selected.meaning.zh || ref?.zh || machine?.text.zh) ? (
                      <p>
                        <strong>中文:</strong>{' '}
                        {selected.meaning.zh ?? ref?.zh ?? machine?.text.zh}
                      </p>
                    ) : null}
                    {selected.meaning.en && (
                      <p>
                        <strong>
                          EN
                          {language === 'en'
                            ? ` · ${t('grammarExplanation')}`
                            : ''}
                          :
                        </strong>{' '}
                        {selected.meaning.en}
                      </p>
                    )}
                    {(ref?.explanationVi || machine?.meaning.vi) && (
                      <p>
                        <strong>VI · {t('grammarExplanation')}:</strong>{' '}
                        {ref?.explanationVi ?? machine?.meaning.vi}
                      </p>
                    )}
                    {language === 'zh' &&
                      (ref?.explanationZh || machine?.meaning.zh) && (
                        <p>
                          <strong>中文 · {t('grammarExplanation')}:</strong>{' '}
                          {ref?.explanationZh ?? machine?.meaning.zh}
                        </p>
                      )}
                    {(ref?.origin === 'generated' ||
                      ref?.zhOrigin === 'generated' ||
                      machine) && (
                      <small>{t('generatedTranslationPending')}</small>
                    )}
                    {machine && (
                      <small>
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
                      </small>
                    )}
                    {ref?.attribution && (
                      <small>
                        {ref.attribution} ·{' '}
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
                {selected.type === 'CHUNK' &&
                  Object.keys(selected.meaning).length === 0 && (
                    <p className="footnote">
                      {t('collocationDefinitionMissing')}
                    </p>
                  )}
                {selected.type === 'SENTENCE_PATTERN' && (
                  <section className="sentence-context-section">
                    <Explanation
                      language={language}
                      sentence={selected.text}
                      lesson={linkedLessons[0]}
                    />
                    <h3 className="detail-section-heading">
                      {t('sentencePatternContextHeading')}
                    </h3>
                    <p className="footnote">
                      {t('sentencePatternContextNote')}
                    </p>
                  </section>
                )}
                {examples.length > 0 && (
                  <div>
                    <h3>{t('example')}</h3>
                    <ol>
                      {examples.map((example, index) => {
                        const exampleRef = vietnameseSentence(example)
                        const automatic =
                          machine?.examples?.[index] ??
                          (examples.length === 1 ? machine?.example : undefined)
                        const exampleTranslation =
                          exampleRef?.vi ??
                          automatic?.vi ??
                          (example === selected.text
                            ? machine?.text.vi
                            : undefined)
                        return (
                          <li key={`${selected.id}-example-${index}`}>
                            <p lang={language}>{example}</p>
                            {settings.showTranslation && (
                              <>
                                {exampleTranslation ? (
                                  <p>
                                    <strong>VI:</strong> {exampleTranslation}
                                  </p>
                                ) : (
                                  <small>{t('exampleVietnameseMissing')}</small>
                                )}
                                {(exampleRef?.origin === 'generated' ||
                                  automatic?.vi) && (
                                  <small>
                                    {t('generatedTranslationPending')}
                                  </small>
                                )}
                                {exampleRef?.attribution && (
                                  <small>
                                    {exampleRef.attribution} ·{' '}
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
                          </li>
                        )
                      })}
                    </ol>
                  </div>
                )}
                {selected.vocabularyIds.length > 0 && (
                  <p>
                    {t('relatedVocabulary')}:{' '}
                    {selected.vocabularyIds
                      .map(
                        (id) => vocabulary.find((word) => word.id === id)?.word,
                      )
                      .join(', ')}
                  </p>
                )}
                <section
                  className="phrase-analysis"
                  aria-labelledby="phrase-analysis-heading"
                >
                  <h2 id="phrase-analysis-heading">{t('phraseAnalysis')}</h2>
                  <p className="footnote">{t('phraseAnalysisSourceNote')}</p>
                  {selected.id.startsWith('zh-hsk-example-hsk') && (
                    <div className="source-tokens">
                      <h3>{t('phraseWordBreakdown')}</h3>
                      <p className="footnote">{t('phraseWordBreakdownNote')}</p>
                      {tokenState?.id !== selected.id ? (
                        <p>{t('contentLoading')}</p>
                      ) : tokenState.failed ? (
                        <p className="notice error" role="alert">
                          {t('contentLoadError')}
                        </p>
                      ) : tokenState.tokens.length === 0 ? (
                        <p>{t('phraseAnalysisUnavailable')}</p>
                      ) : (
                        <ul className="source-token-list">
                          {tokenState.tokens.map((token, index) => (
                            <li key={`${index}:${token.word}`}>
                              <strong lang="zh">{token.word}</strong>
                              <span>{token.pinyin}</span>
                              <small>EN: {token.gloss}</small>
                              <small>
                                VI:{' '}
                                {glossState?.level ===
                                selected.id.match(
                                  /^zh-hsk-example-hsk([1-6])-/,
                                )?.[1]
                                  ? (glossState.glosses[token.gloss] ??
                                    t('vietnameseMissing'))
                                  : t('contentLoading')}
                              </small>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {grammarLinksError && (
                    <p role="alert" className="notice error">
                      {t('classificationError')}
                    </p>
                  )}
                  {linkedLessons.length === 0 ? (
                    <p>{t('phraseAnalysisUnavailable')}</p>
                  ) : (
                    linkedLessons.map((lesson) => {
                      const translated = vietnameseGrammar(lesson.id)
                      const auto = generated.data?.grammar[lesson.id]
                      const exampleIndex = lesson.examples.findIndex(
                        (entry) => entry.text === selected.text,
                      )
                      const autoExample =
                        exampleIndex >= 0
                          ? auto?.examples[exampleIndex]
                          : undefined
                      const example = lesson.examples.find(
                        (entry) => entry.text === selected.text,
                      )
                      const interfaceLanguage =
                        language === 'en' && settings.interfaceLanguage === 'zh'
                          ? 'en'
                          : settings.interfaceLanguage
                      return (
                        <article className="analysis-card" key={lesson.id}>
                          <h3>
                            {translated?.title ??
                              lesson.title.vi ??
                              auto?.title.vi ??
                              lesson.title[interfaceLanguage] ??
                              lesson.title.en ??
                              (language === 'zh' ? lesson.title.zh : '') ??
                              lesson.title.vi}
                          </h3>
                          <p>
                            {translated?.explanation ??
                              lesson.explanation.vi ??
                              auto?.explanation.vi ??
                              lesson.explanation[interfaceLanguage] ??
                              lesson.explanation.en ??
                              (language === 'zh'
                                ? lesson.explanation.zh
                                : '') ??
                              lesson.explanation.vi}
                          </p>
                          {(translated || auto) && (
                            <small>{t('generatedTranslationPending')}</small>
                          )}
                          {example?.incorrect && (
                            <p>
                              {t('grammarIncorrect')}:{' '}
                              <ComparedText
                                text={example.incorrect}
                                other={selected.text}
                                wrong
                              />
                            </p>
                          )}
                          {example?.explanation && (
                            <p>
                              <strong>EN · {t('grammarExplanation')}:</strong>{' '}
                              {example.explanation}
                            </p>
                          )}
                          {(ref?.explanationVi ||
                            autoExample?.explanation.vi ||
                            machine?.meaning.vi) && (
                            <p>
                              <strong>VI · {t('grammarExplanation')}:</strong>{' '}
                              {ref?.explanationVi ??
                                autoExample?.explanation.vi ??
                                machine?.meaning.vi}
                            </p>
                          )}
                          {lesson.metadata?.reviewStatus === 'pending' && (
                            <small>{t('contentPendingReview')}</small>
                          )}
                        </article>
                      )
                    })
                  )}
                </section>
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
                  <small>
                    {t('studiedCount', { count: record.studyCount })}
                  </small>
                )}
              </div>
              <div className="vocabulary-actions">
                <button
                  type="button"
                  onClick={() =>
                    play(
                      selected.examples?.[0] ??
                        selected.example ??
                        selected.text,
                    )
                  }
                  disabled={!speechSupported()}
                >
                  {t('pronounce')}
                </button>
                <button
                  type="button"
                  onClick={() => void markStudied(selected)}
                  disabled={progress === null || saving !== null}
                >
                  {saving === selected.id ? t('saving') : t('markStudied')}
                </button>
              </div>
            </>
          )}
        </section>
      )}
      {!speechSupported() && (
        <p className="footnote">{t('speechUnavailable')}</p>
      )}
    </>
  )
}
