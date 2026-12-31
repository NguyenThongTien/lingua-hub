import assert from 'node:assert/strict'
import test from 'node:test'
import manifest from '../src/content/manifest.json' with { type: 'json' }
import english from '../public/search-index/en.json' with { type: 'json' }
import chinese from '../public/search-index/zh.json' with { type: 'json' }
import englishTopics from '../src/content/index/en.json' with { type: 'json' }
import chineseTopics from '../src/content/index/zh.json' with { type: 'json' }
import { searchItems } from '../src/features/search/model.ts'

const contentType: Record<string, string> = {
  vocabulary: 'VOCABULARY',
  chunks: 'CHUNK',
  sentencePatterns: 'SENTENCE_PATTERN',
  grammar: 'GRAMMAR',
  conversations: 'CONVERSATION',
  listening: 'LISTENING',
}

test('Phase 8 search indexes cover every supported catalog record', () => {
  for (const [index, topicIndex] of [
    [english, englishTopics],
    [chinese, chineseTopics],
  ] as const) {
    assert.equal(index.version, 1)
    let expected = 0
    for (const dataset of manifest.datasets) {
      if (dataset.language !== index.language) continue
      if (dataset.type !== 'topics') expected += dataset.count
    }
    assert.equal(index.entries.length, expected)
    for (const entry of index.entries) {
      assert.ok(
        [
          'vocabulary',
          'chunks',
          'sentencePatterns',
          'grammar',
          'conversations',
          'listening',
        ].includes(entry.type),
      )
      assert.ok(entry.id.startsWith(`${index.language}-`))
      assert.ok(entry.topicId.startsWith(`${index.language}-`))
      assert.ok(entry.search.length > 0)
      assert.ok(entry.title.vi && entry.title.en && entry.title.zh)
      assert.notEqual(entry.title.vi, entry.id)
      assert.ok(entry.level)
      assert.ok(
        topicIndex.topics[entry.topicId]?.some(
          ([type, id]) => type === contentType[entry.type] && id === entry.id,
        ),
        `Search result has no topic index target: ${entry.id}`,
      )
    }
  }
})

test('Phase 8 index searches across native text and translations', () => {
  const englishTea = english.entries.find(
    (entry) => entry.type === 'vocabulary' && entry.search.includes('tea'),
  )
  const chineseExecution = chinese.entries.find(
    (entry) => entry.title.zh === '执行',
  )
  assert.ok(englishTea)
  assert.ok(chineseExecution)
  assert.ok(englishTea.search.includes('tea'))
  assert.ok(chineseExecution.search.includes('thực hiện'))
  assert.ok(chineseExecution.search.includes('to implement'))
  assert.equal(
    chineseExecution.summary.vi,
    'thực hiện; tiến hành; thi hành; chạy',
  )
})

test('search index includes Vietnamese dictionary glosses and example text', () => {
  const item = english.entries.find(
    (entry) => entry.id === 'en-ngsl-12-000860ef97572d491371ba55',
  )
  assert.ok(item)
  assert.match(item.summary.vi, /Sự tham gia/)
  assert.ok(item.search.toLocaleLowerCase().includes('sự tham gia'))
})

test('search model combines tokens and filters by level and content type', () => {
  const result = searchItems(chinese.entries, {
    query: '  THỰC   hiện  ',
    interfaceLanguage: 'vi',
    type: 'vocabulary',
    level: 'HSK5',
  })
  assert.ok(result.results.some((entry) => entry.title.zh === '执行'))
  assert.equal(result.total, result.results.length)
  assert.equal(result.hasMore, false)
  assert.ok(
    result.results.every(
      (entry) => entry.type === 'vocabulary' && entry.level === 'HSK5',
    ),
  )

  const broad = searchItems(chinese.entries, {
    query: 'a',
    interfaceLanguage: 'vi',
    limit: 2,
  })
  assert.equal(broad.results.length, 2)
  assert.ok(broad.total > 2)
  assert.equal(broad.hasMore, true)

  const expanded = searchItems(chinese.entries, {
    query: 'a',
    interfaceLanguage: 'vi',
    limit: 4,
  })
  assert.equal(expanded.results.length, 4)
  assert.equal(expanded.total, broad.total)
  assert.deepEqual(
    expanded.results.slice(0, 2).map((entry) => entry.id),
    broad.results.map((entry) => entry.id),
  )
  assert.equal(expanded.hasMore, expanded.total > 4)
})
