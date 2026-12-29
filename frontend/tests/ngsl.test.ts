import test from 'node:test'
import assert from 'node:assert/strict'
import { getVocabulary } from '../src/features/vocabulary/catalog.ts'
import { getTopics } from '../src/features/topics/catalog.ts'
import { getExercises } from '../src/features/exercises/exercise-model.ts'
import { getLearningPath } from '../src/features/learning-path/model.ts'
import { importVocabulary } from '../scripts/content/importer.ts'

test('NGSL preserves real source metadata, unique words and missing fields', () => {
  const topic = getTopics('en').find((entry) => entry.id === 'en-ngsl-common')
  assert.equal(topic?.level, 'UNCLASSIFIED')
  const words = getVocabulary('en', 'en-ngsl-common')
  assert.equal(words.length, 2798)
  assert.equal(new Set(words.map((item) => item.id)).size, words.length)
  assert.equal(
    new Set(words.map((item) => item.word.normalize('NFC').toLowerCase())).size,
    words.length,
  )
  assert.ok(
    words.every(
      (item) =>
        item.meaning.en &&
        !item.meaning.vi &&
        !item.phonetic &&
        item.metadata?.reviewStatus === 'pending' &&
        item.metadata.level?.system === 'unclassified',
    ),
  )
  assert.equal(words.filter((item) => item.frequencyRank).length, 2797)
  assert.equal(
    words.find((item) => item.word === 'e-mail')?.frequencyRank,
    undefined,
  )
  assert.deepEqual(
    words.slice(0, 3).map((item) => item.frequencyRank),
    [1, 2, 3],
  )
  assert.deepEqual(getExercises('en', 'en-ngsl-common', 'vi'), [])
  assert.equal(getExercises('en', 'en-ngsl-common', 'en').length, 2)
  assert.equal(
    getLearningPath('en', []).find((item) => item.topic.id === 'en-ngsl-common')
      ?.total,
    2798,
  )
  assert.equal(
    words.filter((item) => item.dictionaryReference?.senses.length).length,
    2772,
  )
  assert.equal(
    words.filter((item) => item.dictionaryReference?.ipa.length).length,
    2288,
  )
  const ability = words.find((item) => item.word === 'ability')!
  assert.ok(
    ability.dictionaryReference?.entryUrl.startsWith(
      'https://vi.wiktionary.org/wiki/',
    ),
  )
  assert.ok(
    ability.dictionaryReference?.senses.some(
      (sense) =>
        sense.partOfSpeech === 'noun' &&
        sense.glosses.some((gloss) => gloss.includes('khả năng')),
    ),
  )
})

test('NGSL-GR adds source-attributed words without repeating existing headwords', () => {
  const core = getVocabulary('en', 'en-ngsl-common')
  const extended = getVocabulary('en', 'en-ngsl-gr')
  assert.equal(extended.length, 2242)
  assert.equal(
    getTopics('en').find((item) => item.id === 'en-ngsl-gr')?.level,
    'UNCLASSIFIED',
  )
  assert.ok(
    extended.every(
      (item) =>
        item.metadata?.reviewStatus === 'pending' &&
        item.frequencyRankKind === 'source-order',
    ),
  )
  const old = new Set(
    core.map((item) => item.word.normalize('NFC').toLowerCase()),
  )
  assert.ok(
    extended.every(
      (item) => !old.has(item.word.normalize('NFC').toLowerCase()),
    ),
  )
})

test('import validates source frequency rank', () => {
  const source = {
    name: 'Source',
    url: 'https://example.org',
    version: '1',
    license: 'CC0',
    attribution: 'Example',
  }
  const result = importVocabulary(
    JSON.stringify([
      { word: 'word', frequencyRank: 5 },
      { word: 'bad', frequencyRank: -1 },
    ]),
    {
      language: 'en',
      topics: [],
      validTopics: [],
      sourceId: 'example',
      source,
      format: 'json',
    },
  )
  assert.equal(result.records[0].frequencyRank, 5)
  assert.equal(result.report.rejected.length, 1)
})
