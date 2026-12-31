import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  getConversations,
  parseConversations,
} from '../src/features/conversation/catalog.ts'
import { parseCustomLines } from '../src/features/conversation/custom.ts'
import { lineIsHidden } from '../src/features/conversation/practice.ts'
import { getTopics } from '../src/features/topics/catalog.ts'
import { recordContentStudy } from '../src/core/progress/study.ts'

test('each legacy topic has a localized conversation for both roles', () => {
  for (const language of ['en', 'zh'] as const) {
    for (const topic of getTopics(language).filter(
      (item) =>
        item.level !== 'UNCLASSIFIED' &&
        !item.id.startsWith('zh-hsk30-2025-') &&
        !item.id.startsWith('zh-hsk2021-') &&
        !item.id.startsWith('en-grammar-') &&
        !item.id.startsWith('en-ngsl-level-'),
    )) {
      const dialogs = getConversations(language, topic.id)
      assert.ok(dialogs.length > 0)
      for (const dialog of dialogs) {
        assert.equal(dialog.language, language)
        assert.equal(dialog.topicId, topic.id)
        assert.ok(dialog.lines.some((line) => line.role === 'A'))
        assert.ok(dialog.lines.some((line) => line.role === 'B'))
        for (const locale of ['vi', 'en', 'zh'] as const) {
          assert.ok(dialog.title[locale])
          assert.ok(dialog.lines.every((line) => line.translation[locale]))
        }
      }
    }
    assert.deepEqual(getConversations(language, 'missing'), [])
  }
})

test('Phase 6 adds multi-turn situation dialogues with explicit level and review state', () => {
  const scenarios = [
    ['en-greetings', 'CEFR'],
    ['en-family', 'CEFR'],
    ['en-food', 'CEFR'],
    ['en-travel', 'CEFR'],
    ['zh-greetings', 'HSK'],
    ['zh-family', 'HSK'],
    ['zh-food', 'HSK'],
    ['zh-travel', 'HSK'],
    ['zh-hsk30-2025-4', 'HSK'],
    ['zh-hsk30-2025-5', 'HSK'],
    ['zh-hsk30-2025-6', 'HSK'],
  ] as const
  const seenLevels = new Set<string>()
  for (const [topicId, system] of scenarios) {
    const language = topicId.startsWith('en-') ? 'en' : 'zh'
    const dialogs = getConversations(language, topicId)
    assert.ok(dialogs.length >= 2, `${topicId} should have multiple scenarios`)
    const added = dialogs.filter((item) => item.id.includes('-phase06-'))
    assert.ok(added.length >= 2)
    for (const dialog of added) {
      assert.ok(dialog.lines.length >= 8)
      assert.ok(dialog.category?.vi)
      assert.ok(dialog.category?.en)
      assert.ok(dialog.category?.zh)
      assert.doesNotMatch(dialog.title.vi, /[\u3400-\u9fff]/)
      assert.equal(dialog.metadata?.origin, 'generated')
      assert.equal(dialog.metadata?.reviewStatus, 'pending')
      assert.equal(dialog.metadata?.level?.system, system)
      assert.ok(
        dialog.metadata?.level &&
          dialog.metadata.level.system !== 'unclassified',
      )
      const level = dialog.metadata.level.level
      seenLevels.add(system === 'HSK' ? `HSK${level}` : String(level))
      if (system === 'CEFR')
        assert.ok(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(String(level)))
      else assert.ok([1, 2, 3, 4, 5, 6].includes(Number(level)))
      assert.ok(dialog.lines.some((line) => line.role === 'A'))
      assert.ok(dialog.lines.some((line) => line.role === 'B'))
      assert.ok(dialog.lines.every((line) => line.translation.vi.trim()))
      assert.ok(
        dialog.lines.every(
          (line) => !/[\u3400-\u9fff]/.test(line.translation.vi),
        ),
      )
      assert.ok(dialog.lines.every((line) => line.translation.en.trim()))
      assert.ok(dialog.lines.every((line) => line.translation.zh.trim()))
    }
  }
  for (const level of ['B2', 'C1', 'C2', 'HSK4', 'HSK5', 'HSK6'])
    assert.ok(seenLevels.has(level), `Missing advanced dialogue level ${level}`)
  const totals = (language: 'en' | 'zh') =>
    getTopics(language).reduce(
      (total, topic) => total + getConversations(language, topic.id).length,
      0,
    )
  assert.equal(totals('en'), 21)
  assert.equal(totals('zh'), 18)
})

test('invalid catalogs, duplicate IDs, invalid topics and missing roles are rejected', () => {
  const dialog = getConversations('en', 'en-greetings')[0]
  const topics = ['en-greetings']
  assert.throws(() => parseConversations({}, 'en', topics))
  assert.throws(() => parseConversations([dialog, dialog], 'en', topics))
  assert.throws(() => parseConversations([dialog], 'zh', topics))
  assert.throws(() =>
    parseConversations([{ ...dialog, topicId: 'en-family' }], 'en', topics),
  )
  assert.throws(() =>
    parseConversations(
      [
        {
          ...dialog,
          lines: dialog.lines.map((line) => ({ ...line, role: 'A' })),
        },
      ],
      'en',
      topics,
    ),
  )
  assert.throws(() =>
    parseConversations(
      [
        {
          ...dialog,
          lines: [
            { ...dialog.lines[0], translation: { vi: 'Xin chào' } },
            dialog.lines[1],
          ],
        },
      ],
      'en',
      topics,
    ),
  )
})

test('custom dialogue input validates both roles and preserves punctuation', () => {
  assert.deepEqual(parseCustomLines(' a: Hello!\n\nB：你好：朋友！ '), [
    { role: 'A', text: 'Hello!' },
    { role: 'B', text: '你好：朋友！' },
  ])
  assert.throws(() => parseCustomLines('A: hello'))
  assert.throws(() => parseCustomLines('A: hello\nA: again'))
  assert.throws(() => parseCustomLines('A: hello\nB:   '))
  assert.throws(() => parseCustomLines('A: hello\nC: hi'))
})

test('role practice hides only the chosen role until revealed', () => {
  assert.equal(lineIsHidden('A', '', 0, []), false)
  assert.equal(lineIsHidden('A', 'A', 0, []), true)
  assert.equal(lineIsHidden('B', 'A', 1, []), false)
  assert.equal(lineIsHidden('A', 'A', 0, [0]), false)
  assert.equal(lineIsHidden('A', 'A', 2, [0]), true)
})

test('conversation progress does not collide across languages or content types', () => {
  const now = '2026-01-01T00:00:00.000Z'
  const first = recordContentStudy(
    undefined,
    'en',
    'CONVERSATION',
    'shared',
    now,
  )
  assert.notEqual(
    first.id,
    recordContentStudy(undefined, 'zh', 'CONVERSATION', 'shared', now).id,
  )
  assert.notEqual(
    first.id,
    recordContentStudy(undefined, 'en', 'GRAMMAR', 'shared', now).id,
  )
  const existing = {
    ...first,
    status: 'MASTERED' as const,
    correctCount: 2,
    nextReviewAt: now,
  }
  const saved = recordContentStudy(
    existing,
    'en',
    'CONVERSATION',
    'shared',
    now,
  )
  assert.equal(saved.studyCount, 2)
  assert.equal(saved.status, 'MASTERED')
  assert.equal(saved.correctCount, 2)
  assert.equal(saved.nextReviewAt, now)
})
