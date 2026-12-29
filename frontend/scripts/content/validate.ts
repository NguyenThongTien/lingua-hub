import { execFileSync } from 'node:child_process'
import process from 'node:process'
import {
  getCatalogData,
  loadLearningContent,
} from '../../src/core/content/repository.ts'
import { getTopics } from '../../src/features/topics/catalog.ts'
import {
  getVocabulary,
  parseVocabulary,
} from '../../src/features/vocabulary/catalog.ts'
import { getPhrases } from '../../src/features/phrases/catalog.ts'
import { getGrammar } from '../../src/features/grammar/catalog.ts'
import { getConversations } from '../../src/features/conversation/catalog.ts'
import { getListening } from '../../src/features/listening/catalog.ts'

execFileSync(process.execPath, ['scripts/content-manifest.mjs'], {
  stdio: 'inherit',
})
for (const language of ['en', 'zh'] as const) {
  await loadLearningContent(language)
  parseVocabulary(
    getCatalogData(language, 'vocabulary'),
    language,
    getTopics(language).map((topic) => topic.id),
  )
  for (const topic of getTopics(language)) {
    getVocabulary(language, topic.id)
    getPhrases(language, topic.id)
    getGrammar(language, topic.id)
    getConversations(language, topic.id)
    getListening(language, topic.id)
  }
}
console.log('Catalogs and topic links validated')
