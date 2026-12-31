import test from 'node:test'
import assert from 'node:assert/strict'
import { validateContentMetadata } from '../src/core/content/metadata.ts'
import {
  getVocabulary,
  parseVocabulary,
} from '../src/features/vocabulary/catalog.ts'
import { getTopics } from '../src/features/topics/catalog.ts'

test('metadata preserves legacy data and validates source, review, levels and topics', () => {
  const topics = ['zh-greetings']
  assert.doesNotThrow(() => validateContentMetadata(undefined, 'zh', topics))
  assert.doesNotThrow(() =>
    validateContentMetadata(
      {
        origin: 'generated',
        reviewStatus: 'pending',
        generatedFields: {
          vi: {
            origin: 'generated',
            reviewStatus: 'pending',
            method: 'AI-assisted translation from source definitions',
          },
        },
        level: { system: 'HSK', version: '3.0', level: 9 },
        topicIds: topics,
      },
      'zh',
      topics,
    ),
  )
  assert.throws(() =>
    validateContentMetadata({ origin: 'generated' }, 'zh', topics),
  )
  assert.throws(() =>
    validateContentMetadata(
      {
        generatedFields: {
          vi: {
            origin: 'source',
            reviewStatus: 'pending',
            method: 'bad provenance',
          },
        },
      },
      'zh',
      topics,
    ),
  )
  assert.throws(() =>
    validateContentMetadata(
      { level: { system: 'HSK', version: '2.0', level: 9 } },
      'zh',
      topics,
    ),
  )
  assert.throws(() =>
    validateContentMetadata(
      { level: { system: 'CEFR', level: 'A1' } },
      'zh',
      topics,
    ),
  )
  assert.throws(() =>
    validateContentMetadata(
      {
        source: {
          name: 'x',
          url: 'file:///x',
          version: '1',
          license: 'x',
          attribution: 'x',
        },
      },
      'zh',
      topics,
    ),
  )
  assert.throws(() =>
    validateContentMetadata({ topicIds: ['en-greetings'] }, 'zh', topics),
  )
})

test('vocabulary metadata is validated at catalog boundary and cached reads preserve existing IDs', () => {
  const topics = getTopics('en').map((item) => item.id)
  const original = getVocabulary('en', topics[0])
  assert.ok(original.length > 0)
  assert.deepEqual(
    getVocabulary('en', topics[0]).map((x) => x.id),
    original.map((x) => x.id),
  )
  assert.throws(() =>
    parseVocabulary(
      [{ ...original[0], metadata: { reviewStatus: 'unknown' } }],
      'en',
      topics,
    ),
  )
  assert.deepEqual(
    parseVocabulary(
      [{ ...original[0], metadata: { level: { system: 'unclassified' } } }],
      'en',
      topics,
    ).map((x) => x.id),
    [original[0].id],
  )
})
