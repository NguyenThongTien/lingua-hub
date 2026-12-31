import type { LearningLanguage } from '../database/database.ts'

export interface ContentSource {
  name: string
  url: string
  version: string
  license: string
  attribution: string
}

export type ContentLevel =
  | { system: 'CEFR'; level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' }
  | { system: 'HSK'; version: '2.0' | '3.0'; level: number | '7-9' }
  | { system: 'unclassified' }

export interface ContentMetadata {
  source?: ContentSource
  reviewStatus?: 'pending' | 'reviewed' | 'rejected'
  origin?: 'source' | 'generated'
  generatedFields?: Partial<
    Record<
      'vi' | 'en' | 'zh',
      {
        origin: 'generated'
        reviewStatus: 'pending' | 'reviewed'
        method: string
      }
    >
  >
  level?: ContentLevel
  levelAssignment?: {
    origin: 'generated'
    reviewStatus: 'pending' | 'reviewed'
    method: string
    source: ContentSource
  }
  topicIds?: string[]
}

// Legacy catalogs have no metadata. Never infer a source or review status for them.
export function validateContentMetadata(
  value: unknown,
  language: LearningLanguage,
  topicIds: readonly string[],
): void {
  if (value === undefined) return
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid content metadata')
  const metadata = value as Record<string, unknown>
  if (metadata.source !== undefined) {
    if (
      !metadata.source ||
      typeof metadata.source !== 'object' ||
      Array.isArray(metadata.source)
    )
      throw new Error('Invalid content source')
    const source = metadata.source as Record<string, unknown>
    if (
      !['name', 'url', 'version', 'license', 'attribution'].every(
        (key) =>
          typeof source[key] === 'string' &&
          (source[key] as string).trim().length > 0,
      )
    )
      throw new Error('Invalid content source')
    try {
      const url = new URL(source.url as string)
      if (url.protocol !== 'https:' && url.protocol !== 'http:')
        throw new Error()
    } catch {
      throw new Error('Invalid content source URL')
    }
  }
  if (
    metadata.reviewStatus !== undefined &&
    !['pending', 'reviewed', 'rejected'].includes(
      metadata.reviewStatus as string,
    )
  )
    throw new Error('Invalid review status')
  if (
    metadata.origin !== undefined &&
    !['source', 'generated'].includes(metadata.origin as string)
  )
    throw new Error('Invalid content origin')
  if (metadata.generatedFields !== undefined) {
    if (
      !metadata.generatedFields ||
      typeof metadata.generatedFields !== 'object' ||
      Array.isArray(metadata.generatedFields)
    )
      throw new Error('Invalid generated fields')
    for (const [field, raw] of Object.entries(metadata.generatedFields)) {
      if (
        !['vi', 'en', 'zh'].includes(field) ||
        !raw ||
        typeof raw !== 'object' ||
        Array.isArray(raw)
      )
        throw new Error('Invalid generated field')
      const value = raw as Record<string, unknown>
      if (
        value.origin !== 'generated' ||
        !['pending', 'reviewed'].includes(value.reviewStatus as string) ||
        typeof value.method !== 'string' ||
        !value.method.trim()
      )
        throw new Error('Invalid generated field')
    }
  }
  if (metadata.origin === 'generated' && metadata.reviewStatus === undefined)
    throw new Error('Generated content requires a review status')
  if (
    metadata.topicIds !== undefined &&
    (!Array.isArray(metadata.topicIds) ||
      new Set(metadata.topicIds).size !== metadata.topicIds.length ||
      !metadata.topicIds.every(
        (id: unknown) => typeof id === 'string' && topicIds.includes(id),
      ))
  )
    throw new Error('Invalid content topics')
  if (metadata.level !== undefined) {
    if (
      !metadata.level ||
      typeof metadata.level !== 'object' ||
      Array.isArray(metadata.level)
    )
      throw new Error('Invalid content level')
    const level = metadata.level as Record<string, unknown>
    const valid =
      level.system === 'unclassified' ||
      (language === 'en' &&
        level.system === 'CEFR' &&
        ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(level.level as string)) ||
      (language === 'zh' &&
        level.system === 'HSK' &&
        (level.version === '2.0' || level.version === '3.0') &&
        ((level.version === '3.0' && level.level === '7-9') ||
          (typeof level.level === 'number' &&
            Number.isInteger(level.level) &&
            level.level >= 1 &&
            level.level <= (level.version === '2.0' ? 6 : 9))))
    if (!valid) throw new Error('Invalid content level')
  }
  if (metadata.levelAssignment !== undefined) {
    const assignment = metadata.levelAssignment as Record<string, unknown>
    if (
      !assignment ||
      assignment.origin !== 'generated' ||
      !['pending', 'reviewed'].includes(assignment.reviewStatus as string) ||
      typeof assignment.method !== 'string' ||
      !assignment.method.trim()
    )
      throw new Error('Invalid generated level assignment')
    validateContentMetadata(
      { source: assignment.source },
      language,
      topicIds,
    )
  }
}
