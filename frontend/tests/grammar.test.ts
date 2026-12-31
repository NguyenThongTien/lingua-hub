import { changedWords, guideFor } from '../src/features/grammar/guides.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recordContentStudy } from '../src/core/progress/study.ts'
import { getGrammar, parseGrammar } from '../src/features/grammar/catalog.ts'
import { getPhrases } from '../src/features/phrases/catalog.ts'
import { getTopics } from '../src/features/topics/catalog.ts'

test('every legacy topic has localized grammar examples and links to its own sentence patterns', () => {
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
      const lessons = getGrammar(language, topic.id)
      const phrases = getPhrases(language, topic.id)
      assert.ok(lessons.length > 0)
      for (const lesson of lessons) {
        assert.equal(lesson.language, language)
        assert.equal(lesson.topicId, topic.id)
        assert.ok(!ids.has(lesson.id))
        ids.add(lesson.id)
        for (const locale of ['vi', 'en', 'zh'] as const) {
          assert.ok(lesson.title[locale])
          assert.ok(lesson.explanation[locale])
          assert.ok(
            lesson.examples.every((example) => example.translation[locale]),
          )
        }
        for (const id of lesson.phraseIds)
          assert.ok(
            phrases.some(
              (phrase) =>
                phrase.id === id && phrase.type === 'SENTENCE_PATTERN',
            ),
          )
      }
    }
    assert.deepEqual(getGrammar(language, 'missing'), [])
  }
})

test('malformed grammar, translations, examples and foreign links are rejected', () => {
  const lesson = getGrammar('en', 'en-greetings')[0]
  const phrases = getPhrases('en', 'en-greetings')
  assert.throws(() => parseGrammar({}, 'en', phrases))
  assert.throws(() => parseGrammar([lesson, lesson], 'en', phrases))
  assert.throws(() => parseGrammar([lesson], 'zh', phrases))
  assert.throws(() =>
    parseGrammar([{ ...lesson, topicId: 'en-family' }], 'en', phrases),
  )
  assert.throws(() =>
    parseGrammar([{ ...lesson, phraseIds: [phrases[0].id] }], 'en', phrases),
  )
  assert.throws(() =>
    parseGrammar([{ ...lesson, examples: [] }], 'en', phrases),
  )
  assert.throws(() =>
    parseGrammar(
      [
        {
          ...lesson,
          examples: [{ text: 'Example', translation: { vi: 'Ví dụ' } }],
        },
      ],
      'en',
      phrases,
    ),
  )
  assert.throws(() =>
    parseGrammar(
      [{ ...lesson, explanation: { ...lesson.explanation, en: '' } }],
      'en',
      phrases,
    ),
  )
})

test('grammar progress remains independent and preserves prior progress', () => {
  const now = '2026-01-01T00:00:00.000Z'
  const first = recordContentStudy(undefined, 'en', 'GRAMMAR', 'same', now)
  const otherLanguage = recordContentStudy(
    undefined,
    'zh',
    'GRAMMAR',
    'same',
    now,
  )
  const otherType = recordContentStudy(
    undefined,
    'en',
    'SENTENCE_PATTERN',
    'same',
    now,
  )
  assert.notEqual(first.id, otherLanguage.id)
  assert.notEqual(first.id, otherType.id)
  const existing = {
    ...first,
    id: 'old-id',
    status: 'MASTERED' as const,
    correctCount: 4,
    nextReviewAt: now,
  }
  const updated = recordContentStudy(existing, 'en', 'GRAMMAR', 'same', now)
  assert.equal(updated.id, 'old-id')
  assert.equal(updated.studyCount, 2)
  assert.equal(updated.status, 'MASTERED')
  assert.equal(updated.correctCount, 4)
  assert.equal(updated.nextReviewAt, now)
  assert.throws(() => recordContentStudy(existing, 'en', 'CHUNK', 'same', now))
  assert.throws(() =>
    recordContentStudy(existing, 'zh', 'GRAMMAR', 'same', now),
  )
})

test('supplementary explanations match the learning language and construction', () => {
  assert.match(guideFor('en', 'I would like …', 'sentence')![2], /would like/)
  assert.match(guideFor('zh', '车站在哪里？', 'sentence')![2], /哪里/)
  assert.match(
    guideFor('en', 'A, an and the: first uses', 'title')![2],
    /a \/ an/,
  )
  const nameGuide = guideFor('en', 'My name is Lan.', 'sentence')
  assert.ok(nameGuide)
  assert.match(nameGuide[3], /tính từ sở hữu/)
  assert.doesNotMatch(nameGuide[3], /My cho biết tên/)
  assert.equal(guideFor('zh', 'I would like …', 'sentence'), undefined)
  assert.equal(guideFor('en', 'She likes tea.', 'sentence'), undefined)
})
test('contrast keeps inserted words and complete inflections visible', () => {
  assert.equal(changedWords('She goes.', 'She go.')[1], 'goes')
  assert.equal(
    changedWords('She is a teacher.', 'She is teacher.')[1].trim(),
    'a',
  )
  assert.deepEqual(changedWords('我在家。', '我到家。'), ['我', '在', '家。'])
})
