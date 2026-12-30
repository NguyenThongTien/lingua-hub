import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recordContentStudy } from '../src/core/progress/study.ts'
import {
  getListening,
  parseListening,
} from '../src/features/listening/catalog.ts'
import {
  listeningRate,
  validateCustomListening,
} from '../src/features/listening/custom.ts'
import { getTopics } from '../src/features/topics/catalog.ts'
import {
  pauseSpeech,
  resumeSpeech,
  speak,
  stopSpeech,
} from '../src/core/speech/speech.ts'

test('each legacy topic has listening with transcript and localized content', () => {
  for (const language of ['en', 'zh'] as const) {
    const ids = new Set<string>()
    for (const topic of getTopics(language).filter(
      (item) =>
        item.level !== 'UNCLASSIFIED' &&
        !item.id.startsWith('zh-hsk30-2025-') &&
        !item.id.startsWith('zh-hsk2021-') &&
        !item.id.startsWith('en-grammar-'),
    )) {
      const items = getListening(language, topic.id)
      assert.ok(items.length > 0)
      for (const item of items) {
        assert.equal(item.language, language)
        assert.equal(item.topicId, topic.id)
        assert.ok(item.transcript)
        assert.ok(!ids.has(item.id))
        ids.add(item.id)
        for (const locale of ['vi', 'en', 'zh'] as const) {
          assert.ok(item.title[locale])
          assert.ok(item.translation[locale])
        }
      }
    }
    assert.deepEqual(getListening(language, 'missing'), [])
  }
})

test('catalog rejects malformed entries, duplicates and mismatched language or topic', () => {
  const item = getListening('en', 'en-greetings')[0]
  assert.throws(() => parseListening({}, 'en', ['en-greetings']))
  assert.throws(() => parseListening([item, item], 'en', ['en-greetings']))
  assert.throws(() => parseListening([item], 'zh', ['en-greetings']))
  assert.throws(() => parseListening([item], 'en', ['en-food']))
  assert.throws(() =>
    parseListening([{ ...item, transcript: '  ' }], 'en', ['en-greetings']),
  )
  assert.throws(() =>
    parseListening(
      [{ ...item, translation: { ...item.translation, zh: '' } }],
      'en',
      ['en-greetings'],
    ),
  )
})

test('custom listening validates input and playback speed', () => {
  assert.deepEqual(validateCustomListening('  title ', '  hello\nworld  '), {
    title: 'title',
    transcript: 'hello\nworld',
  })
  assert.throws(() => validateCustomListening(' ', 'text'))
  assert.throws(() => validateCustomListening('title', ' '))
  assert.throws(() => validateCustomListening('x'.repeat(121), 'text'))
  assert.throws(() => validateCustomListening('title', 'x'.repeat(5001)))
  assert.equal(listeningRate(0), 0.5)
  assert.equal(listeningRate(3), 2)
  assert.equal(listeningRate(1.3), 1.3)
  assert.equal(listeningRate(NaN), 1)
})

test('listening progress is independent of other types and languages', () => {
  const now = '2026-01-01T00:00:00.000Z'
  const item = recordContentStudy(undefined, 'en', 'LISTENING', 'same', now)
  assert.notEqual(
    item.id,
    recordContentStudy(undefined, 'en', 'CONVERSATION', 'same', now).id,
  )
  assert.notEqual(
    item.id,
    recordContentStudy(undefined, 'zh', 'LISTENING', 'same', now).id,
  )
  const saved = recordContentStudy(
    { ...item, status: 'MASTERED', nextReviewAt: now, correctCount: 3 },
    'en',
    'LISTENING',
    'same',
    now,
  )
  assert.equal(saved.studyCount, 2)
  assert.equal(saved.status, 'MASTERED')
  assert.equal(saved.nextReviewAt, now)
  assert.equal(saved.correctCount, 3)
})

test('speech uses selected language and speed and exposes playback controls', () => {
  const events: string[] = []
  let spoken: { lang: string; rate: number; text: string } | undefined
  class MockUtterance {
    lang = ''
    rate = 1
    voice = null
    text: string
    constructor(text: string) {
      this.text = text
    }
  }
  const root = globalThis as unknown as Record<string, unknown>
  const originalWindow = root.window
  const originalUtterance = root.SpeechSynthesisUtterance
  const speech = {
    getVoices: () => [],
    cancel: () => events.push('cancel'),
    speak: (utterance: MockUtterance) => {
      spoken = utterance
      events.push('speak')
    },
    pause: () => events.push('pause'),
    resume: () => events.push('resume'),
  }
  root.window = {
    speechSynthesis: speech,
    SpeechSynthesisUtterance: MockUtterance,
  }
  root.SpeechSynthesisUtterance = MockUtterance
  try {
    speak('你好', { language: 'zh', rate: listeningRate(1.3) })
    pauseSpeech()
    resumeSpeech()
    stopSpeech()
    assert.equal(spoken?.text, '你好')
    assert.equal(spoken?.lang, 'zh-CN')
    assert.equal(spoken?.rate, 1.3)
    assert.deepEqual(events, ['cancel', 'speak', 'pause', 'resume', 'cancel'])
  } finally {
    if (originalWindow === undefined) delete root.window
    else root.window = originalWindow
    if (originalUtterance === undefined) delete root.SpeechSynthesisUtterance
    else root.SpeechSynthesisUtterance = originalUtterance
  }
})
