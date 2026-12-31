import { visibleTopics } from '../src/features/topics/visibility.ts'
import { topicsWithContentType } from '../src/features/topics/visibility.ts'
import {
  getContentIndex,
  loadContentIndex,
} from '../src/core/content/index.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  getLevels,
  getTopic,
  getTopics,
  parseTopics,
} from '../src/features/topics/catalog.ts'

test('catalogs contain unique, localized topics for each learning language', () => {
  for (const language of ['en', 'zh'] as const) {
    const topics = getTopics(language)
    assert.ok(topics.length > 0)
    assert.equal(new Set(topics.map((topic) => topic.id)).size, topics.length)
    for (const topic of topics) {
      assert.equal(topic.language, language)
      assert.ok(getLevels(language).includes(topic.level))
      for (const locale of ['vi', 'en', 'zh'] as const) {
        assert.ok(topic.title[locale])
        assert.ok(topic.description[locale])
      }
    }
  }
})

test('level filters respect the selected language and empty results', () => {
  assert.ok(getTopics('en', 'A1').every((topic) => topic.level === 'A1'))
  assert.ok(getTopics('zh', 'HSK1').length > 0)
  assert.deepEqual(getTopics('en', 'HSK1'), [])
  assert.ok(getTopics('zh', 'HSK6').every((topic) => topic.level === 'HSK6'))
})

test('feature catalogs only show topics that contain that feature', async () => {
  await loadContentIndex('en')
  const topics = getTopics('en')
  const index = getContentIndex('en')
  const vocabularyTopics = topicsWithContentType(topics, index, 'VOCABULARY')
  const grammarTopics = topicsWithContentType(topics, index, 'GRAMMAR')

  assert.ok(vocabularyTopics.some((topic) => topic.id === 'en-ngsl-level-a1'))
  assert.ok(vocabularyTopics.some((topic) => topic.id === 'en-ngsl-common'))
  assert.ok(!grammarTopics.some((topic) => topic.id.startsWith('en-ngsl-')))
  assert.ok(grammarTopics.some((topic) => topic.id === 'en-grammar-a1'))
})

test('invalid catalogs and duplicate identifiers are rejected', () => {
  const topic = getTopics('en')[0]
  assert.throws(() => parseTopics([topic, topic], 'en'))
  assert.throws(() => parseTopics([topic], 'zh'))
  assert.throws(() => parseTopics([{ ...topic, title: { vi: 'Tên' } }], 'en'))
  assert.throws(() => parseTopics({}, 'en'))
})

test('topic detail uses stable IDs scoped to the learning language', () => {
  const topic = getTopics('en')[0]
  assert.deepEqual(getTopic('en', topic.id), topic)
  assert.equal(getTopic('zh', topic.id), undefined)
  assert.equal(getTopic('en', 'missing'), undefined)
  for (const locale of ['vi', 'en', 'zh'] as const)
    assert.ok(topic.goals[locale].length > 0)
})

test('topic goals must exist for every interface language', () => {
  const topic = getTopics('en')[0]
  assert.throws(() =>
    parseTopics([{ ...topic, goals: { ...topic.goals, zh: [] } }], 'en'),
  )
})

test('HSK lists have one visible entry per band while older IDs remain resolvable', () => {
  const all = getTopics('zh')
  const visible = visibleTopics(all)
  for (let level = 1; level <= 6; level++) {
    assert.equal(
      visible.filter((topic) => topic.id === `zh-hsk30-2025-${level}`).length,
      1,
    )
    assert.ok(!visible.some((topic) => topic.id === `zh-hsk2021-${level}`))
    assert.ok(all.some((topic) => topic.id === `zh-hsk2021-${level}`))
  }
})
