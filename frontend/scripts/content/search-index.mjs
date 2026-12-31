import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { Buffer } from 'node:buffer'
import console from 'node:console'
import process from 'node:process'

const contentRoot = resolve('src/content')
const outputRoot = resolve('public/search-index')
const languages = ['en', 'zh']
const typeMap = {
  vocabulary: 'vocabulary',
  phrases: 'chunks',
  grammar: 'grammar',
  conversations: 'conversations',
  listening: 'listening',
}
const searchableKeys = new Set([
  'word',
  'simplified',
  'traditional',
  'phonetic',
  'ipa',
  'pinyin',
  'text',
  'title',
  'category',
  'meaning',
  'meanings',
  'explanation',
  'example',
  'examples',
  'translation',
  'transcript',
])

async function filesIn(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true })
  const result = []
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name
    if (entry.isDirectory())
      result.push(...(await filesIn(resolve(directory, entry.name), relative)))
    else if (entry.name.endsWith('.json') && relative !== 'topics.json')
      result.push(relative)
  }
  return result.sort()
}

function strings(value, output = []) {
  if (typeof value === 'string') output.push(value)
  else if (Array.isArray(value))
    value.forEach((entry) => strings(entry, output))
  else if (value && typeof value === 'object')
    for (const [key, entry] of Object.entries(value))
      if (searchableKeys.has(key) || ['vi', 'en', 'zh'].includes(key))
        strings(entry, output)
  return output
}

function localize(value, fallback = '', fillMissing = true) {
  if (typeof value === 'string') return { vi: value, en: value, zh: value }
  const asText = (entry) =>
    Array.isArray(entry)
      ? entry.filter((part) => typeof part === 'string').join('; ')
      : typeof entry === 'string'
        ? entry
        : ''
  const fallbackText = fillMissing
    ? asText(value?.vi) || asText(value?.en) || asText(value?.zh) || fallback
    : fallback
  return {
    vi: asText(value?.vi) || fallbackText,
    en: asText(value?.en) || fallbackText,
    zh: asText(value?.zh) || fallbackText,
  }
}

function itemType(type, item) {
  if (type === 'phrases')
    return item.type === 'SENTENCE_PATTERN' ? 'sentencePatterns' : 'chunks'
  return typeMap[type]
}

function makeEntry(type, item, topicLevels) {
  const topicId = item.topicId ?? item.topicIds?.[0]
  const topicLevel = topicLevels.get(topicId) ?? 'UNCLASSIFIED'
  const metadataLevel = item.metadata?.level
  const level =
    metadataLevel?.system === 'CEFR'
      ? metadataLevel.level
      : metadataLevel?.system === 'HSK'
        ? `HSK${metadataLevel.level}`
        : topicLevel
  const title = localize(
    item.title ?? item.word ?? item.text ?? item.simplified ?? item.id,
    item.id,
  )
  const dialogueSummary = Array.isArray(item.lines)
    ? Object.fromEntries(
        ['vi', 'en', 'zh'].map((locale) => [
          locale,
          item.lines
            .map((line) => line.translation?.[locale] ?? line.text)
            .join(' · '),
        ]),
      )
    : undefined
  const summary = localize(
    item.meaning ??
      item.meanings ??
      item.phonetic ??
      item.pinyin ??
      item.ipa ??
      item.explanation ??
      item.translation ??
      dialogueSummary ??
      item.transcript,
    '',
    false,
  )
  const referenceSenses = item.dictionaryReference?.senses ?? []
  const referenceGlosses = referenceSenses.flatMap((sense) => sense.glosses ?? [])
  if (!summary.vi && referenceGlosses.length)
    summary.vi = [...new Set(referenceGlosses)].join('; ')
  const searchable = [
    ...new Set(
      [
        ...strings(item),
        ...referenceGlosses,
        ...referenceSenses.flatMap((sense) =>
          (sense.examples ?? []).flatMap((example) => [
            example.text,
            example.translation,
          ]),
        ),
      ]
        .map((part) => part.trim())
        .filter(Boolean),
    ),
  ]
  return {
    id: item.id,
    topicId,
    type: itemType(type, item),
    level,
    title,
    summary,
    search: searchable.join(' ').normalize('NFKC').toLocaleLowerCase(),
  }
}

const targets = []
for (const language of languages) {
  const topics = JSON.parse(
    await readFile(resolve(contentRoot, language, 'topics.json'), 'utf8'),
  )
  const topicLevels = new Map(topics.map((topic) => [topic.id, topic.level]))
  const entries = []
  for (const relative of await filesIn(resolve(contentRoot, language))) {
    const type = relative.split('/')[0]
    if (!typeMap[type]) continue
    const records = JSON.parse(
      await readFile(resolve(contentRoot, language, relative), 'utf8'),
    )
    for (const item of records) entries.push(makeEntry(type, item, topicLevels))
  }
  const ids = new Set()
  for (const entry of entries) {
    const key = `${entry.type}:${entry.id}`
    if (ids.has(key)) throw new Error(`Duplicate search entry: ${key}`)
    ids.add(key)
  }
  const content = `${JSON.stringify({ version: 1, language, entries })}\n`
  targets.push({ path: resolve(outputRoot, `${language}.json`), content })
}

if (process.argv.includes('--write')) {
  await mkdir(outputRoot, { recursive: true })
  for (const target of targets) await writeFile(target.path, target.content)
  console.log(
    `Search indexes written: ${targets.map((target) => `${target.path.split('/').at(-1)} ${(Buffer.byteLength(target.content) / 1024 / 1024).toFixed(2)} MiB`).join(', ')}`,
  )
} else {
  for (const target of targets) {
    let current
    try {
      current = await readFile(target.path, 'utf8')
    } catch {
      current = ''
    }
    if (current !== target.content)
      throw new Error('Search index is stale; run npm run data:build')
    console.log(
      `${target.path.split('/').at(-1)} current (${(Buffer.byteLength(current) / 1024 / 1024).toFixed(2)} MiB)`,
    )
  }
}
