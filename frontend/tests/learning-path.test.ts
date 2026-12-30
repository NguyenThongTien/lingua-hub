import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recordContentStudy } from '../src/core/progress/study.ts'
import {
  activityStreak,
  getLearningPath,
  localDayIndex,
} from '../src/features/learning-path/model.ts'
import { getVocabulary } from '../src/features/vocabulary/catalog.ts'

test('path is ordered by level and progress counts only completed items for the learning language', () => {
  const words = getVocabulary('en', 'en-greetings')
  const first = recordContentStudy(
    undefined,
    'en',
    'VOCABULARY',
    words[0].id,
    '2026-01-01T00:00:00.000Z',
  )
  const learning = {
    ...recordContentStudy(
      undefined,
      'en',
      'VOCABULARY',
      words[1].id,
      '2026-01-01T00:00:00.000Z',
    ),
    status: 'LEARNING' as const,
  }
  const foreign = { ...first, language: 'zh' as const }
  const items = getLearningPath('en', [first, learning, foreign])
  const levelOrder = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'UNCLASSIFIED']
  assert.ok(
    items.every(
      (item, i) =>
        i === 0 ||
        levelOrder.indexOf(items[i - 1].topic.level) <=
          levelOrder.indexOf(item.topic.level),
    ),
  )
  const topic = items.find((item) => item.topic.id === 'en-greetings')!
  assert.equal(topic.total, 8)
  assert.equal(topic.completed, 1)
  assert.equal(topic.percent, 13)
  assert.equal(
    getLearningPath('zh', [first]).every((item) => item.completed === 0),
    true,
  )
})

test('streak counts unique local calendar days, ignores invalid and future timestamps', () => {
  const now = new Date(2026, 5, 10, 12)
  const at = (day: number, hour = 8) =>
    new Date(2026, 5, day, hour).toISOString()
  assert.deepEqual(
    activityStreak(
      [at(10), at(10, 9), at(9), at(8), at(5), at(11), 'invalid'],
      now,
    ),
    { current: 3, activeDays: 4, today: true },
  )
  assert.deepEqual(activityStreak([at(9), at(8)], now), {
    current: 2,
    activeDays: 2,
    today: false,
  })
  assert.deepEqual(activityStreak([at(8)], now), {
    current: 0,
    activeDays: 1,
    today: false,
  })
  assert.deepEqual(activityStreak([at(10, 13)], now), {
    current: 0,
    activeDays: 0,
    today: false,
  })
  assert.throws(() => activityStreak([], new Date('invalid')))
})

test('local day indexes remain consecutive at month and year boundaries', () => {
  assert.equal(
    localDayIndex(new Date(2026, 0, 1, 12)) -
      localDayIndex(new Date(2025, 11, 31, 12)),
    1,
  )
  assert.equal(
    localDayIndex(new Date(2024, 2, 1, 12)) -
      localDayIndex(new Date(2024, 1, 29, 12)),
    1,
  )
})
