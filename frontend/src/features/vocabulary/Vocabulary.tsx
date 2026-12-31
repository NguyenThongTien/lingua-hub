import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LearningProgress } from '../../core/database/database'
import { speak, speechSupported } from '../../core/speech/speech'
import type { Settings } from '../../core/storage/settings'
import { getVocabulary, type VocabularyItem } from './catalog'
import { subjectName } from './subject-names'
import {
  matchesClassification,
  referenceClassifications,
  vocabularyLevel,
} from './classification'
import { loadVocabularyProgress, saveVocabularyStudy } from './repository'

export function Vocabulary({
  topicId,
  settings,
  initialItemId,
}: {
  topicId: string
  settings: Settings
  initialItemId?: string
}) {
  const { t } = useTranslation()
  const [progress, setProgress] = useState<LearningProgress[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState(false)
  const [speechError, setSpeechError] = useState(false)
  const [visibleCount, setVisibleCount] = useState(300)
  const [level, setLevel] = useState('all')
  const [subject, setSubject] = useState('all')
  const [classification, setClassification] = useState<
    Record<string, string[][]>
  >({})
  const [classificationError, setClassificationError] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(
    initialItemId ?? null,
  )
  const dialogRef = useRef<HTMLDialogElement>(null)
  const subjectRef = useRef<HTMLDetailsElement>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const [query, setQuery] = useState('')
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

  useEffect(() => {
    let active = true
    const request =
      language === 'en'
        ? import('../../content/englishcue-classification.json')
        : import('../../content/thuocl-classification.json')
    void request
      .then((module) => {
        if (active) setClassification(module.default.data)
      })
      .catch(() => {
        if (active) setClassificationError(true)
      })
    return () => {
      active = false
    }
  }, [language])

  useEffect(() => {
    const dialog = dialogRef.current
    if (selectedId && dialog && !dialog.open) dialog.showModal()
    if (!selectedId && dialog?.open) dialog.close()
  }, [selectedId])

  let words: VocabularyItem[]
  try {
    words = getVocabulary(language, topicId)
  } catch {
    return (
      <p role="alert" className="notice error">
        {t('vocabularyError')}
      </p>
    )
  }
  const search = query.normalize('NFKC').trim().toLocaleLowerCase()
  const referencesOf = (item: VocabularyItem) =>
    referenceClassifications(item, classification)
  const levelOf = vocabularyLevel
  const levels = [
    ...new Set(
      words.flatMap((item) => [
        levelOf(item),
        ...referencesOf(item).map((entry) => entry[1]),
      ]),
    ),
  ].sort((a, b) =>
    a === 'unclassified'
      ? 1
      : b === 'unclassified'
        ? -1
        : a.localeCompare(b, undefined, { numeric: true }),
  )
  const subjects = [
    ...new Set(
      words.flatMap((item) => referencesOf(item).map((entry) => entry[0])),
    ),
  ].sort((a, b) =>
    subjectName(a, settings.interfaceLanguage).localeCompare(
      subjectName(b, settings.interfaceLanguage),
      settings.interfaceLanguage,
    ),
  )
  const subjectCounts = new Map<string, number>()
  for (const item of words) {
    for (const name of new Set(referencesOf(item).map(([name]) => name)))
      subjectCounts.set(name, (subjectCounts.get(name) ?? 0) + 1)
  }
  const searchedWords = search
    ? words.filter((item) =>
        [
          item.word,
          item.phonetic,
          item.traditional,
          ...Object.values(item.meaning),
          ...(item.dictionaryReference?.senses.flatMap(
            (sense) => sense.glosses,
          ) ?? []),
        ].some((value) =>
          value?.normalize('NFKC').toLocaleLowerCase().includes(search),
        ),
      )
    : words
  const filteredWords = searchedWords.filter((item) =>
    matchesClassification(item, classification, level, subject),
  )
  const pageWords = filteredWords.slice(0, visibleCount)
  const selected = words.find((item) => item.id === selectedId)
  const selectedHasAnyDefinition =
    Boolean(selected) &&
    (Object.values(selected.meaning).some(Boolean) ||
      Boolean(selected.dictionaryReference?.senses.length))
  const progressById = new Map(
    progress?.map((item) => [item.contentId, item]) ?? [],
  )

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
      <label className="vocabulary-search">
        {t('searchVocabulary')}{' '}
        <input
          type="search"
          aria-label={t('searchVocabulary')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setVisibleCount(300)
          }}
        />
      </label>
      <label className="vocabulary-level-filter">
        {t('vocabularyLevel')}{' '}
        <select
          value={level}
          onChange={(event) => {
            setLevel(event.target.value)
            setVisibleCount(300)
          }}
        >
          <option value="all">{t('allLevels')}</option>
          {levels.map((value) => (
            <option key={value} value={value}>
              {value === 'unclassified' ? t('unclassifiedLevel') : value}
            </option>
          ))}
        </select>
      </label>
      {
        <>
          <div className="vocabulary-level-filter subject-filter">
            <span id="subject-filter-label">{t('vocabularySubject')}</span>
            <details
              ref={subjectRef}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.currentTarget.open = false
                  event.currentTarget.querySelector('summary')?.focus()
                }
              }}
            >
              <summary aria-labelledby="subject-filter-label subject-filter-value">
                <span id="subject-filter-value">
                  {subject === 'all'
                    ? t('allVocabularySubjects')
                    : subject === 'unclassified'
                      ? t('subjectUnclassified')
                      : subjectName(subject, settings.interfaceLanguage)}
                </span>
              </summary>
              <div
                className="subject-options"
                role="group"
                aria-labelledby="subject-filter-label"
              >
                {['all', ...subjects, 'unclassified'].map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={subject === value}
                    onClick={() => {
                      setSubject(value)
                      setVisibleCount(300)
                      if (subjectRef.current) {
                        subjectRef.current.open = false
                        subjectRef.current.querySelector('summary')?.focus()
                      }
                    }}
                  >
                    {value === 'all'
                      ? t('allVocabularySubjects')
                      : value === 'unclassified'
                        ? t('subjectUnclassified')
                        : subjectName(value, settings.interfaceLanguage)}
                  </button>
                ))}
              </div>
            </details>
          </div>
          {language === 'en' ? (
            <p className="footnote">
              {t('classificationReference')}{' '}
              <a
                href="https://englishcue.app/datasets/english-vocabulary-by-topic"
                target="_blank"
                rel="noreferrer"
              >
                EnglishCue
              </a>{' '}
              ·{' '}
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noreferrer"
              >
                CC BY 4.0
              </a>
            </p>
          ) : (
            <p className="footnote">
              {t('thuoclReference')}{' '}
              <a
                href="https://github.com/thunlp/THUOCL"
                target="_blank"
                rel="noreferrer"
              >
                THUOCL
              </a>{' '}
              (
              <a href="/THUOCL-LICENSE.txt" target="_blank" rel="noreferrer">
                MIT
              </a>
              ) ·{' '}
              <a
                href="https://huggingface.co/datasets/Thoria/mandarin-most-common-words-tr-en"
                target="_blank"
                rel="noreferrer"
              >
                Mandarin Most Common Words
              </a>{' '}
              (Stephanie Liu, Kamil Murat Yılmaz and contributors, CC BY 4.0;
              adapted)
            </p>
          )}
          {classificationError && (
            <p role="alert" className="notice error">
              {t('classificationError')}
            </p>
          )}
        </>
      }
      {language === 'zh' && topicId.startsWith('zh-hsk') && (
        <>
          <p className="footnote">{t('hskCombinedNote')}</p>
          <div
            className="vocabulary-subject-chips"
            aria-label={t('vocabularySubject')}
          >
            <button
              type="button"
              aria-pressed={subject === 'all'}
              onClick={() => {
                setSubject('all')
                setVisibleCount(300)
              }}
            >
              {t('allVocabularySubjects')} ({words.length})
            </button>
            {subjects.map((name) => (
              <button
                type="button"
                key={name}
                aria-pressed={subject === name}
                onClick={() => {
                  setSubject(name)
                  setVisibleCount(300)
                }}
              >
                {subjectName(name, settings.interfaceLanguage)} (
                {subjectCounts.get(name) ?? 0})
              </button>
            ))}
            <button
              type="button"
              aria-pressed={subject === 'unclassified'}
              onClick={() => {
                setSubject('unclassified')
                setVisibleCount(300)
              }}
            >
              {t('subjectUnclassified')} (
              {words.filter((item) => referencesOf(item).length === 0).length})
            </button>
          </div>
        </>
      )}
      {topicId.startsWith('zh-hsk2021-') && (
        <p className="footnote">
          {t('hsk2021SourcesNote')}{' '}
          <a
            href="https://github.com/ayman-ezz/hsk-3.0-word-list"
            target="_blank"
            rel="noreferrer"
          >
            HSK University
          </a>{' '}
          (CC BY 4.0) ·{' '}
          <a href="https://cc-cedict.org/" target="_blank" rel="noreferrer">
            CC-CEDICT
          </a>{' '}
          ·{' '}
          <a
            href="https://github.com/ph0ngp/CVDICT"
            target="_blank"
            rel="noreferrer"
          >
            CVDICT
          </a>{' '}
          (CC BY-SA 4.0)
        </p>
      )}
      {topicId.startsWith('zh-hsk30-2025-') && (
        <p className="footnote">
          {t('hskSourcesNote')}{' '}
          <a
            href="https://chinese-typing-practice.com/data/"
            target="_blank"
            rel="noreferrer"
          >
            HSK data
          </a>{' '}
          (CC BY 4.0) ·{' '}
          <a href="https://cc-cedict.org/" target="_blank" rel="noreferrer">
            CC-CEDICT
          </a>{' '}
          ·{' '}
          <a
            href="https://github.com/ph0ngp/CVDICT"
            target="_blank"
            rel="noreferrer"
          >
            CVDICT
          </a>{' '}
          ·{' '}
          <a
            href="https://creativecommons.org/licenses/by-sa/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY-SA 4.0
          </a>
        </p>
      )}
      {topicId === 'en-ngsl-common' && (
        <p className="footnote">
          {t('ngslAttribution')}{' '}
          <a
            href="https://www.newgeneralservicelist.com/new-general-service-list"
            target="_blank"
            rel="noreferrer"
          >
            NGSL 1.2
          </a>{' '}
          ·{' '}
          <a
            href="https://creativecommons.org/licenses/by-sa/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY-SA 4.0
          </a>
        </p>
      )}
      {topicId === 'en-ngsl-gr' && (
        <p className="footnote">
          {t('ngslGrAttribution')}{' '}
          <a
            href="https://www.newgeneralservicelist.com/ngsl-graded-reader"
            target="_blank"
            rel="noreferrer"
          >
            NGSL-GR 1.0
          </a>{' '}
          ·{' '}
          <a
            href="https://creativecommons.org/licenses/by-sa/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY-SA 4.0
          </a>
        </p>
      )}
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
      {filteredWords.length === 0 ? (
        <p className="notice">{t('noVocabulary')}</p>
      ) : (
        <div className="vocabulary-tag-grid">
          {pageWords.map((item) => {
            const vietnamese =
              item.meaning.vi ??
              item.dictionaryReference?.senses
                .flatMap((sense) => sense.glosses)
                .slice(0, 2)
                .join('; ')
            const hasAnyDefinition =
              Object.values(item.meaning).some(Boolean) ||
              Boolean(item.dictionaryReference?.senses.length)
            const phonetic =
              item.phonetic ?? item.dictionaryReference?.ipa.join(', ')
            return (
              <div className="vocabulary-tag" key={item.id}>
                <button
                  className="vocabulary-tag-detail"
                  type="button"
                  onClick={(event) => {
                    triggerRef.current = event.currentTarget
                    setSelectedId(item.id)
                  }}
                >
                  <strong lang={language}>{item.word}</strong>
                  {settings.showPhonetic && phonetic && (
                    <span className="vocabulary-phonetic">{phonetic}</span>
                  )}
                  {settings.showTranslation && (
                    <span>
                      {vietnamese ||
                        t(
                          hasAnyDefinition
                            ? 'vietnameseMissing'
                            : 'vocabularySourceMeaningMissing',
                        )}
                    </span>
                  )}
                </button>
                <button
                  className="vocabulary-tag-speech"
                  type="button"
                  onClick={() => play(item.word)}
                  disabled={!speechSupported()}
                  aria-label={`${t('pronounce')}: ${item.word}`}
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
      {visibleCount < filteredWords.length && (
        <button
          type="button"
          className="vocabulary-more"
          onClick={() => setVisibleCount((count) => count + 300)}
        >
          {t('showMoreVocabulary', {
            remaining: filteredWords.length - pageWords.length,
          })}
        </button>
      )}
      <dialog
        ref={dialogRef}
        className="vocabulary-dialog"
        aria-labelledby="vocabulary-dialog-title"
        onClose={() => {
          setSelectedId(null)
          triggerRef.current?.focus()
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
      >
        {selected && (
          <>
            <div className="vocabulary-dialog-header">
              <h3 id="vocabulary-dialog-title" lang={language}>
                {selected.word}
              </h3>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label={t('closeVocabulary')}
              >
                ×
              </button>
            </div>
            <div className="vocabulary-dialog-content">
              {settings.showTranslation && (
                <p>
                  {selected.meaning[settings.interfaceLanguage] ??
                    (settings.interfaceLanguage === 'vi' &&
                    selected.dictionaryReference?.senses.length
                      ? t('seeVietnameseReference')
                      : t(
                          selectedHasAnyDefinition
                            ? 'vocabularyTranslationMissing'
                            : 'vocabularySourceMeaningMissing',
                        ))}
                </p>
              )}
              {settings.showPhonetic && selected.phonetic && (
                <p className="vocabulary-phonetic">{selected.phonetic}</p>
              )}
              {settings.showPhonetic &&
              selected.dictionaryReference?.ipa.length ? (
                <p className="vocabulary-phonetic">
                  {t('referenceIpa')}:{' '}
                  {selected.dictionaryReference.ipa.join(', ')}
                </p>
              ) : null}
              {settings.showTranslation &&
                settings.interfaceLanguage !== 'en' &&
                selected.meaning.en && (
                  <p>
                    {t('englishDefinition')}: {selected.meaning.en}
                  </p>
                )}
              {selected.traditional &&
                selected.traditional !== selected.word && (
                  <p>
                    {t('traditionalChinese')}: {selected.traditional}
                  </p>
                )}
              {selected.simplified && selected.simplified !== selected.word && (
                <p>
                  {t('simplifiedChinese')}: {selected.simplified}
                </p>
              )}
              {selected.partOfSpeech && <small>{selected.partOfSpeech}</small>}
              {selected.dictionaryReference && (
                <details open>
                  <summary>{t('dictionaryReference')}</summary>
                  <p className="footnote">{t('dictionaryReferenceNote')}</p>
                  <p>
                    <a
                      href={selected.dictionaryReference.entryUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t('dictionaryOriginalEntry')}
                    </a>{' '}
                    ·{' '}
                    <a
                      href="https://creativecommons.org/licenses/by-sa/4.0/"
                      target="_blank"
                      rel="noreferrer"
                    >
                      CC BY-SA 4.0
                    </a>
                  </p>
                  {settings.showTranslation &&
                    selected.dictionaryReference.senses.map((sense) => (
                      <div key={sense.id}>
                        <p>
                          <strong>
                            {t(`pos_${sense.partOfSpeech}`, {
                              defaultValue: sense.partOfSpeech,
                            })}
                            :
                          </strong>{' '}
                          {sense.glosses.join('; ')}
                        </p>
                        {sense.examples.map((example, index) => (
                          <p key={`${sense.id}:${index}`}>
                            {example.text} — {example.translation}
                          </p>
                        ))}
                      </div>
                    ))}
                </details>
              )}
              {selected.frequencyRank && (
                <small>
                  {t(
                    selected.frequencyRankKind === 'source-order'
                      ? 'sourceListPosition'
                      : 'frequencyRank',
                    { rank: selected.frequencyRank },
                  )}
                </small>
              )}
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
                  </a>
                </small>
              )}
              {progressById.get(selected.id) && (
                <small>
                  {t('studiedCount', {
                    count: progressById.get(selected.id)?.studyCount,
                  })}
                </small>
              )}
            </div>
            <div className="vocabulary-actions">
              <button
                type="button"
                onClick={() => play(selected.word)}
                disabled={!speechSupported()}
              >
                {t('pronounce')}
              </button>
              <button
                type="button"
                onClick={() => void markStudied(selected.id, selected.word)}
                disabled={progress === null || saving !== null}
              >
                {saving === selected.id ? t('saving') : t('markStudied')}
              </button>
            </div>
          </>
        )}
      </dialog>
      {!speechSupported() && (
        <p className="footnote">{t('speechUnavailable')}</p>
      )}
    </section>
  )
}
