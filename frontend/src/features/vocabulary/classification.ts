import type { VocabularyItem } from './catalog.ts'

export type ClassificationIndex = Record<string, string[][]>

export function referenceClassifications(
  item: VocabularyItem,
  index: ClassificationIndex,
): string[][] {
  const word = item.word.normalize('NFKC').trim().toLowerCase()
  if (item.language === 'zh') {
    const reading = (item.phonetic ?? '')
      .normalize('NFC')
      .toLowerCase()
      .replace(/[\s'’]/g, '')
    return index[`${word}\0${reading}`] ?? []
  }
  return index[word] ?? []
}

export function vocabularyLevel(item: VocabularyItem): string {
  const value = item.metadata?.level
  if (value?.system === 'CEFR') return value.level
  if (value?.system === 'HSK') return `HSK ${value.version} · ${value.level}`
  return 'unclassified'
}

export function matchesClassification(
  item: VocabularyItem,
  index: ClassificationIndex,
  level: string,
  subject: string,
): boolean {
  const references = referenceClassifications(item, index)
  if (subject === 'unclassified')
    return (
      references.length === 0 &&
      (level === 'all' || vocabularyLevel(item) === level)
    )
  if (subject !== 'all')
    return references.some(
      ([topic, referenceLevel]) =>
        topic === subject && (level === 'all' || referenceLevel === level),
    )
  if (level === 'all') return true
  if (level === 'unclassified')
    return vocabularyLevel(item) === 'unclassified' && references.length === 0
  return (
    vocabularyLevel(item) === level ||
    references.some((entry) => entry[1] === level)
  )
}
