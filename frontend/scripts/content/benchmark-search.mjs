import { readFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { performance } from 'node:perf_hooks'
import console from 'node:console'
import process from 'node:process'
import { searchItems } from '../../src/features/search/model.ts'

const fixtures = {
  en: [
    ['hello', 'vi'],
    ['family', 'vi'],
    ['thank you', 'en'],
    ['hospital', 'en'],
  ],
  zh: [
    ['你好', 'vi'],
    ['thực hiện', 'vi'],
    ['学校', 'zh'],
    ['机场', 'vi'],
  ],
}
const repeats = 25
const results = []

function percentile(samples, value) {
  return samples[
    Math.min(samples.length - 1, Math.ceil(samples.length * value) - 1)
  ]
}

for (const language of ['en', 'zh']) {
  const path = resolve(`public/search-index/${language}.json`)
  const bytes = await readFile(path)
  const started = performance.now()
  const index = JSON.parse(bytes.toString('utf8'))
  const parseMs = performance.now() - started
  const samples = []
  for (const [query, interfaceLanguage] of fixtures[language]) {
    const queryTimes = []
    let visibleCount = 0
    let matchingCount = 0
    for (let iteration = 0; iteration < repeats; iteration++) {
      const queryStart = performance.now()
      const result = searchItems(index.entries, {
        query,
        interfaceLanguage,
      })
      queryTimes.push(performance.now() - queryStart)
      visibleCount = result.results.length
      matchingCount = result.total
    }
    queryTimes.sort((a, b) => a - b)
    samples.push({
      query,
      visibleCount,
      matchingCount,
      medianMs: Number(percentile(queryTimes, 0.5).toFixed(2)),
      p95Ms: Number(percentile(queryTimes, 0.95).toFixed(2)),
    })
  }
  const metadata = await stat(path)
  results.push({
    language,
    records: index.entries.length,
    fileBytes: metadata.size,
    gzipBytes: gzipSync(bytes).byteLength,
    parseMs: Number(parseMs.toFixed(2)),
    queries: samples,
  })
}

console.log(
  JSON.stringify(
    {
      environment: {
        node: process.version,
        platform: process.platform,
        arch: process.arch,
        repeats,
        note: 'local file cache; not a browser network or mobile-device benchmark',
      },
      results,
    },
    null,
    2,
  ),
)
