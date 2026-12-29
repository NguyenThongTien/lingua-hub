import { readFile } from 'node:fs/promises'
import console from 'node:console'
const manifest = JSON.parse(await readFile('src/content/manifest.json', 'utf8'))
const totals = {}
for (const item of manifest.datasets) {
  const key = `${item.language}/${item.type}`
  totals[key] = (totals[key] ?? 0) + item.count
}
console.log(JSON.stringify(totals, null, 2))
