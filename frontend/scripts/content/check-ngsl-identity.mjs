import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import console from 'node:console'

const directory = resolve('src/content/en/vocabulary')
const baseline = JSON.parse(
  await readFile(resolve('src/content/ngsl-identity-baseline.json'), 'utf8'),
)
const current = new Map()
for (const file of (await readdir(directory)).filter((name) =>
  /^ngsl-(?:12|gr-10)-part-.*\.json$/.test(name),
)) {
  const entries = JSON.parse(await readFile(resolve(directory, file), 'utf8'))
  for (const entry of entries) {
    if (current.has(entry.id)) throw new Error(`Duplicate NGSL ID: ${entry.id}`)
    current.set(entry.id, [entry.word, entry.metadata?.source?.name])
  }
}
for (const [id, word, source] of baseline.entries) {
  const found = current.get(id)
  if (!found || found[0] !== word || found[1] !== source)
    throw new Error(`Published NGSL identity changed or removed: ${id}`)
}
console.log(
  `NGSL identity baseline verified (${baseline.entries.length} entries)`,
)
