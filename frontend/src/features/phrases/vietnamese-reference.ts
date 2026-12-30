import reference from '../../content/phase05-vi-reference.json' with { type: 'json' }

type SentenceReference = {
  vi: string
  origin: 'source' | 'generated'
  zh?: string
  zhOrigin?: 'generated'
  zhReviewStatus?: 'pending'
  explanationVi?: string
  explanationZh?: string
  attribution?: string
  reviewStatus?: 'pending'
}
type GrammarReference = {
  title: string
  explanation: string
  titleZh?: string
  explanationZh?: string
  origin: 'generated'
  reviewStatus: 'pending'
}
const sentences: Record<string, SentenceReference> =
  reference.sentences as Record<string, SentenceReference>
const grammar = reference.grammar as Record<string, GrammarReference>

export function vietnameseSentence(
  text: string,
): SentenceReference | undefined {
  return sentences[text]
}
export function vietnameseGrammar(id: string): GrammarReference | undefined {
  return grammar[id]
}
