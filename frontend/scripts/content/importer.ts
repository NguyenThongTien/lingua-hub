import { createHash } from 'node:crypto'
import { gunzipSync, inflateRawSync, crc32 } from 'node:zlib'
import {
  validateVocabularyRecord,
  type VocabularyRecord,
} from '../../src/core/content/vocabulary-schema.ts'
import type { ContentSource } from '../../src/core/content/metadata.ts'
import type { LearningLanguage } from '../../src/core/database/database.ts'

export type Format = 'json' | 'jsonl' | 'csv' | 'tsv' | 'txt' | 'cedict'
export interface ImportOptions {
  language: LearningLanguage
  topics: string[]
  validTopics: string[]
  sourceId: string
  source: ContentSource
  format: Format
}
export interface ImportReport {
  total: number
  accepted: number
  duplicates: number
  rejected: { line: number; reason: string }[]
  missingVietnamese: number
  missingPronunciation: number
}
const maxBytes = 64 * 1024 * 1024
const clean = (value: string) =>
  value.normalize('NFC').trim().replace(/\s+/gu, ' ')

// ZIP parsing uses the central directory; only one ordinary file is allowed.
export function decompress(
  input: Uint8Array,
  filename: string,
): { bytes: Uint8Array; filename: string } {
  if (input.byteLength > maxBytes)
    throw new Error('Compressed input exceeds limit')
  if (/\.gz$/i.test(filename))
    return {
      bytes: gunzipSync(input, { maxOutputLength: maxBytes }),
      filename: filename.replace(/\.gz$/i, ''),
    }
  if (!/\.zip$/i.test(filename)) return { bytes: input, filename }
  const bytes = Buffer.from(input)
  let end = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--)
    if (
      bytes.readUInt32LE(i) === 0x06054b50 &&
      i + 22 + bytes.readUInt16LE(i + 20) === bytes.length
    ) {
      end = i
      break
    }
  if (
    end < 0 ||
    bytes.readUInt16LE(end + 4) !== 0 ||
    bytes.readUInt16LE(end + 6) !== 0 ||
    bytes.readUInt16LE(end + 8) !== 1 ||
    bytes.readUInt16LE(end + 10) !== 1
  )
    throw new Error('ZIP must contain exactly one file on one disk')
  const offset = bytes.readUInt32LE(end + 16)
  if (offset + 46 > end || bytes.readUInt32LE(offset) !== 0x02014b50)
    throw new Error('Invalid ZIP central directory')
  const flags = bytes.readUInt16LE(offset + 8),
    method = bytes.readUInt16LE(offset + 10),
    expectedCrc = bytes.readUInt32LE(offset + 16),
    compressed = bytes.readUInt32LE(offset + 20),
    size = bytes.readUInt32LE(offset + 24),
    nameLength = bytes.readUInt16LE(offset + 28),
    extraLength = bytes.readUInt16LE(offset + 30),
    commentLength = bytes.readUInt16LE(offset + 32),
    local = bytes.readUInt32LE(offset + 42)
  if (
    flags & 1 ||
    ![0, 8].includes(method) ||
    size > maxBytes ||
    compressed > maxBytes ||
    offset + 46 + nameLength + extraLength + commentLength > end ||
    local + 30 > offset ||
    bytes.readUInt32LE(local) !== 0x04034b50
  )
    throw new Error('Unsupported or invalid ZIP')
  const name = bytes
    .subarray(offset + 46, offset + 46 + nameLength)
    .toString('utf8')
  if (
    !name ||
    name.endsWith('/') ||
    name.startsWith('/') ||
    name.includes('\\') ||
    name.split('/').includes('..')
  )
    throw new Error('Invalid ZIP entry name')
  const start =
    local + 30 + bytes.readUInt16LE(local + 26) + bytes.readUInt16LE(local + 28)
  if (start + compressed > offset) throw new Error('Invalid ZIP entry bounds')
  const data = bytes.subarray(start, start + compressed)
  const result =
    method === 0 ? data : inflateRawSync(data, { maxOutputLength: maxBytes })
  if (result.length !== size || crc32(result) !== expectedCrc)
    throw new Error('ZIP checksum or size mismatch')
  return { bytes: result, filename: name }
}

