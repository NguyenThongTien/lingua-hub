import {
  mkdir,
  readdir,
  readFile,
  writeFile,
  rename,
  unlink,
} from 'node:fs/promises'
import { resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import process from 'node:process'
import console from 'node:console'

const root = resolve('src/content')
const languages = ['en', 'zh']
const datasets = []
const sources = new Map()
const indexes = new Map()
const catalogTypes = new Set([
  'topics',
  'vocabulary',
  'phrases',
  'grammar',
  'conversations',
  'listening',
])
async function catalogFiles(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name
    if (entry.isDirectory())
      files.push(
        ...(await catalogFiles(resolve(directory, entry.name), relative)),
      )
    else if (entry.isFile() && entry.name.endsWith('.json'))
      files.push(relative)
  }
  return files.sort()
}
for (const language of languages) {
  const topics = JSON.parse(
    await readFile(resolve(root, language, 'topics.json'), 'utf8'),
  )
  const topicLevels = new Map(topics.map((topic) => [topic.id, topic.level]))
  const topicIndex = Object.fromEntries(topics.map((topic) => [topic.id, []]))
  indexes.set(language, topicIndex)
  const idsByType = new Map()
  const files = await catalogFiles(resolve(root, language))
  for (const name of files) {
    const items = JSON.parse(
      await readFile(resolve(root, language, name), 'utf8'),
    )
    if (!Array.isArray(items))
      throw new Error(`${language}/${name}: expected an array`)
    const type = name.includes('/') ? name.split('/')[0] : name.slice(0, -5)
    if (!catalogTypes.has(type))
      throw new Error(`${language}/${name}: unknown catalog type`)
    const ids = idsByType.get(type) ?? new Set()
    idsByType.set(type, ids)
    for (const item of items) {
      if (
        !item ||
        typeof item.id !== 'string' ||
        !item.id.startsWith(`${language}-`) ||
        ids.has(item.id) ||
        item.language !== language
      )
        throw new Error(`${language}/${name}: invalid or duplicate ID`)
      ids.add(item.id)
      for (const source of [
        item.metadata?.source,
        item.dictionaryReference?.source,
      ].filter((value) => value !== undefined)) {
        if (
          !source ||
          typeof source !== 'object' ||
          Array.isArray(source) ||
          !['name', 'url', 'version', 'license', 'attribution'].every(
            (key) => typeof source[key] === 'string' && source[key].trim(),
          )
        )
          throw new Error(`${language}/${name}: invalid source metadata`)
        const normalizedSource = Object.fromEntries(
          ['name', 'url', 'version', 'license', 'attribution'].map((key) => [
            key,
            source[key],
          ]),
        )
        sources.set(JSON.stringify(normalizedSource), normalizedSource)
      }
      const referencedTopics =
        item.topicIds ?? (item.topicId === undefined ? [] : [item.topicId])
      if (
        !Array.isArray(referencedTopics) ||
        referencedTopics.some(
          (id) => typeof id !== 'string' || !topicLevels.has(id),
        )
      )
        throw new Error(`${language}/${name}: invalid topic reference`)
      if (type !== 'topics') {
        const contentType =
          type === 'phrases'
            ? item.type
            : {
                vocabulary: 'VOCABULARY',
                grammar: 'GRAMMAR',
                conversations: 'CONVERSATION',
                listening: 'LISTENING',
              }[type]
        if (
          ![
            'VOCABULARY',
            'CHUNK',
            'SENTENCE_PATTERN',
            'GRAMMAR',
            'CONVERSATION',
            'LISTENING',
          ].includes(contentType)
        )
          throw new Error(`${language}/${name}: invalid content type`)
        for (const topicId of new Set(referencedTopics))
          topicIndex[topicId].push([contentType, item.id])
      }
    }
    datasets.push({
      language,
      type,
      path: `src/content/${language}/${name}`,
      count: items.length,
      topicIds: [
        ...new Set(
          items.flatMap((item) =>
            name === 'topics.json'
              ? []
              : Array.isArray(item.topicIds)
                ? item.topicIds
                : typeof item.topicId === 'string'
                  ? [item.topicId]
                  : [],
          ),
        ),
      ].sort(),
      global:
        name !== 'topics.json' &&
        items.some(
          (item) =>
            !(typeof item.topicId === 'string') &&
            (!Array.isArray(item.topicIds) || item.topicIds.length === 0),
        ),
      topicLevels: [
        ...new Set(
          items
            .map((item) =>
              name === 'topics.json'
                ? item.level
                : topicLevels.get(item.topicId),
            )
            .filter((level) => typeof level === 'string'),
        ),
      ].sort(),
    })
  }
}
const manifest =
  JSON.stringify(
    {
      version: 1,
      datasets,
      sources: [...sources.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([, value]) => value),
      sourceNote:
        'Legacy sample content: provenance and license not documented.',
    },
    null,
    2,
  ) + '\n'
const path = resolve(root, 'manifest.json')
const indexFiles = [...indexes].map(([language, topics]) => ({
  path: resolve(root, 'index', `${language}.json`),
  content: JSON.stringify({ version: 1, language, topics }) + '\n',
}))
if (process.argv.includes('--write')) {
  await mkdir(resolve(root, 'index'), { recursive: true })
  const targets = [...indexFiles, { path, content: manifest }]
  const previous = new Map()
  const staged = new Map()
  const replaced = []
  try {
    for (const target of targets) {
      try {
        previous.set(target.path, await readFile(target.path))
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
        previous.set(target.path, null)
      }
      const temporary = `${target.path}.${randomUUID()}.tmp`
      await writeFile(temporary, target.content, { flag: 'wx' })
      staged.set(target.path, temporary)
    }
    for (const target of targets) {
      await rename(staged.get(target.path), target.path)
      staged.delete(target.path)
      replaced.push(target.path)
    }
  } catch (error) {
    for (const target of replaced.reverse()) {
      const old = previous.get(target)
      if (old === null) await unlink(target)
      else await writeFile(target, old)
    }
    throw error
  } finally {
    await Promise.all(
      [...staged.values()].map((temporary) => unlink(temporary)),
    )
  }
  console.log('Content manifest and indexes updated')
} else {
  let stale = (await readFile(path, 'utf8')) !== manifest
  for (const index of indexFiles) {
    try {
      if ((await readFile(index.path, 'utf8')) !== index.content) stale = true
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      stale = true
    }
  }
  if (stale) {
    console.error(
      'Content manifest or index is stale; run npm run content:manifest',
    )
    process.exitCode = 1
  } else console.log('Content manifest and indexes are current')
}
