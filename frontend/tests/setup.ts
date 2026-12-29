import { loadLearningContent } from '../src/core/content/repository.ts'
import { loadContentIndex } from '../src/core/content/index.ts'

await Promise.all([
  loadLearningContent('en'),
  loadLearningContent('zh'),
  loadContentIndex('en'),
  loadContentIndex('zh'),
])
