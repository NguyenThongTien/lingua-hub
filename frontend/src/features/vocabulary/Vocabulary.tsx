import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LearningProgress } from '../../core/database/database'
import { speak, speechSupported } from '../../core/speech/speech'
import type { Settings } from '../../core/storage/settings'
import { getVocabulary } from './catalog'
import { Pagination, PAGE_SIZE } from '../../shared/components/Pagination'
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
  const [page, setPage] = useState(0)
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

  const search = query.normalize('NFKC').trim().toLocaleLowerCase()
  const filteredWords = search
    ? words.filter((item) =>
        [
          item.word,
          ...Object.values(item.meaning),
          ...(item.dictionaryReference?.senses.flatMap(
            (sense) => sense.glosses,
          ) ?? []),
        ].some((value) =>
          value?.normalize('NFKC').toLocaleLowerCase().includes(search),
        ),
      )
    : words
  const currentPage = Math.min(
    page,
    Math.max(0, Math.ceil(filteredWords.length / PAGE_SIZE) - 1),
  )
  const pageWords = filteredWords.slice(
    currentPage * PAGE_SIZE,
    (currentPage + 1) * PAGE_SIZE,
  )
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
      <label>
        {t('searchVocabulary')}{' '}
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setPage(0)
          }}
        />
      </label>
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
        <div className="vocabulary-list">
          {pageWords.map((item) => {
            const record = progressById.get(item.id)
            return (
              <article className="vocabulary-card" key={item.id}>
                <div>
                  <h3 lang={language}>{item.word}</h3>
                  {settings.showPhonetic && item.phonetic && (
                    <p className="vocabulary-phonetic">{item.phonetic}</p>
                  )}
                  {settings.showPhonetic &&
                  item.dictionaryReference?.ipa.length ? (
                    <p className="vocabulary-phonetic">
                      {t('referenceIpa')}:{' '}
                      {item.dictionaryReference.ipa.join(', ')}
                    </p>
                  ) : null}
                  {settings.showTranslation && (
                    <p>
                      {item.meaning[settings.interfaceLanguage] ??
                        (settings.interfaceLanguage === 'vi' &&
                        item.dictionaryReference?.senses.length
                          ? t('seeVietnameseReference')
                          : t('meaningUnavailable'))}
                    </p>
                  )}
                  {settings.showTranslation &&
                    settings.interfaceLanguage !== 'en' &&
                    item.meaning.en && (
                      <p>
                        {t('englishDefinition')}: {item.meaning.en}
                      </p>
                    )}
                  {item.traditional && item.traditional !== item.word && (
                    <p>
                      {t('traditionalChinese')}: {item.traditional}
                    </p>
                  )}
                  {item.simplified && item.simplified !== item.word && (
                    <p>
                      {t('simplifiedChinese')}: {item.simplified}
                    </p>
                  )}
                  {item.partOfSpeech && <small>{item.partOfSpeech}</small>}
                  {item.dictionaryReference && (
                    <details>
                      <summary>{t('dictionaryReference')}</summary>
                      <p className="footnote">{t('dictionaryReferenceNote')}</p>
                      <p>
                        <a
                          href={item.dictionaryReference.entryUrl}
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
                        item.dictionaryReference.senses.map((sense) => (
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
                  {item.frequencyRank && (
                    <small>
                      {t(
                        item.frequencyRankKind === 'source-order'
                          ? 'sourceListPosition'
                          : 'frequencyRank',
                        { rank: item.frequencyRank },
                      )}
                    </small>
                  )}
                  {item.metadata?.reviewStatus === 'pending' && (
                    <small>{t('contentPendingReview')}</small>
                  )}
                  {item.metadata?.source && (
                    <small>
                      {t('contentSource')}:{' '}
                      <a
                        href={item.metadata.source.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {item.metadata.source.name}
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
      <Pagination
        page={currentPage}
        total={filteredWords.length}
        onChange={setPage}
      />
      {!speechSupported() && (
        <p className="footnote">{t('speechUnavailable')}</p>
      )}
    </section>
  )
}
