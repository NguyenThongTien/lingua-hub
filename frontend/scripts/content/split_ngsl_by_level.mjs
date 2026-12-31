import { readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import console from 'node:console'
import process from 'node:process'

const root = resolve('src/content')
const levels = ['A1', 'A2', 'B1', 'B2', 'C1']
const aggregateTopics = new Set(['en-ngsl-common', 'en-ngsl-gr'])
const levelTopicId = (level) => `en-ngsl-level-${level.toLowerCase()}`
const apply = process.argv.includes('--apply')
const topicsPath = resolve(root, 'en/topics.json')
const topics = JSON.parse(await readFile(topicsPath, 'utf8'))
const knownTopicIds = new Set(topics.map((topic) => topic.id))
const englishCue = JSON.parse(
  await readFile(resolve(root, 'englishcue-classification.json'), 'utf8'),
).data
const counts = Object.fromEntries(levels.map((level) => [level, 0]))
let changedRecords = 0

function localizedTopic(level) {
  return {
    id: levelTopicId(level),
    language: 'en',
    level,
    title: {
      vi: `Từ vựng tiếng Anh ${level}`,
      en: `English vocabulary ${level}`,
      zh: `${level} 级英语词汇`,
    },
    description: {
      vi: `Gồm từ NGSL được xếp ở mức CEFR-style ${level} và từ NGSL-GR có cấp tham khảo ${level}. Các phân loại đang chờ hiệu đính.`,
      en: `Includes NGSL words grouped at CEFR-style ${level} and NGSL-GR words with ${level} reference classifications. Assignments await editorial review.`,
      zh: `收录按 CEFR 风格分为 ${level} 的 NGSL 词汇，以及参考级别为 ${level} 的 NGSL-GR 词汇；分级仍待编辑审核。`,
    },
    goals: {
      vi: [`Học và ôn các từ tiếng Anh mức ${level} từ NGSL và NGSL-GR`],
      en: [`Study and review ${level} English vocabulary from NGSL and NGSL-GR`],
      zh: [`学习和复习 NGSL 与 NGSL-GR 中 ${level} 级英语词汇`],
    },
  }
}

for (const level of levels) {
  const id = levelTopicId(level)
  if (!knownTopicIds.has(id)) topics.push(localizedTopic(level))
}

const vocabularyDirectory = resolve(root, 'en/vocabulary')
const files = (await readdir(vocabularyDirectory))
  .filter((name) => name.endsWith('.json'))
  .sort()

for (const name of files) {
  const path = resolve(vocabularyDirectory, name)
  const items = JSON.parse(await readFile(path, 'utf8'))
  let fileChanged = false

  for (const item of items) {
    const memberships = item.topicIds ?? [item.topicId].filter(Boolean)
    const sourceTopics = memberships.filter((id) => aggregateTopics.has(id))
    if (!sourceTopics.length) continue

    const assignedLevels = new Set()
    const explicitLevel = item.metadata?.level
    if (explicitLevel?.system === 'CEFR' && levels.includes(explicitLevel.level))
      assignedLevels.add(explicitLevel.level)

    if (sourceTopics.includes('en-ngsl-gr')) {
      const headword = item.word.normalize('NFKC').trim().toLowerCase()
      for (const [, referenceLevel] of englishCue[headword] ?? [])
        if (levels.includes(referenceLevel)) assignedLevels.add(referenceLevel)
    }

    const additions = [...assignedLevels]
      .map(levelTopicId)
      .filter((id) => !memberships.includes(id))
    if (!additions.length) continue

    item.topicIds = [...new Set([...memberships, ...additions])]
    delete item.topicId
    fileChanged = true
    changedRecords++
    for (const level of assignedLevels) counts[level]++
  }

  if (apply && fileChanged)
    await writeFile(path, `${JSON.stringify(items, null, 2)}\n`)
}

if (apply) await writeFile(topicsPath, `${JSON.stringify(topics, null, 2)}\n`)
console.log(
  JSON.stringify({
    mode: apply ? 'applied' : 'dry-run',
    newTopics: levels.map(levelTopicId),
    itemMembershipsByLevel: counts,
    changedRecords,
  }),
)
