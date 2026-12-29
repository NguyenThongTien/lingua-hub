import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createExercises,
  getExercises,
  gradeAnswer,
  normalizeAnswer,
} from '../src/features/exercises/exercise-model.ts'
import { getTopics } from '../src/features/topics/catalog.ts'
import { getVocabulary } from '../src/features/vocabulary/catalog.ts'

test('each topic produces localized choice and typed exercises linked to vocabulary', () => {
  for (const language of ['en', 'zh'] as const) {
    for (const topic of getTopics(language)) {
      const words = getVocabulary(language, topic.id)
      for (const locale of ['vi', 'en', 'zh'] as const) {
        const exercises = getExercises(language, topic.id, locale)
        assert.deepEqual(
          exercises.map((item) => item.kind),
          ['choice', 'text'],
        )
        for (const exercise of exercises) {
          assert.equal(exercise.language, language)
          assert.equal(exercise.topicId, topic.id)
          const word = words.find((item) => item.word === exercise.answer)
          assert.ok(word)
          assert.equal(exercise.clue, word.meaning[locale])
          if (exercise.kind === 'choice') {
            assert.ok(exercise.options.length >= 2)
            assert.ok(exercise.options.includes(exercise.answer))
            assert.ok(
              exercise.options.some((option) => option !== exercise.answer),
            )
          }
        }
      }
    }
    assert.deepEqual(getExercises(language, 'missing', 'vi'), [])
  }
})

test('exercise identifiers stay stable across interface languages and separate learning languages', () => {
  assert.deepEqual(
    getExercises('en', 'en-greetings', 'vi').map((item) => item.id),
    getExercises('en', 'en-greetings', 'zh').map((item) => item.id),
  )
  assert.notEqual(
    getExercises('en', 'en-greetings', 'vi')[0].id,
    getExercises('zh', 'zh-greetings', 'vi')[0].id,
  )
  const words = getVocabulary('en', 'en-greetings')
  assert.deepEqual(
    createExercises('en', 'en-greetings', 'vi', words.slice(0, 1)),
    [],
  )
  assert.throws(() => createExercises('zh', 'en-greetings', 'vi', words))
  assert.throws(() => createExercises('en', 'en-food', 'vi', words))
})

test('answers match after Unicode, case and whitespace normalization without accepting unrelated words', () => {
  assert.equal(normalizeAnswer('  HELLO   WORLD  '), 'hello world')
  assert.equal(gradeAnswer('  HELLO ', 'hello'), true)
  assert.equal(gradeAnswer(' Ｈｅｌｌｏ ', 'hello'), true)
  assert.equal(gradeAnswer('你 好', '你好'), false)
  assert.equal(gradeAnswer('你好', '你好'), true)
  assert.equal(gradeAnswer('goodbye', 'hello'), false)
  assert.equal(gradeAnswer(' ', ''), false)
})
