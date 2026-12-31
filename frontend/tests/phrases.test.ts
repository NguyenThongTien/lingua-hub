import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recordContentStudy } from '../src/core/progress/study.ts'
import { getPhrases, parsePhrases } from '../src/features/phrases/catalog.ts'
import { getTopics } from '../src/features/topics/catalog.ts'
import { getVocabulary } from '../src/features/vocabulary/catalog.ts'

test('every legacy topic provides localized chunks and sentence patterns linked to its vocabulary', () => {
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
      const phrases = getPhrases(language, topic.id)
      const words = getVocabulary(language, topic.id)
      assert.ok(phrases.some((item) => item.type === 'CHUNK'))
      assert.ok(
        phrases.some(
          (item) => item.type === 'SENTENCE_PATTERN' && item.example,
        ),
      )
      for (const item of phrases) {
        assert.equal(item.language, language)
        assert.equal(item.topicId, topic.id)
        assert.ok(!ids.has(item.id))
        ids.add(item.id)
        for (const id of item.vocabularyIds)
          assert.ok(words.some((word) => word.id === id))
        for (const locale of ['vi', 'en', 'zh'] as const)
          assert.ok(item.meaning[locale])
      }
    }
    assert.deepEqual(getPhrases(language, 'missing'), [])
  }
})

test('catalog rejects duplicate IDs, invalid links and patterns without an example', () => {
  const vocabulary = getVocabulary('en', 'en-greetings')
  const phrases = getPhrases('en', 'en-greetings')
  const chunk = phrases.find((item) => item.type === 'CHUNK')!
  const pattern = phrases.find((item) => item.type === 'SENTENCE_PATTERN')!
  assert.throws(() => parsePhrases([chunk, chunk], 'en', vocabulary))
  assert.throws(() => parsePhrases([chunk], 'zh', vocabulary))
  assert.throws(() =>
    parsePhrases([{ ...chunk, vocabularyIds: ['missing'] }], 'en', vocabulary),
  )
  assert.throws(() =>
    parsePhrases([{ ...chunk, topicId: 'en-family' }], 'en', vocabulary),
  )
  assert.throws(() =>
    parsePhrases([{ ...pattern, example: '' }], 'en', vocabulary),
  )
  assert.throws(() =>
    parsePhrases(
      [{ ...chunk, meaning: { ...chunk.meaning, zh: '' } }],
      'en',
      vocabulary,
    ),
  )
})

test('progress is scoped by type and language and preserves existing records', () => {
  const now = '2026-01-01T00:00:00.000Z'
  const chunk = recordContentStudy(undefined, 'en', 'CHUNK', 'same', now)
  const pattern = recordContentStudy(
    undefined,
    'en',
    'SENTENCE_PATTERN',
    'same',
    now,
  )
  const chinese = recordContentStudy(undefined, 'zh', 'CHUNK', 'same', now)
  assert.notEqual(chunk.id, pattern.id)
  assert.notEqual(chunk.id, chinese.id)
  const existing = {
    ...chunk,
    id: 'old',
    status: 'MASTERED' as const,
    correctCount: 4,
    nextReviewAt: now,
  }
  const updated = recordContentStudy(existing, 'en', 'CHUNK', 'same', now)
  assert.equal(updated.id, 'old')
  assert.equal(updated.status, 'MASTERED')
  assert.equal(updated.studyCount, 2)
  assert.equal(updated.correctCount, 4)
  assert.equal(updated.nextReviewAt, now)
  assert.throws(() =>
    recordContentStudy(existing, 'en', 'SENTENCE_PATTERN', 'same', now),
  )
  assert.throws(() => recordContentStudy(existing, 'zh', 'CHUNK', 'same', now))
})
