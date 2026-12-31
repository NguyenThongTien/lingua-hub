import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getTopics } from '../src/features/topics/catalog.ts'
import {
  getVocabulary,
  parseVocabulary,
} from '../src/features/vocabulary/catalog.ts'
import { recordStudy } from '../src/features/vocabulary/progress.ts'

test('every legacy topic has vocabulary for its own language and complete translations', () => {
  for (const language of ['en', 'zh'] as const) {
    const ids = new Set<string>()
    for (const topic of getTopics(language).filter(
      (item) =>
        item.level !== 'UNCLASSIFIED' &&
        !item.id.startsWith('zh-hsk30-2025-') &&
        !item.id.startsWith('zh-hsk2021-') &&
        !item.id.startsWith('en-grammar-') &&
        !item.id.startsWith('en-ngsl-level-'),
    )) {
      const words = getVocabulary(language, topic.id)
      assert.ok(words.length > 0)
      for (const word of words) {
        assert.equal(word.language, language)
        assert.equal(word.topicId, topic.id)
        assert.ok(!ids.has(word.id))
        ids.add(word.id)
        for (const locale of ['vi', 'en', 'zh'] as const)
          assert.ok(word.meaning[locale])
      }
    }
    assert.deepEqual(getVocabulary(language, 'unknown'), [])
  }
})

test('invalid vocabulary catalogs are rejected', () => {
  const item = getVocabulary('en', 'en-greetings')[0]
  assert.throws(() => parseVocabulary([item, item], 'en', ['en-greetings']))
  assert.throws(() => parseVocabulary([item], 'zh', ['zh-greetings']))
  assert.throws(() =>
    parseVocabulary([{ ...item, topicId: 'en-missing' }], 'en', [
      'en-greetings',
    ]),
  )
  assert.throws(() =>
    parseVocabulary([{ ...item, meaning: { ...item.meaning, vi: '' } }], 'en', [
      'en-greetings',
    ]),
  )
})

test('study records preserve counters and do not downgrade mastered items', () => {
  const now = '2026-01-01T00:00:00.000Z'
  const first = recordStudy(undefined, 'en', 'en-greetings-v01', now)
  assert.equal(first.status, 'COMPLETED')
  assert.equal(first.studyCount, 1)
  const existing = {
    ...first,
    id: 'old-id',
    status: 'MASTERED' as const,
    correctCount: 3,
    incorrectCount: 2,
    nextReviewAt: now,
  }
  const next = recordStudy(existing, 'en', first.contentId, now)
  assert.equal(next.id, 'old-id')
  assert.equal(next.status, 'MASTERED')
  assert.equal(next.studyCount, 2)
  assert.equal(next.correctCount, 3)
  assert.equal(next.incorrectCount, 2)
  assert.equal(next.nextReviewAt, now)
  assert.throws(() => recordStudy(existing, 'zh', first.contentId, now))
  assert.throws(() => recordStudy(existing, 'en', 'another-id', now))
  assert.notEqual(
    recordStudy(undefined, 'zh', first.contentId, now).id,
    first.id,
  )
})
