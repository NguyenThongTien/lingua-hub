import test from 'node:test'
import assert from 'node:assert/strict'
import { matchesClassification } from '../src/features/vocabulary/classification.ts'
import type { VocabularyItem } from '../src/features/vocabulary/catalog.ts'

const item: VocabularyItem = {
  id: 'en-test',
  language: 'en',
  topicId: 'en-test',
  word: '  Bank  ',
  meaning: {},
}
const index = {
  bank: [
    ['Money', 'A2'],
    ['Nature', 'B1'],
  ],
}
test('reference filters use matching topic and level together and preserve unclassified', () => {
  assert.equal(matchesClassification(item, index, 'A2', 'Money'), true)
  assert.equal(matchesClassification(item, index, 'B1', 'Money'), false)
  assert.equal(matchesClassification(item, index, 'B1', 'all'), true)
  assert.equal(matchesClassification(item, index, 'unclassified', 'all'), false)
  assert.equal(
    matchesClassification(
      { ...item, word: 'unknown' },
      index,
      'unclassified',
      'all',
    ),
    true,
  )
  assert.equal(
    matchesClassification(
      {
        ...item,
        word: 'unknown',
        metadata: { level: { system: 'CEFR', level: 'A1' } },
      },
      index,
      'A1',
      'all',
    ),
    true,
  )
})

test('unclassified topic includes only words absent from reference categories', () => {
  assert.equal(matchesClassification(item, index, 'all', 'unclassified'), false)
  assert.equal(
    matchesClassification(
      { ...item, word: 'unknown' },
      index,
      'all',
      'unclassified',
    ),
    true,
  )
})

test('Chinese category matches the same word and reading', () => {
  const chinese: VocabularyItem = {
    id: 'zh-test',
    language: 'zh',
    topicId: 'zh-test',
    word: '行',
    phonetic: 'xíng',
    meaning: {},
  }
  const references = { '行\u0000xíng': [['Activities', 'HSK 3.0 · 1']] }
  assert.equal(
    matchesClassification(chinese, references, 'all', 'Activities'),
    true,
  )
  assert.equal(
    matchesClassification(
      { ...chinese, phonetic: 'háng' },
      references,
      'all',
      'Activities',
    ),
    false,
  )
})
