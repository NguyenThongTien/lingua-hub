import process from 'node:process'
import console from 'node:console'

import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

// Output is intentionally read-only: review decisions must not be inferred from metadata.
const directory = resolve('src/content/en/vocabulary')
const files = (await readdir(directory))
  .filter((file) => /^ngsl-(?:12|gr-10)-part-.*\.json$/.test(file))
  .sort()
if (!files.length) throw new Error('No NGSL vocabulary chunks found')
const rows = []
for (const file of files) {
  const items = JSON.parse(await readFile(resolve(directory, file), 'utf8'))
  if (!Array.isArray(items)) throw new Error(`Invalid chunk: ${file}`)
  for (const item of items) {
    const reference = item.dictionaryReference
    const senses = reference?.senses ?? []
    rows.push({
      id: item.id,
      word: item.word,
      source: item.metadata?.source?.name ?? '',
      status: item.metadata?.reviewStatus ?? '',
      missingVietnamese:
        !item.meanings?.vi?.length &&
        !senses.some((sense) => sense.glosses?.length),
      missingIpa: !reference?.ipa?.length,
      missingTranslatedExample: !senses.some((sense) =>
        sense.examples?.some((example) => example.text && example.translation),
      ),
      referenceUrl: reference?.entryUrl ?? '',
      file,
    })
  }
}
if (new Set(rows.map((row) => row.id)).size !== rows.length)
  throw new Error('Duplicate vocabulary IDs')
if (process.argv.includes('--csv')) {
  const columns = [
    'id',
    'word',
    'source',
    'status',
    'missingVietnamese',
    'missingIpa',
    'missingTranslatedExample',
    'referenceUrl',
    'file',
  ]
  const csv = (value) => `"${String(value).replaceAll('"', '""')}"`
  console.log(columns.join(','))
  for (const row of rows)
    console.log(columns.map((column) => csv(row[column])).join(','))
} else {
  const count = (predicate) => rows.filter(predicate).length
  console.log(
    JSON.stringify(
      {
        total: rows.length,
        pending: count((row) => row.status === 'pending'),
        missingVietnamese: count((row) => row.missingVietnamese),
        missingIpa: count((row) => row.missingIpa),
        missingTranslatedExample: count((row) => row.missingTranslatedExample),
      },
      null,
      2,
    ),
  )
}
