import test from 'node:test'
import assert from 'node:assert/strict'
import { getVocabulary } from '../src/features/vocabulary/catalog.ts'
import { getTopics } from '../src/features/topics/catalog.ts'
import { recordContentStudy } from '../src/core/progress/study.ts'

test('HSK 2025 records retain level, reading, source and pending review', () => {
  const ids = new Set<string>()
  let count = 0
  for (let level = 1; level <= 6; level++) {
    const words = getVocabulary('zh', `zh-hsk30-2025-${level}`).filter((item) =>
      item.id.startsWith('zh-hsk30-2025-'),
    )
    assert.ok(words.length > 0)
    for (const item of words) {
      assert.ok(!ids.has(item.id))
      ids.add(item.id)
      assert.ok(item.phonetic)
      assert.deepEqual(item.metadata?.level, {
        system: 'HSK',
        version: '3.0',
        level,
      })
      assert.equal(item.metadata?.reviewStatus, 'pending')
      assert.ok(item.metadata?.source?.attribution.includes('CVDICT'))
      count++
    }
  }
  assert.equal(count, 5402)
  const old = recordContentStudy(
    undefined,
    'zh',
    'VOCABULARY',
    'zh-greetings-v01',
    '2026-01-01T00:00:00.000Z',
  )
  const updated = recordContentStudy(
    old,
    'zh',
    'VOCABULARY',
    'zh-greetings-v01',
    '2026-01-02T00:00:00.000Z',
  )
  assert.equal(updated.contentId, 'zh-greetings-v01')
  assert.equal(updated.studyCount, 2)
  assert.ok(
    getVocabulary('zh', 'zh-greetings').some(
      (item) => item.id === old.contentId,
    ),
  )
})

test('HSK advanced is kept as the combined 7–9 band, including missing reading', () => {
  const words = getVocabulary('zh', 'zh-hsk30-2025-7-9')
  assert.equal(words.length, 5600)
  assert.ok(
    words.every(
      (item) =>
        item.metadata?.level?.system === 'HSK' &&
        item.metadata.level.version === '3.0' &&
        item.metadata.level.level === '7-9',
    ),
  )
  assert.ok(words.some((item) => item.word === '精彩纷呈' && !item.phonetic))
})

test('HSK records with new Vietnamese translations remain pending review', () => {
  const translated = new Map(
    getTopics('zh')
      .flatMap((topic) => getVocabulary('zh', topic.id))
      .filter((item) => item.metadata?.generatedFields?.vi)
      .map((item) => [item.id, item]),
  )
  assert.equal(translated.size, 467)
  assert.ok(
    [...translated.values()].every(
      (item) =>
        item.meaning.vi &&
        item.metadata?.generatedFields?.vi?.reviewStatus === 'pending',
    ),
  )
})

test('Hanoi Vietnamese corrections keep Chinese food and travel meanings natural', () => {
  const potatoes = getVocabulary('zh', 'zh-hsk30-2025-5').find(
    (item) => item.word === '土豆',
  )
  const peanuts = getVocabulary('zh', 'zh-hsk30-2025-6').find(
    (item) => item.word === '花生',
  )
  const platform = getVocabulary('zh', 'zh-hsk30-2025-5').find(
    (item) => item.word === '站台',
  )
  assert.ok(potatoes?.meaning.vi?.includes('khoai tây'))
  assert.ok(peanuts?.meaning.vi?.includes('lạc'))
  assert.ok(platform?.meaning.vi?.includes('tàu hỏa'))
  assert.ok(!peanuts?.meaning.vi?.includes('đậu phộng'))
  assert.ok(!platform?.meaning.vi?.includes('xe lửa'))
})

test('2021 standard has separate topic IDs and keeps all six source bands', () => {
  const expected = [500, 772, 973, 1000, 1071, 1140]
  for (let level = 1; level <= 6; level++) {
    const words = getVocabulary('zh', `zh-hsk2021-${level}`).filter((item) =>
      item.id.startsWith('zh-hsk2021-'),
    )
    assert.equal(words.length, expected[level - 1])
    assert.ok(
      words.every(
        (item) =>
          item.id.startsWith('zh-hsk2021-') &&
          item.metadata?.reviewStatus === 'pending',
      ),
    )
  }
})

test('both HSK views include same-level supplements while keeping source and identity', () => {
  for (let level = 1; level <= 6; level++) {
    const oldView = getVocabulary('zh', `zh-hsk2021-${level}`)
    const examView = getVocabulary('zh', `zh-hsk30-2025-${level}`)
    assert.ok(oldView.some((item) => item.id.startsWith('zh-hsk30-2025-')))
    assert.ok(examView.some((item) => item.id.startsWith('zh-hsk2021-')))
    assert.ok(
      oldView.every(
        (item) =>
          item.metadata?.level?.system === 'HSK' &&
          item.metadata.level.level === level,
      ),
    )
  }
})
