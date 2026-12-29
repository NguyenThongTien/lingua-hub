import test from 'node:test'
import assert from 'node:assert/strict'
import { gzipSync, deflateRawSync, crc32 } from 'node:zlib'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import {
  decompress,
  importVocabulary,
  type Format,
} from '../scripts/content/importer.ts'

const source = {
  name: 'Source',
  url: 'https://example.org/data',
  version: '1',
  license: 'CC0',
  attribution: 'Example',
}
const options = {
  language: 'en' as const,
  topics: ['en-greetings'],
  validTopics: ['en-greetings'],
  sourceId: 'sample',
  source,
  format: 'json' as Format,
}

test('normalization, stable IDs, sense separation, duplicates and missing fields', () => {
  const input = JSON.stringify([
    { word: ' cafe\u0301 ', meaning_vi: 'quán' },
    { word: 'café', meaning_vi: 'quán' },
    { word: 'café', meaning_vi: 'cà phê' },
    { word: '' },
  ])
  const first = importVocabulary(input, options)
  assert.equal(first.report.accepted, 2)
  assert.equal(first.report.duplicates, 1)
  assert.equal(first.report.rejected.length, 1)
  assert.equal(first.records[0].word, 'café')
  assert.notEqual(first.records[0].id, first.records[1].id)
  assert.deepEqual(importVocabulary(input, options).records, first.records)
  assert.equal(first.records[0].metadata?.reviewStatus, 'pending')
  assert.equal(first.report.missingPronunciation, 2)
})

test('JSONL, CSV, TSV, TXT and CEDICT parse without inventing translations', () => {
  for (const [format, input] of [
    ['jsonl', '{"word":"hello"}\n{bad}'],
    ['csv', 'word,meaning_en\n"hello, friend","one, two"'],
    ['tsv', 'word\tmeaning_vi\nhello\txin chào'],
    ['txt', 'hello\nworld'],
  ] as const) {
    const result = importVocabulary(input, { ...options, format })
    assert.ok(result.records.length > 0)
    if (format === 'jsonl') assert.equal(result.report.rejected.length, 1)
  }
  const result = importVocabulary(
    '傳 传 [chuan2] /to pass on/to spread/\ninvalid',
    {
      ...options,
      language: 'zh',
      topics: [],
      validTopics: [],
      format: 'cedict',
    },
  )
  assert.deepEqual(result.records[0].pinyin, ['chuan2'])
  assert.deepEqual(result.records[0].meanings?.en, ['to pass on', 'to spread'])
  assert.equal(result.records[0].meanings?.vi, undefined)
  assert.equal(result.report.rejected.length, 1)
})

function zip(name: string, input: Buffer): Buffer {
  const label = Buffer.from(name),
    data = deflateRawSync(input),
    crc = crc32(input)
  const local = Buffer.alloc(30)
  local.writeUInt32LE(0x04034b50)
  local.writeUInt16LE(20, 4)
  local.writeUInt16LE(8, 8)
  local.writeUInt32LE(crc, 14)
  local.writeUInt32LE(data.length, 18)
  local.writeUInt32LE(input.length, 22)
  local.writeUInt16LE(label.length, 26)
  const central = Buffer.alloc(46)
  central.writeUInt32LE(0x02014b50)
  central.writeUInt16LE(20, 4)
  central.writeUInt16LE(20, 6)
  central.writeUInt16LE(8, 10)
  central.writeUInt32LE(crc, 16)
  central.writeUInt32LE(data.length, 20)
  central.writeUInt32LE(input.length, 24)
  central.writeUInt16LE(label.length, 28)
  const offset = local.length + label.length + data.length,
    end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(1, 8)
  end.writeUInt16LE(1, 10)
  end.writeUInt32LE(central.length + label.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([local, label, data, central, label, end])
}
test('GZIP and single-file ZIP decode and reject unsafe ZIP names or corruption', () => {
  const raw = Buffer.from('word\nhello\n')
  assert.deepEqual(
    Buffer.from(decompress(gzipSync(raw), 'words.csv.gz').bytes),
    raw,
  )
  assert.deepEqual(
    Buffer.from(decompress(zip('words.csv', raw), 'words.zip').bytes),
    raw,
  )
  assert.throws(() => decompress(zip('../words.csv', raw), 'words.zip'))
  const bad = zip('words.csv', raw)
  bad[14] ^= 1
  bad[bad.length - 22 - 'words.csv'.length - 46 + 16] ^= 1
  assert.throws(() => decompress(bad, 'words.zip'))
})

test('CLI dry-run, repeated import and edited file protection', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'lingua-import-'))
  try {
    const input = join(dir, 'words.json')
    await writeFile(
      input,
      JSON.stringify([{ word: 'hello', meaning_vi: 'chào' }]),
    )
    const out = join(dir, 'output')
    const args = [
      resolve('scripts/content/cli.ts'),
      '--input',
      input,
      '--format',
      'json',
      '--language',
      'en',
      '--source-id',
      'sample',
      '--source-name',
      'Sample',
      '--source-url',
      'https://example.org/data',
      '--version',
      '1',
      '--license',
      'CC0',
      '--attribution',
      'Example',
    ]
    const run = (...extra: string[]) =>
      JSON.parse(
        execFileSync(process.execPath, [...args, ...extra], {
          cwd: process.cwd(),
          encoding: 'utf8',
        }),
      )
    assert.equal(run('--dry-run').mode, 'dry-run')
    assert.equal(run('--apply', '--out', out).files[0].existing, false)
    assert.equal(run('--apply', '--out', out).files[0].existing, true)
    const path = join(out, 'sample-0001.json'),
      edited = (await readFile(path, 'utf8')).replace('pending', 'reviewed')
    await writeFile(path, edited)
    assert.throws(() => run('--apply', '--out', out))
    assert.equal(await readFile(path, 'utf8'), edited)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
