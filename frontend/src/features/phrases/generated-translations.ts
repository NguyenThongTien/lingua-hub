import { useEffect, useState } from 'react'

type TextTranslations = { vi?: string; en?: string; zh?: string }
export type PhraseTranslation = {
  text: TextTranslations
  meaning: TextTranslations
  example: TextTranslations
  examples?: TextTranslations[]
}
export type GrammarExampleTranslation = {
  text: TextTranslations
  incorrect: TextTranslations
  explanation: TextTranslations
}
export type GrammarTranslation = {
  title: TextTranslations
  explanation: TextTranslations
  examples: GrammarExampleTranslation[]
}
export type GeneratedTranslations = {
  version: number
  origin: 'generated'
  reviewStatus: 'pending'
  method: string
  model: {
    name: string
    authors: string[]
    license: string
    url: string
  }
  phrases: Record<string, PhraseTranslation>
  grammar: Record<string, GrammarTranslation>
}
type GeneratedTranslationState = {
  topicId: string
  data?: GeneratedTranslations
  failed: boolean
  loading: boolean
}
const files = import.meta.glob<{ default: GeneratedTranslations }>(
  '../../content/phase05-generated/*.json',
)
const cache = new Map<string, Promise<GeneratedTranslations>>()
function load(topicId: string): Promise<GeneratedTranslations> | undefined {
  const loader = files[`../../content/phase05-generated/${topicId}.json`]
  if (!loader) return undefined
  let request = cache.get(topicId)
  if (!request) {
    request = loader()
      .then((module) => module.default)
      .catch((error: unknown) => {
        cache.delete(topicId)
        throw error
      })
    cache.set(topicId, request)
  }
  return request
}
export function useGeneratedTranslations(topicId: string) {
  const [state, setState] = useState<GeneratedTranslationState | null>(null)
  useEffect(() => {
    const request = load(topicId)
    if (!request) return
    let active = true
    void request
      .then((data) => {
        if (active) setState({ topicId, data, failed: false, loading: false })
      })
      .catch(() => {
        if (active) setState({ topicId, failed: true, loading: false })
      })
    return () => {
      active = false
    }
  }, [topicId])
  return state?.topicId === topicId
    ? state
    : {
        topicId,
        data: undefined,
        failed: false,
        loading: !!files[`../../content/phase05-generated/${topicId}.json`],
      }
}