function delimited(text: string, separator: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  let afterQuote = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (ch === '"') {
        quoted = false
        afterQuote = true
      } else field += ch
      continue
    }
    if (afterQuote && ch !== separator && ch !== '\n' && ch !== '\r')
      throw new Error('Invalid quoted field')
    if (ch === '"') {
      if (field.length) throw new Error('Invalid quoted field')
      quoted = true
    } else if (ch === separator) {
      row.push(field)
      field = ''
      afterQuote = false
    } else if (ch === '\n' || ch === '\r') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
      afterQuote = false
      if (ch === '\r' && text[i + 1] === '\n') i++
    } else field += ch
  }
  if (quoted) throw new Error('Unclosed quoted field')
  if (field.length || row.length || afterQuote) {
    row.push(field)
    rows.push(row)
  }
  const header = rows.shift()?.map(clean) ?? []
  if (
    !header.length ||
    header.some((x) => !x) ||
    new Set(header).size !== header.length
  )
    throw new Error('Invalid header')
  return rows
    .filter((r) => r.some((v) => v.trim()))
    .map((r) => {
      if (r.length !== header.length) throw new Error('Column count mismatch')
      return Object.fromEntries(header.map((key, i) => [key, r[i]]))
    })
}

function parse(text: string, format: Format): unknown[] {
  text = text.replace(/^\uFEFF/, '')
  if (format === 'json') {
    const data: unknown = JSON.parse(text)
    if (!Array.isArray(data)) throw new Error('JSON must contain an array')
    return data
  }
  if (format === 'jsonl')
    return text
      .split(/\r?\n/u)
      .filter((line) => line.trim())
      .map((line) => {
        try {
          return JSON.parse(line) as unknown
        } catch {
          return null
        }
      })
  if (format === 'csv' || format === 'tsv')
    return delimited(text, format === 'csv' ? ',' : '\t')
  if (format === 'txt')
    return text
      .split(/\r?\n/u)
      .filter((line) => line.trim())
      .map((word) => ({ word }))
  return text
    .split(/\r?\n/u)
    .filter((line) => line.trim() && !line.startsWith('#'))
    .map((line) => {
      const m = /^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+\/(.*)\/$/u.exec(line)
      return m
        ? {
            traditional: m[1],
            simplified: m[2],
            word: m[2],
            pinyin: [m[3]],
            meanings: { en: m[4].split('/').filter(Boolean) },
          }
        : null
    })
}
function stringArray(value: unknown): string[] | undefined {
  if (value === undefined || value === null || value === '') return undefined
  const values = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? [value]
      : null
  if (!values || !values.every((entry) => typeof entry === 'string'))
    throw new Error('Expected text or array of text')
  const normalized = [...new Set(values.map(clean).filter(Boolean))]
  return normalized.length ? normalized : undefined
}
export function importVocabulary(
  text: string,
  options: ImportOptions,
): { records: VocabularyRecord[]; report: ImportReport } {
  if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(options.sourceId))
    throw new Error('Invalid source ID')
  if (!options.topics.every((id) => options.validTopics.includes(id)))
    throw new Error('Unknown topic')
  const input = parse(text, options.format),
    records: VocabularyRecord[] = [],
    seen = new Set<string>()
  const report: ImportReport = {
    total: input.length,
    accepted: 0,
    duplicates: 0,
    rejected: [],
    missingVietnamese: 0,
    missingPronunciation: 0,
  }
  for (const [index, value] of input.entries()) {
    try {
      if (!value || typeof value !== 'object' || Array.isArray(value))
        throw new Error('Expected an object')
      const raw = value as Record<string, unknown>
      if (typeof raw.word !== 'string' || !clean(raw.word))
        throw new Error('Missing word')
      if (
        raw.meanings !== undefined &&
        raw.meanings !== null &&
        (typeof raw.meanings !== 'object' || Array.isArray(raw.meanings))
      )
        throw new Error('Invalid meanings')
      for (const key of ['traditional', 'simplified', 'partOfSpeech'])
        if (
          raw[key] !== undefined &&
          raw[key] !== null &&
          typeof raw[key] !== 'string'
        )
          throw new Error(`Invalid ${key}`)
      const word = clean(raw.word),
        meaning =
          raw.meanings &&
          typeof raw.meanings === 'object' &&
          !Array.isArray(raw.meanings)
            ? (raw.meanings as Record<string, unknown>)
            : {}
      const meanings = Object.fromEntries(
        (['vi', 'en', 'zh'] as const).flatMap((key) => {
          const list = stringArray(meaning[key] ?? raw[`meaning_${key}`])
          return list ? [[key, list]] : []
        }),
      )
      const ipa = stringArray(raw.ipa),
        pinyin = stringArray(raw.pinyin)
      const frequencyRank =
        raw.frequencyRank === undefined ||
        raw.frequencyRank === null ||
        raw.frequencyRank === ''
          ? undefined
          : typeof raw.frequencyRank === 'number'
            ? raw.frequencyRank
            : typeof raw.frequencyRank === 'string' &&
                /^\d+$/.test(raw.frequencyRank)
              ? Number(raw.frequencyRank)
              : NaN
      const frequencyRankKind =
        raw.frequencyRankKind === undefined || raw.frequencyRankKind === ''
          ? undefined
          : raw.frequencyRankKind
      const traditional =
          (typeof raw.traditional === 'string' && clean(raw.traditional)) ||
          undefined,
        simplified =
          (typeof raw.simplified === 'string' && clean(raw.simplified)) ||
          undefined,
        partOfSpeech =
          (typeof raw.partOfSpeech === 'string' && clean(raw.partOfSpeech)) ||
          undefined
      // Sense is included to avoid merging homographs; edits to source meanings change the ID.
      const identity = JSON.stringify([
        options.sourceId,
        options.language,
        word,
        traditional ?? '',
        simplified ?? '',
        partOfSpeech ?? '',
        ipa ?? [],
        pinyin ?? [],
        meanings,
      ])
      const id = `${options.language}-${options.sourceId}-${createHash('sha256').update(identity).digest('hex').slice(0, 24)}`
      if (seen.has(id)) {
        report.duplicates++
        continue
      }
      const record: VocabularyRecord = {
        id,
        language: options.language,
        word,
        topicIds: options.topics,
        ...(Object.keys(meanings).length ? { meanings } : {}),
        ...(ipa ? { ipa } : {}),
        ...(pinyin ? { pinyin } : {}),
        ...(traditional ? { traditional } : {}),
        ...(simplified ? { simplified } : {}),
        ...(partOfSpeech ? { partOfSpeech } : {}),
        ...(frequencyRank === undefined ? {} : { frequencyRank }),
        ...(frequencyRankKind === undefined
          ? {}
          : {
              frequencyRankKind:
                frequencyRankKind as VocabularyRecord['frequencyRankKind'],
            }),
        metadata: {
          source: options.source,
          origin: 'source',
          reviewStatus: 'pending',
          level: { system: 'unclassified' },
        },
      }
      validateVocabularyRecord(record, options.language, options.validTopics)
      seen.add(id)
      if (!record.meanings?.vi) report.missingVietnamese++
      if (!record.ipa && !record.pinyin) report.missingPronunciation++
      records.push(record)
    } catch (error) {
      report.rejected.push({
        line: index + 1,
        reason: error instanceof Error ? error.message : 'Invalid record',
      })
    }
  }
  report.accepted = records.length
  return { records, report }
}
