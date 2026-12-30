import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

test('published vocabulary identity rejects removal, changed word or source', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'lingua-identity-'))
  const content = join(dir, 'src/content')
  const vocab = join(content, 'en/vocabulary')
  const script = resolve('scripts/content/check-ngsl-identity.mjs')
  const run = () =>
    execFileSync(process.execPath, [script], { cwd: dir, stdio: 'pipe' })
  const write = (entries: unknown[]) =>
    writeFile(join(vocab, 'ngsl-12-part-0001.json'), JSON.stringify(entries))
  const entry = {
    id: 'en-one',
    word: 'one',
    metadata: { source: { name: 'NGSL' } },
  }
  try {
    await mkdir(vocab, { recursive: true })
    await writeFile(
      join(content, 'ngsl-identity-baseline.json'),
      JSON.stringify({ version: 1, entries: [['en-one', 'one', 'NGSL']] }),
    )
    await write([entry, { ...entry, id: 'en-two' }])
    assert.doesNotThrow(run)
    await write([])
    assert.throws(run)
    await write([{ ...entry, word: 'changed' }])
    assert.throws(run)
    await write([{ ...entry, metadata: { source: { name: 'other' } } }])
    assert.throws(run)
    await write([entry, entry])
    assert.throws(run)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
