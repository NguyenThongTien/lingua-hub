import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recordContentStudy } from '../src/core/progress/study.ts'
import { getReviewCatalog } from '../src/features/review/catalog.ts'
import {
  contentKey,
  isDue,
  scheduleReview,
} from '../src/features/review/model.ts'

const initial = '2026-01-01T00:00:00.000Z'
test('review schedule advances on recall and resets when forgotten', () => {
  const now = new Date(initial)
  assert.deepEqual(scheduleReview(0, true, now), {
    streak: 1,
    nextReviewAt: '2026-01-02T00:00:00.000Z',
  })
  assert.deepEqual(scheduleReview(1, true, now), {
    streak: 2,
    nextReviewAt: '2026-01-04T00:00:00.000Z',
  })
  assert.deepEqual(scheduleReview(2, true, now), {
    streak: 3,
    nextReviewAt: '2026-01-08T00:00:00.000Z',
  })
  assert.deepEqual(scheduleReview(50, true, now), {
    streak: 51,
    nextReviewAt: '2026-01-31T00:00:00.000Z',
  })
  assert.deepEqual(scheduleReview(4, false, now), {
    streak: 0,
    nextReviewAt: '2026-01-02T00:00:00.000Z',
  })
  assert.throws(() => scheduleReview(0, true, new Date('invalid')))
})

test('previously studied items without a date are due; future items are not', () => {
  const item = recordContentStudy(
    undefined,
    'en',
    'VOCABULARY',
    'word',
    initial,
  )
  const now = Date.parse(initial)
  assert.equal(isDue(undefined, now), false)
  assert.equal(isDue({ ...item, status: 'NOT_STARTED' }, now), false)
  assert.equal(isDue(item, now), true)
  assert.equal(isDue({ ...item, nextReviewAt: 'invalid' }, now), true)
  assert.equal(isDue({ ...item, nextReviewAt: initial }, now), true)
  assert.equal(
    isDue({ ...item, nextReviewAt: '2026-01-02T00:00:00.000Z' }, now),
    false,
  )
})

test('bookmark identity distinguishes language, content type and ambiguous ids', () => {
  assert.notEqual(
    contentKey('en', 'VOCABULARY', 'a'),
    contentKey('zh', 'VOCABULARY', 'a'),
  )
  assert.notEqual(
    contentKey('en', 'VOCABULARY', 'a'),
    contentKey('en', 'CHUNK', 'a'),
  )
  assert.notEqual(
    contentKey('en', 'VOCABULARY', 'a:b'),
    contentKey('en', 'VOCABULARY', 'a'),
  )
})

test('review catalog contains each content type and only custom content of selected language', () => {
  const custom = [
    {
      id: 'custom-en',
      language: 'en' as const,
      topicId: 'en-greetings',
      title: 'Custom',
      lines: [
        { role: 'A' as const, text: 'Hello' },
        { role: 'B' as const, text: 'Hi' },
      ],
    },
    {
      id: 'custom-zh',
      language: 'zh' as const,
      topicId: 'zh-greetings',
      title: '中文',
      lines: [
        { role: 'A' as const, text: '你好' },
        { role: 'B' as const, text: '你好' },
      ],
    },
  ]
  const items = getReviewCatalog('en', 'vi', custom)
  for (const type of [
    'VOCABULARY',
    'CHUNK',
    'SENTENCE_PATTERN',
    'GRAMMAR',
    'CONVERSATION',
    'LISTENING',
  ])
    assert.ok(items.some((item) => item.type === type))
  assert.ok(items.some((item) => item.id === 'custom-en'))
  assert.ok(!items.some((item) => item.id === 'custom-zh'))
  assert.equal(
    new Set(items.map((item) => contentKey(item.language, item.type, item.id)))
      .size,
    items.length,
  )
  assert.ok(
    items.every(
      (item) =>
        item.title &&
        item.language === 'en' &&
        (item.answer ||
          item.id.startsWith('en-ngsl-12-') ||
          item.id.startsWith('en-ngsl-gr-10-')),
    ),
  )
})
