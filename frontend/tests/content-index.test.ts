import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  getContentIndex,
  parseContentIndex,
} from '../src/core/content/index.ts'
import { getTopics } from '../src/features/topics/catalog.ts'
import { getVocabulary } from '../src/features/vocabulary/catalog.ts'
import { getPhrases } from '../src/features/phrases/catalog.ts'
import { getGrammar } from '../src/features/grammar/catalog.ts'
import { getConversations } from '../src/features/conversation/catalog.ts'
import { getListening } from '../src/features/listening/catalog.ts'
import { selectReviewTopics } from '../src/features/review/topic-selection.ts'
import { recordContentStudy } from '../src/core/progress/study.ts'
import { contentKey } from '../src/features/review/model.ts'
import { getReviewCatalog } from '../src/features/review/catalog.ts'

test('generated index matches all existing content and topic memberships', () => {
  for (const language of ['en', 'zh'] as const) {
    const index = getContentIndex(language)
    for (const topic of getTopics(language)) {
      const expected = [
        ...getVocabulary(language, topic.id).map((x) => ['VOCABULARY', x.id]),
        ...getPhrases(language, topic.id).map((x) => [x.type, x.id]),
        ...getGrammar(language, topic.id).map((x) => ['GRAMMAR', x.id]),
        ...getConversations(language, topic.id).map((x) => [
          'CONVERSATION',
          x.id,
        ]),
        ...getListening(language, topic.id).map((x) => ['LISTENING', x.id]),
      ]
        .map(JSON.stringify)
        .sort()
      assert.deepEqual(index[topic.id].map(JSON.stringify).sort(), expected)
    }
  }
})

test('review selects only topics for due items, bookmarks and matching custom content', () => {
  const progress = recordContentStudy(
    undefined,
    'en',
    'VOCABULARY',
    'en-greetings-v01',
    '2026-01-01T00:00:00.000Z',
  )
  const custom = {
    id: 'custom-one',
    language: 'en' as const,
    topicId: 'en-family',
    title: 'Custom',
    lines: [
      { role: 'A' as const, text: 'A' },
      { role: 'B' as const, text: 'B' },
    ],
  }
  const bookmark = {
    id: contentKey('en', 'CONVERSATION', custom.id),
    language: 'en' as const,
    contentType: 'CONVERSATION' as const,
    contentId: custom.id,
    createdAt: '2026-01-01',
  }
  const data = {
    progress: [progress],
    bookmarks: [bookmark],
    conversations: [custom],
    listening: [],
  }
  assert.deepEqual(
    selectReviewTopics(
      'due',
      getContentIndex('en'),
      data,
      Date.parse('2026-01-02'),
    ),
    ['en-greetings'],
  )
  assert.deepEqual(
    selectReviewTopics(
      'bookmarks',
      getContentIndex('en'),
      data,
      Date.parse('2026-01-02'),
    ),
    ['en-family'],
  )
  assert.deepEqual(
    selectReviewTopics(
      'due',
      getContentIndex('en'),
      { ...data, progress: [] },
      Date.now(),
    ),
    [],
  )
  const selected = getReviewCatalog(
    'en',
    'vi',
    [custom],
    [],
    new Set(['en-greetings']),
    new Set([JSON.stringify(['VOCABULARY', 'en-greetings-v01'])]),
  )
  assert.deepEqual(
    selected.map((item) => item.id),
    ['en-greetings-v01'],
  )
  const pending = getVocabulary('en', 'en-ngsl-common')[0]
  const pendingReview = getReviewCatalog(
    'en',
    'vi',
    [],
    [],
    new Set(['en-ngsl-common']),
    new Set([JSON.stringify(['VOCABULARY', pending.id])]),
  )
  assert.equal(pendingReview.length, 1)
  assert.equal(pendingReview[0].reviewStatus, 'pending')
})

test('index validation rejects duplicate or malformed records', () => {
  assert.throws(() =>
    parseContentIndex(
      {
        version: 1,
        language: 'en',
        topics: {
          'en-x': [
            ['VOCABULARY', 'en-a'],
            ['VOCABULARY', 'en-a'],
          ],
        },
      },
      'en',
    ),
  )
  assert.throws(() =>
    parseContentIndex({ version: 1, language: 'zh', topics: {} }, 'en'),
  )
})

test('conversation library can load all dialogue catalogs without vocabulary catalogs', () => {
  const script = `
    import assert from 'node:assert/strict';
    import { loadLearningContent, getCatalogData } from './src/core/content/repository.ts';
    await loadLearningContent('en', 'conversations');
    assert.equal(getCatalogData('en', 'conversations').length, 21);
    assert.throws(() => getCatalogData('en', 'vocabulary'));
  `
  assert.doesNotThrow(() =>
    execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: process.cwd(),
      stdio: 'pipe',
    }),
  )
})

test('listening library loads reused dialogues without vocabulary catalogs', () => {
  const script = `
    import assert from 'node:assert/strict';
    import { loadLearningContent, getCatalogData } from './src/core/content/repository.ts';
    await loadLearningContent('en', 'listening');
    assert.equal(getCatalogData('en', 'listening').length, 21);
    assert.equal(getCatalogData('en', 'conversations').length, 21);
    assert.throws(() => getCatalogData('en', 'vocabulary'));
  `
  assert.doesNotThrow(() =>
    execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: process.cwd(),
      stdio: 'pipe',
    }),
  )
})

test('path works after loading only topics and index', () => {
  const script = `
    import assert from 'node:assert/strict';
    import { loadLearningContent, getCatalogData } from './src/core/content/repository.ts';
    import { loadContentIndex } from './src/core/content/index.ts';
    import { getLearningPath } from './src/features/learning-path/model.ts';
    await Promise.all([loadLearningContent('en', 'topics'), loadContentIndex('en')]);
    assert.equal(getLearningPath('en', []).find(x => x.topic.id === 'en-ngsl-common').total, 2798);
    assert.throws(() => getCatalogData('en', 'vocabulary', 'en-ngsl-common'));
  `
  assert.doesNotThrow(() =>
    execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: process.cwd(),
      stdio: 'pipe',
    }),
  )
})

test('manifest check rejects a stale index before build', async () => {
  const { mkdtemp, mkdir, cp, writeFile, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join, resolve } = await import('node:path')
  const dir = await mkdtemp(join(tmpdir(), 'lingua-index-check-'))
  try {
    await mkdir(join(dir, 'src'), { recursive: true })
    await cp(resolve('src/content'), join(dir, 'src/content'), {
      recursive: true,
    })
    await writeFile(join(dir, 'src/content/index/en.json'), '{}\n')
    assert.throws(() =>
      execFileSync(
        process.execPath,
        [resolve('scripts/content-manifest.mjs')],
        { cwd: dir, stdio: 'pipe' },
      ),
    )
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
