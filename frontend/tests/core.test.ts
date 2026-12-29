import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  defaultSettings,
  readSettings,
  writeSettings,
} from '../src/core/storage/settings.ts'
import {
  availableVoices,
  speechSupported,
  speak,
  stopSpeech,
  pauseSpeech,
  resumeSpeech,
} from '../src/core/speech/speech.ts'

function makeStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() {
      return values.size
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => {
      values.delete(key)
    },
    setItem: (key, value) => {
      values.set(key, value)
    },
  }
}

test('settings round trip keeps interface and learning languages independent', () => {
  const storage = makeStorage()
  writeSettings(
    { ...defaultSettings, interfaceLanguage: 'zh', learningLanguage: 'en' },
    storage,
  )
  assert.equal(readSettings(storage).interfaceLanguage, 'zh')
  assert.equal(readSettings(storage).learningLanguage, 'en')
})

test('invalid settings fall back safely without discarding valid fields', () => {
  const storage = makeStorage()
  storage.setItem('lingua-hub.settings', '{broken')
  assert.deepEqual(readSettings(storage), defaultSettings)
  storage.setItem(
    'lingua-hub.settings',
    JSON.stringify({
      speechRate: 99,
      dailyGoalMinutes: -1,
      learningLanguage: 'zh',
      showTranslation: false,
    }),
  )
  const settings = readSettings(storage)
  assert.equal(settings.speechRate, defaultSettings.speechRate)
  assert.equal(settings.dailyGoalMinutes, defaultSettings.dailyGoalMinutes)
  assert.equal(settings.learningLanguage, 'zh')
  assert.equal(settings.showTranslation, false)
})

test('storage write failures are visible to the caller', () => {
  const storage = makeStorage()
  storage.setItem = () => {
    throw new Error('quota')
  }
  assert.throws(() => writeSettings(defaultSettings, storage), /quota/)
})

test('settings fall back when storage is unavailable', () => {
  assert.deepEqual(readSettings(), defaultSettings)
  const storage = makeStorage()
  storage.getItem = () => {
    throw new Error('storage unavailable')
  }
  assert.deepEqual(readSettings(storage), defaultSettings)
})

test('speech functions handle unsupported environments', () => {
  assert.equal(speechSupported(), false)
  assert.deepEqual(availableVoices(), [])
  assert.throws(() => speak('hello', { language: 'en' }), /not supported/)
  assert.doesNotThrow(() => {
    pauseSpeech()
    resumeSpeech()
    stopSpeech()
  })
})
