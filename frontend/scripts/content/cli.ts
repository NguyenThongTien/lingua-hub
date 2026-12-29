import { createHash } from 'node:crypto'
import { readFile, mkdir, writeFile, unlink } from 'node:fs/promises'
import { resolve, relative, join, basename } from 'node:path'
import { execFileSync } from 'node:child_process'
import process from 'node:process'
import { decompress, importVocabulary, type Format } from './importer.ts'
import type { LearningLanguage } from '../../src/core/database/database.ts'

const help = `Usage: npm run data:import -- --input FILE_OR_HTTPS_URL --format json|jsonl|csv|tsv|txt|cedict --language en|zh --source-id ID --source-name NAME --source-url URL --version VERSION --license LICENSE --attribution TEXT [--topic ID] [--limit N] [--apply --out DIRECTORY]\nDefaults to dry-run. Only use sources whose license and attribution have been independently verified.`
async function main() {
  const args = process.argv.slice(2),
    values = new Map<string, string>(),
    flags = new Set<string>()
  const allowed = new Set([
    'input',
    'format',
    'language',
    'source-id',
    'source-name',
    'source-url',
    'version',
    'license',
    'attribution',
    'topic',
    'limit',
    'out',
  ])
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--help') {
      console.log(help)
      return
    }
    if (args[i] === '--apply' || args[i] === '--dry-run') {
      const flag = args[i].slice(2)
      if (flags.has(flag)) throw new Error(`Duplicate --${flag}`)
      flags.add(flag)
      continue
    }
    const key = args[i].startsWith('--') ? args[i].slice(2) : ''
    if (
      !allowed.has(key) ||
      values.has(key) ||
      !args[i + 1] ||
      args[i + 1].startsWith('--')
    )
      throw new Error(`Invalid option: ${args[i]}`)
    values.set(key, args[++i])
  }
  if (flags.has('apply') && flags.has('dry-run'))
    throw new Error('Choose either --apply or --dry-run')
  const required = (name: string) => {
    const value = values.get(name)?.trim()
    if (!value) throw new Error(`Missing --${name}`)
    return value
  }
  const input = required('input'),
    language = required('language'),
    format = required('format')
  if (
    !['en', 'zh'].includes(language) ||
    !['json', 'jsonl', 'csv', 'tsv', 'txt', 'cedict'].includes(format)
  )
    throw new Error('Unsupported language or format')
  if (format === 'cedict' && language !== 'zh')
    throw new Error('CEDICT requires zh')
  const sourceId = required('source-id'),
    sourceUrl = required('source-url')
  const parsedSourceUrl = new URL(sourceUrl)
  if (!['https:', 'http:'].includes(parsedSourceUrl.protocol))
    throw new Error('Source URL must be HTTP(S)')
  const source = {
    name: required('source-name'),
    url: sourceUrl,
    version: required('version'),
    license: required('license'),
    attribution: required('attribution'),
  }
  let bytes: Uint8Array, filename: string
  if (/^https:\/\//i.test(input)) {
    const response = await fetch(input, {
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
    })
    if (!response.ok)
      throw new Error(`Download failed: HTTP ${response.status}`)
    const length = Number(response.headers.get('content-length') ?? 0)
    if (length > 64 * 1024 * 1024) throw new Error('Download exceeds limit')
    const reader = response.body?.getReader()
    if (!reader) throw new Error('No download body')
    const parts: Uint8Array[] = []
    let size = 0
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.length
      if (size > 64 * 1024 * 1024) {
        await reader.cancel()
        throw new Error('Download exceeds limit')
      }
      parts.push(value)
    }
    bytes = Buffer.concat(parts)
    filename = basename(new URL(input).pathname)
  } else {
    if (/^[a-z]+:\/\//i.test(input))
      throw new Error('Only HTTPS URLs are supported')
    bytes = await readFile(resolve(input))
    filename = basename(input)
  }
  const rawHash = createHash('sha256').update(bytes).digest('hex')
  const unpacked = decompress(bytes, filename)
  const text = new TextDecoder('utf-8', { fatal: true }).decode(unpacked.bytes)
  const topics = JSON.parse(
    await readFile(resolve(`src/content/${language}/topics.json`), 'utf8'),
  ) as { id: string }[]
  const topic = values.get('topic'),
    limitText = values.get('limit'),
    limit = limitText === undefined ? undefined : Number(limitText)
  if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 1))
    throw new Error('Invalid limit')
  const result = importVocabulary(text, {
    language: language as LearningLanguage,
    topics: topic ? [topic] : [],
    validTopics: topics.map((item) => item.id),
    sourceId,
    source,
    format: format as Format,
  })
  const selected = result.records
    .slice(0, limit)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const output = flags.has('apply') ? resolve(required('out')) : undefined
  const summary = {
    mode: output ? 'apply' : 'dry-run',
    source,
    sourceId,
    rawSha256: rawHash,
    ...result.report,
    selected: selected.length,
    omittedByLimit: result.records.length - selected.length,
    chunkSize: 500,
  }
  if (!output) {
    console.log(JSON.stringify(summary, null, 2))
    return
  }
  if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(sourceId))
    throw new Error('Invalid source ID')
  const applicationOutput = resolve(`src/content/${language}/vocabulary`)
  const contentRoot = resolve('src/content')
  const contentRelative = relative(contentRoot, output)
  const insideContent =
    contentRelative === '' ||
    (!contentRelative.startsWith('..') && !contentRelative.startsWith('/'))
  if (insideContent && output !== applicationOutput)
    throw new Error(
      'Application output must match language vocabulary directory',
    )
  const applicationRelative = relative(applicationOutput, output)
  const inApplication =
    applicationRelative === '' ||
    (!applicationRelative.startsWith('..') &&
      !applicationRelative.startsWith('/'))
  if (inApplication && output !== applicationOutput)
    throw new Error('Application output must be vocabulary directory itself')
  await mkdir(output, { recursive: true })
  const files: { path: string; content: string; exists: boolean }[] = []
  for (let i = 0; i < selected.length; i += 500) {
    const path = join(
        output,
        `${sourceId}-${String(i / 500 + 1).padStart(4, '0')}.json`,
      ),
      content = JSON.stringify(selected.slice(i, i + 500), null, 2) + '\n'
    let old: string | undefined
    try {
      old = await readFile(path, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    if (old !== undefined && old !== content)
      throw new Error(`Refusing to overwrite changed file: ${path}`)
    files.push({ path, content, exists: old !== undefined })
  }
  const created: string[] = []
  try {
    for (const file of files)
      if (!file.exists) {
        await writeFile(file.path, file.content, { flag: 'wx' })
        created.push(file.path)
      }
    if (inApplication)
      execFileSync(
        process.execPath,
        ['scripts/content-manifest.mjs', '--write'],
        { stdio: 'pipe' },
      )
  } catch (error) {
    await Promise.all(created.map((path) => unlink(path)))
    throw error
  }
  console.log(
    JSON.stringify(
      {
        ...summary,
        files: files.map((f) => ({ path: f.path, existing: f.exists })),
      },
      null,
      2,
    ),
  )
}
main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
