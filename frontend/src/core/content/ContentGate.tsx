import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { LearningLanguage } from '../database/database'
import { loadLearningContent } from './repository'
import { loadContentIndex } from './index'

export function ContentGate({
  language,
  children,
  topicId,
  scope = 'all',
}: {
  language: LearningLanguage
  children: ReactNode
  topicId?: string
  scope?: 'all' | 'topics' | 'conversations' | 'listening' | 'path'
}) {
  const { t } = useTranslation()
  const key = JSON.stringify([language, scope, topicId ?? null])
  const [state, setState] = useState<{
    key: string
    status: 'loading' | 'ready' | 'error'
  }>({ key, status: 'loading' })
  useEffect(() => {
    let active = true
    const request =
      scope === 'path' && !topicId
        ? Promise.all([
            loadLearningContent(language, 'topics'),
            loadContentIndex(language),
          ])
        : scope === 'topics' && !topicId
          ? Promise.all([
              loadLearningContent(language, 'topics'),
              loadContentIndex(language),
            ])
        : loadLearningContent(
            language,
            topicId ? { topicId } : scope === 'path' ? 'topics' : scope,
          )
    void request.then(
      () => {
        if (active) setState({ key, status: 'ready' })
      },
      () => {
        if (active) setState({ key, status: 'error' })
      },
    )
    return () => {
      active = false
    }
  }, [language, topicId, scope, key])
  if (state.key !== key || state.status === 'loading')
    return <p className="notice">{t('contentLoading')}</p>
  if (state.status === 'error')
    return (
      <p role="alert" className="notice error">
        {t('contentLoadError')}
      </p>
    )
  return children
}
