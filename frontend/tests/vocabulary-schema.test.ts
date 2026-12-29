import test from 'node:test'
import assert from 'node:assert/strict'
import { validateVocabularyRecord } from '../src/core/content/vocabulary-schema.ts'

test('import schema preserves missing values and distinct Chinese readings', () => {
  const input = {
    id: 'zh-test',
    language: 'zh',
    word: '行',
    topicIds: [],
    simplified: '行',
    traditional: '行',
    pinyin: ['xíng', 'háng'],
    meanings: { en: ['to walk', 'profession'] },
  }
  assert.deepEqual(validateVocabularyRecord(input, 'zh', []), input)
  assert.throws(() =>
    validateVocabularyRecord({ ...input, ipa: ['x'] }, 'zh', []),
  )
  assert.throws(() =>
    validateVocabularyRecord({ ...input, pinyin: ['xíng', 'xíng'] }, 'zh', []),
  )
  assert.throws(() =>
    validateVocabularyRecord({ ...input, meanings: { vi: [''] } }, 'zh', []),
  )
  assert.throws(() =>
    validateVocabularyRecord({ ...input, topicIds: ['en-other'] }, 'zh', []),
  )
})

test('English IPA and optional fields are validated without fabrication', () => {
  const input = {
    id: 'en-test',
    language: 'en',
    word: 'example',
    topicIds: [],
    ipa: ['/ɪɡˈzæmpəl/'],
  }
  assert.deepEqual(validateVocabularyRecord(input, 'en', []), input)
  assert.throws(() =>
    validateVocabularyRecord({ ...input, pinyin: ['a'] }, 'en', []),
  )
  assert.throws(() => validateVocabularyRecord({ ...input, ipa: [] }, 'en', []))
})

test('catalog adapts the new schema and exercises skip missing meanings', async () => {
  const { parseVocabulary } =
    await import('../src/features/vocabulary/catalog.ts')
  const { createExercises } =
    await import('../src/features/exercises/exercise-model.ts')
  const input = [
    {
      id: 'zh-a',
      language: 'zh',
      word: '行',
      topicIds: ['zh-greetings'],
      pinyin: ['xíng', 'háng'],
      meanings: { en: ['walk', 'profession'] },
      traditional: '行',
    },
    {
      id: 'zh-b',
      language: 'zh',
      word: '你好',
      topicIds: ['zh-greetings'],
      meanings: { vi: ['xin chào'] },
    },
  ]
  const words = parseVocabulary(input, 'zh', ['zh-greetings'])
  assert.equal(words[0].phonetic, 'xíng, háng')
  assert.equal(words[0].meaning.en, 'walk; profession')
  assert.equal(words[0].meaning.vi, undefined)
  assert.equal(words[1].phonetic, undefined)
  assert.deepEqual(createExercises('zh', 'zh-greetings', 'vi', words), [])
  assert.throws(() =>
    parseVocabulary([input[0], input[0]], 'zh', ['zh-greetings']),
  )
})

test('dictionary references require valid source, entry URL and sense structure', () => {
  const source = {
    name: 'Wiktionary',
    url: 'https://kaikki.org/',
    version: 'test',
    license: 'CC-BY-SA-4.0',
    attribution: 'Contributors',
  }
  const record = {
    id: 'en-ability',
    language: 'en',
    word: 'ability',
    topicIds: [],
    dictionaryReference: {
      source,
      entryUrl: 'https://vi.wiktionary.org/wiki/ability',
      ipa: ['/əˈbɪlɪti/'],
      senses: [
        {
          id: 'sense',
          partOfSpeech: 'noun',
          glosses: ['khả năng'],
          examples: [
            { text: 'ability to learn', translation: 'khả năng học tập' },
          ],
        },
      ],
    },
  }
  assert.doesNotThrow(() => validateVocabularyRecord(record, 'en', []))
  assert.throws(() =>
    validateVocabularyRecord(
      {
        ...record,
        dictionaryReference: {
          ...record.dictionaryReference,
          entryUrl: 'javascript:alert(1)',
        },
      },
      'en',
      [],
    ),
  )
  assert.throws(() =>
    validateVocabularyRecord(
      {
        ...record,
        dictionaryReference: {
          ...record.dictionaryReference,
          source: undefined,
        },
      },
      'en',
      [],
    ),
  )
  assert.throws(() =>
    validateVocabularyRecord(
      {
        ...record,
        dictionaryReference: {
          ...record.dictionaryReference,
          senses: [
            { id: 'x', partOfSpeech: 'noun', glosses: [], examples: [] },
          ],
        },
      },
      'en',
      [],
    ),
  )
})
