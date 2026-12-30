import { useTranslation } from 'react-i18next'
import { changedWords, guideFor } from './guides'
import type { GrammarLesson } from './catalog'

export function Explanation({
  language,
  lesson,
  sentence,
}: {
  language: 'en' | 'zh'
  lesson?: GrammarLesson
  sentence?: string
}) {
  const { t } = useTranslation()
  const guide =
    (lesson && guideFor(language, lesson.title[language] ?? '', 'title')) ??
    (sentence && guideFor(language, sentence, 'sentence'))
  if (!guide) return null
  const [, , form, usage, example, practice, answer] = guide
  return (
    <aside lang="vi" className="study-guide" key={sentence ?? lesson?.id}>
      <h4>{form}</h4>
      <p>{usage}</p>
      <p className="guide-example">{example}</p>
      <p>
        <strong>{t('guidePractice')}</strong> · {practice}
      </p>
      <details>
        <summary>{t('guideAnswer')}</summary>
        <p>{answer}</p>
      </details>
      <small>{t('contentPendingReview')}</small>
    </aside>
  )
}

export function ComparedText({
  text,
  other,
  wrong = false,
}: {
  text: string
  other?: string
  wrong?: boolean
}) {
  if (!other) return text
  const [before, change, after] = changedWords(text, other)
  return (
    <>
      {before}
      {change &&
        (wrong ? (
          <del className="guide-error">{change}</del>
        ) : (
          <mark className="guide-fix">{change}</mark>
        ))}
      {after}
    </>
  )
}
