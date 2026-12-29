import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'

test('loading a topic does not load another topic or language; full loading remains available', () => {
  const script = `
    import assert from 'node:assert/strict';
    import { loadLearningContent, getCatalogData } from './src/core/content/repository.ts';
    await loadLearningContent('en', 'topics');
    assert.ok(getCatalogData('en', 'topics').length >= 4);
    assert.throws(() => getCatalogData('en', 'vocabulary', 'en-greetings'));
    await loadLearningContent('en', { topicId: 'en-greetings' });
    assert.equal(getCatalogData('en', 'vocabulary', 'en-greetings').length, 3);
    assert.throws(() => getCatalogData('en', 'vocabulary', 'en-family'));
    assert.throws(() => getCatalogData('zh', 'topics'));
    await loadLearningContent('en');
    assert.equal(getCatalogData('en', 'vocabulary', 'en-family').length, 3);
  `
  assert.doesNotThrow(() =>
    execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: process.cwd(),
      stdio: 'pipe',
    }),
  )
})

test('manifest generator rejects duplicate IDs across topic chunks', async () => {
  const { mkdtemp, mkdir, cp, readFile, writeFile, rm } =
    await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join, resolve } = await import('node:path')
  const dir = await mkdtemp(join(tmpdir(), 'lingua-manifest-test-'))
  try {
    await mkdir(join(dir, 'src'), { recursive: true })
    await cp(resolve('src/content'), join(dir, 'src/content'), {
      recursive: true,
    })
    const first = JSON.parse(
      await readFile(
        join(dir, 'src/content/en/vocabulary/en-greetings.json'),
        'utf8',
      ),
    )
    const target = join(dir, 'src/content/en/vocabulary/en-family.json')
    const second = JSON.parse(await readFile(target, 'utf8'))
    second.push(first[0])
    await writeFile(target, JSON.stringify(second))
    assert.throws(() =>
      execFileSync(
        process.execPath,
        [resolve('scripts/content-manifest.mjs'), '--write'],
        { cwd: dir, stdio: 'pipe' },
      ),
    )
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
