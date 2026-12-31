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
import { getConversations } from '../src/features/conversation/catalog.ts'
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
        !item.id.startsWith('en-grammar-') &&
        !item.id.startsWith('en-ngsl-level-'),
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

test('Phase 7 listening lessons reuse Phase 6 dialogue text and translations', () => {
  let reused = 0
  for (const language of ['en', 'zh'] as const) {
    for (const topic of getTopics(language)) {
      const conversations = new Map(
        getConversations(language, topic.id).map((item) => [item.id, item]),
      )
      for (const item of getListening(language, topic.id)) {
        if (!item.sourceConversationId) continue
        const source = conversations.get(item.sourceConversationId)
        assert.ok(source, `Missing source dialogue for ${item.id}`)
        assert.equal(
          item.transcript,
          source.lines.map((line) => line.text).join('\n'),
        )
        for (const locale of ['vi', 'en', 'zh'] as const)
          assert.equal(
            item.translation[locale],
            source.lines.map((line) => line.translation[locale]).join('\n'),
          )
        assert.equal(item.metadata?.reviewStatus, 'pending')
        assert.deepEqual(item.metadata?.level, source.metadata?.level)
        reused++
      }
    }
  }
  assert.equal(reused, 31)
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
  assert.throws(() =>
    parseListening([{ ...item, sourceConversationId: 'zh-other' }], 'en', [
      'en-greetings',
    ]),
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
  const playbackStates: string[] = []
  const characterPositions: number[] = []
  class MockUtterance {
    lang = ''
    rate = 1
    voice: { name: string } | null = null
    text: string
    onstart?: () => void
    onpause?: () => void
    onresume?: () => void
    onend?: () => void
    onerror?: (event: { error: string }) => void
    onboundary?: (event: { charIndex: number }) => void
    constructor(text: string) {
      this.text = text
    }
  }
  const root = globalThis as unknown as Record<string, unknown>
  const originalWindow = root.window
  const originalUtterance = root.SpeechSynthesisUtterance
  const speech = {
    paused: false,
    getVoices: () =>
      [
        ['Google UK English Female', 'en-GB'],
        ['Google US English', 'en-US'],
        ['Google 普通话', 'zh-CN'],
        ['Boing', 'en-US'],
        ['Samantha', 'en_US'],
        ['Tingting', 'zh-CN'],
        ['Daniel', 'en-GB'],
      ].map(([name, lang]) => ({
        name,
        lang,
        voiceURI: name,
        localService: true,
      })),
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
    speak('你好', {
      language: 'zh',
      rate: listeningRate(1.3),
      onStateChange: (state) => playbackStates.push(state),
      onProgress: (position) => characterPositions.push(position),
    })
    if (spoken) {
      const utterance = spoken as unknown as MockUtterance
      assert.equal(utterance.voice?.name, 'Google 普通话')
      utterance.onstart?.()
      utterance.onboundary?.({ charIndex: 1 })
      utterance.onpause?.()
      utterance.onresume?.()
      utterance.onend?.()
    }
    pauseSpeech()
    resumeSpeech()
    stopSpeech()
    assert.equal(spoken?.text, '你好')
    assert.equal(spoken?.lang, 'zh-CN')
    assert.equal(spoken?.rate, 1.3)
    assert.deepEqual(events, ['cancel', 'speak', 'pause', 'resume', 'cancel'])
    assert.deepEqual(playbackStates, ['playing', 'paused', 'playing', 'ended'])
    assert.deepEqual(characterPositions, [1])

    speak('again', {
      language: 'zh',
      onStateChange: (state) => playbackStates.push(state),
    })
    const canceled = spoken as unknown as MockUtterance
    stopSpeech()
    canceled.onerror?.({ error: 'canceled' })
    speech.paused = true
    speak('hello', { language: 'en', voiceURI: 'Tingting' })
    assert.deepEqual(events.slice(-3), ['cancel', 'resume', 'speak'])
    const current = () => spoken as unknown as MockUtterance
    assert.equal(current().voice, null)
    speech.paused = false
    speak('hello', { language: 'en' })
    assert.equal(current().voice?.name, 'Google US English')
    current().onerror?.({ error: 'network' })
    assert.equal(current().voice, null)
    speak('hello', { language: 'en', voiceURI: 'Daniel' })
    assert.equal(current().voice?.name, 'Daniel')
    assert.equal(current().lang, 'en-GB')
    current().onerror?.({ error: 'voice-unavailable' })
    assert.equal(current().voice, null)
    assert.equal(current().lang, 'en-US')
    assert.equal(current().text, 'hello')
    stopSpeech()
    assert.deepEqual(playbackStates, ['playing', 'paused', 'playing', 'ended'])
  } finally {
    if (originalWindow === undefined) delete root.window
    else root.window = originalWindow
    if (originalUtterance === undefined) delete root.SpeechSynthesisUtterance
    else root.SpeechSynthesisUtterance = originalUtterance
  }
})
