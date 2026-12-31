import test from 'node:test'
import assert from 'node:assert/strict'
import { getGrammar, parseGrammar } from '../src/features/grammar/catalog.ts'
import { getPhrases, parsePhrases } from '../src/features/phrases/catalog.ts'
import { getReviewCatalog } from '../src/features/review/catalog.ts'
import { loadLearningContent } from '../src/core/content/repository.ts'

test('sourced grammar and collocations preserve source, corrections and missing translations', () => {
  let lessons = 0
  let examples = 0
  let chunks = 0
  for (const level of ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']) {
    const topic = `en-grammar-${level}`
    const grammar = getGrammar('en', topic)
    const phrases = getPhrases('en', topic)
    lessons += grammar.length
    chunks += phrases.filter(
      (item) =>
        item.type === 'CHUNK' && item.id.startsWith('en-englishcue-'),
    ).length
    for (const item of grammar) {
      assert.equal(item.metadata?.reviewStatus, 'pending')
      assert.equal(item.metadata?.source?.license, 'CC-BY-4.0')
      assert.equal(item.phraseIds.length, 0)
      for (const example of item.examples) {
        assert.ok(example.incorrect && example.explanation && example.text)
        assert.deepEqual(example.translation, {})
        examples++
      }
    }
    for (const item of phrases.filter(
      (item) => item.type === 'CHUNK' && !item.id.startsWith('en-collocaid-'),
    )) {
      assert.equal(item.type, 'CHUNK')
      assert.ok(item.example && item.meaning.en)
      assert.equal(item.meaning.vi, undefined)
      assert.equal(item.metadata?.reviewStatus, 'pending')
    }
  }
  assert.equal(lessons, 173)
  assert.equal(examples, 1027)
  assert.equal(chunks, 429)
  const selected = getGrammar('en', 'en-grammar-a1')[0]
  assert.equal(
    getReviewCatalog(
      'en',
      'vi',
      [],
      [],
      new Set(['en-grammar-a1']),
      new Set([JSON.stringify(['GRAMMAR', selected.id])]),
    )[0].title,
    selected.title.en,
  )
})

test('sourced examples reject malformed translations and unresolvable links', () => {
  const lesson = getGrammar('en', 'en-grammar-a1')[0]
  assert.throws(() =>
    parseGrammar(
      [{ ...lesson, examples: [{ text: 'test', translation: { vi: '' } }] }],
      'en',
      [],
    ),
  )
  assert.throws(() =>
    parseGrammar([{ ...lesson, phraseIds: ['en-missing'] }], 'en', []),
  )
  const phrase = getPhrases('en', 'en-grammar-a1')[0]
  assert.throws(() =>
    parsePhrases([{ ...phrase, vocabularyIds: ['en-missing'] }], 'en', []),
  )
})

test('new example sentences and Chinese grammar preserve language, links and review status', () => {
  let zhSentences = 0
  let zhGrammar = 0
  let enSentences = 0
  for (const level of ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']) {
    enSentences += getPhrases('en', `en-grammar-${level}`).filter((item) =>
      item.id.startsWith('en-englishcue-example-'),
    ).length
  }
  for (let level = 1; level <= 6; level++) {
    const topic = `zh-hsk30-2025-${level}`
    const phrases = getPhrases('zh', topic)
    const sentences = phrases.filter((item) =>
      item.id.startsWith('zh-hsk-example-'),
    )
    const grammar = getGrammar('zh', topic).filter((item) =>
      item.id.startsWith('zh-hsk-grammar-2021-'),
    )
    zhSentences += sentences.length
    zhGrammar += grammar.length
    const sentenceIds = new Set(sentences.map((item) => item.id))
    for (const item of sentences) {
      assert.ok(item.meaning.en)
      assert.equal(item.meaning.vi, undefined)
      assert.equal(item.metadata?.source?.license, 'CC-BY-SA-4.0')
      assert.equal(item.metadata?.reviewStatus, 'pending')
    }
    for (const item of grammar) {
      assert.ok(item.phraseIds.every((id) => sentenceIds.has(id)))
      assert.equal(item.metadata?.reviewStatus, 'pending')
    }
  }
  assert.equal(enSentences, 1026)
  assert.equal(zhSentences, 4354)
  assert.equal(zhGrammar, 413)
})

test('Vietnamese reference translations keep origin and require exact sentence matches', async () => {
  const { vietnameseSentence, vietnameseGrammar } =
    await import('../src/features/phrases/vietnamese-reference.ts')
  const sourced = vietnameseSentence('Turn left.')
  assert.equal(sourced?.vi, 'Rẽ trái đi.')
  assert.equal(sourced?.origin, 'source')
  assert.ok(sourced?.attribution?.includes('tatoeba.org'))
  const generated = vietnameseSentence('老师，您好！')
  assert.equal(generated?.origin, 'generated')
  assert.equal(generated?.reviewStatus, 'pending')
  assert.equal(vietnameseSentence('Unmatched sentence.'), undefined)
  assert.ok(vietnameseGrammar('zh-hsk-grammar-2021-1-02')?.explanation)
})

test('translated examples keep Vietnamese, Chinese and review metadata together', async () => {
  const { vietnameseSentence } =
    await import('../src/features/phrases/vietnamese-reference.ts')
  const reference = vietnameseSentence('I am from Canada.')
  assert.equal(reference?.vi, 'Tôi đến từ Canada.')
  assert.equal(reference?.zh, '我来自加拿大。')
  assert.ok(reference?.explanationVi && reference.explanationZh)
  assert.equal(reference?.reviewStatus, 'pending')
  assert.equal(vietnameseSentence('Turn left.')?.zhReviewStatus, 'pending')
  assert.equal(vietnameseSentence('An unrelated sentence.'), undefined)
})

test('sentence topic index references existing examples and translates category labels', async () => {
  const topics = (
    await import('../src/content/phrase-topics.json', {
      with: { type: 'json' },
    })
  ).default as Record<string, string[]>
  const { phraseSubjectName } =
    await import('../src/features/phrases/subjects.ts')
  let matched = 0
  for (const [lang, ids] of [
    [
      'en',
      [
        'en-grammar-a1',
        'en-grammar-a2',
        'en-grammar-b1',
        'en-grammar-b2',
        'en-grammar-c1',
        'en-grammar-c2',
      ],
    ],
    ['zh', Array.from({ length: 6 }, (_, i) => `zh-hsk30-2025-${i + 1}`)],
  ] as const) {
    for (const topic of ids) {
      for (const item of getPhrases(lang, topic)) {
        if (!topics[item.id]) continue
        assert.ok(topics[item.id].length > 0)
        assert.ok(
          topics[item.id].every(
            (name) => phraseSubjectName(name, 'vi').length > 0,
          ),
        )
        matched++
      }
    }
  }
  assert.equal(matched, 5380)
  assert.equal(phraseSubjectName('greetings', 'vi'), 'Chào hỏi')
})

test('English collocations all have reviewable reference topic assignments', async () => {
  await loadLearningContent('en')
  const assignment = (
    await import('../src/content/phrase-collocation-topics.json', {
      with: { type: 'json' },
    })
  ).default
  assert.equal(assignment.origin, 'source')
  assert.equal(assignment.reviewStatus, 'pending')
  assert.equal(assignment.sources[0].license, 'CC-BY-4.0')
  assert.equal(new Set(Object.values(assignment.topics).flat()).size, 96)
  const { phraseSubjectName } = await import('../src/features/phrases/subjects.ts')
  const ids = Object.keys(assignment.topics)
  assert.equal(ids.length, 1118)
  const collocations = [
    ...['a1', 'a2', 'b1', 'b2', 'c1', 'c2'].flatMap((level) =>
      getPhrases('en', `en-grammar-${level}`).filter(
        (phrase) =>
          phrase.type === 'CHUNK' && phrase.id.startsWith('en-englishcue-'),
      ),
    ),
  ]
  assert.equal(collocations.length, 429)
  for (const phrase of collocations) {
    const subjects = assignment.topics[phrase.id]
    assert.ok(subjects?.length, `Missing collocation topic: ${phrase.id}`)
    assert.ok(subjects.every((subject) => subject.length > 0))
    assert.ok(
      subjects.every(
        (subject) => phraseSubjectName(subject, 'vi') !== subject,
      ),
      `Missing Vietnamese topic label: ${phrase.id}`,
    )
  }
  assert.ok(
    assignment.topics[
      'en-englishcue-collocation-62025648eaeac4be6de9'
    ].includes('Food and drink'),
  )
  assert.ok(assignment.topics['en-collocaid-7570'].includes('Academic · verb + object'))
})

test('ColloCaid collocations join CEFR topics with estimated level provenance and translations', async () => {
  await loadLearningContent('en')
  const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
  const allPhrases = levels.flatMap((level) =>
    getPhrases('en', `en-grammar-${level.toLowerCase()}`),
  )
  const phrases = allPhrases.filter((phrase) =>
    phrase.id.startsWith('en-collocaid-'),
  )
  assert.equal(phrases.length, 689)
  assert.equal(phrases.filter((phrase) => phrase.examples?.length).length, 198)
  assert.deepEqual(
    Object.fromEntries(
      levels.map((level) => [
        level,
        phrases.filter((phrase) => phrase.metadata?.level?.level === level).length,
      ]),
    ),
    { A1: 158, A2: 130, B1: 360, B2: 41, C1: 0, C2: 0 },
  )
  assert.ok(
    phrases.every(
      (phrase) =>
        phrase.metadata?.source?.name === 'ColloCaid Sample Data' &&
        phrase.metadata.level?.system === 'CEFR' &&
        phrase.metadata.levelAssignment?.origin === 'generated' &&
        phrase.metadata.levelAssignment?.reviewStatus === 'pending',
    ),
  )
  const generatedByLevel = await Promise.all(
    levels.map(async (level) =>
      (
        await import(`../src/content/phase05-generated/en-grammar-${level.toLowerCase()}.json`, {
          with: { type: 'json' },
        })
      ).default as {
        origin: string
        reviewStatus: string
        phrases: Record<
          string,
          { text: { vi?: string; zh?: string }; examples?: { vi?: string; zh?: string }[] }
        >
      },
    ),
  )
  assert.ok(generatedByLevel.every((file) => file.origin === 'generated'))
  assert.ok(generatedByLevel.every((file) => file.reviewStatus === 'pending'))
  for (const phrase of phrases) {
    const levelIndex = levels.indexOf(phrase.metadata!.level!.level as (typeof levels)[number])
    const translation = generatedByLevel[levelIndex].phrases[phrase.id]
    assert.ok(translation?.text.vi, `Missing Vietnamese collocation: ${phrase.id}`)
    assert.ok(translation?.text.zh, `Missing Chinese sidecar text: ${phrase.id}`)
    assert.equal(translation.examples?.length ?? 0, phrase.examples?.length ?? 0)
    phrase.examples?.forEach((_, index) => {
      assert.ok(translation.examples?.[index]?.vi, `Missing Vietnamese example: ${phrase.id}`)
      assert.ok(translation.examples?.[index]?.zh, `Missing Chinese sidecar example: ${phrase.id}`)
    })
  }
})

test('new grammar explanations remain marked as generated and pending', async () => {
  const { vietnameseGrammar, vietnameseSentence } =
    await import('../src/features/phrases/vietnamese-reference.ts')
  const grammar = vietnameseGrammar(
    'en-englishcue-grammar-3c333e6ad65ab8d6c808',
  )
  assert.ok(grammar?.explanation && grammar.explanationZh)
  assert.equal(grammar?.reviewStatus, 'pending')
  const sentence = vietnameseSentence('My sisters are with their friends.')
  assert.ok(
    sentence?.vi &&
      sentence.zh &&
      sentence.explanationVi &&
      sentence.explanationZh,
  )
  assert.equal(sentence?.reviewStatus, 'pending')
})

test('sentence analysis uses only explicit source links and exact matching examples', async () => {
  const { relatedGrammar } = await import('../src/features/phrases/analysis.ts')
  const sourceLinks = (
    await import('../src/content/phrase-grammar-index.json', {
      with: { type: 'json' },
    })
  ).default as Record<string, string[]>
  const enTopic = 'en-grammar-a1'
  const enGrammar = getGrammar('en', enTopic)
  const en = getPhrases('en', enTopic).find(
    (item) =>
      item.id.startsWith('en-englishcue-example-') &&
      enGrammar.some((lesson) =>
        lesson.examples.some((example) => example.text === item.text),
      ),
  )!
  assert.ok(relatedGrammar(en, enGrammar).length > 0)
  assert.deepEqual(
    relatedGrammar(
      { ...en, text: 'Unrelated text', id: 'en-unknown' },
      enGrammar,
    ),
    [],
  )
  const zhTopic = 'zh-hsk30-2025-1'
  const zh = getPhrases('zh', zhTopic).find(
    (item) => sourceLinks[item.id]?.length,
  )!
  const linked = relatedGrammar(
    zh,
    getGrammar('zh', zhTopic),
    sourceLinks[zh.id],
  )
  assert.ok(linked.some((lesson) => sourceLinks[zh.id].includes(lesson.id)))
  assert.ok(linked.every((lesson) => lesson.topicId === zhTopic))
})

test('source token breakdown and grammar tags reference existing HSK records', async () => {
  const sourceLinks = (
    await import('../src/content/phrase-grammar-index.json', {
      with: { type: 'json' },
    })
  ).default as Record<string, string[]>
  const tokenModules = await Promise.all([
    import('../src/content/phrase-tokens/hsk1.json', {
      with: { type: 'json' },
    }),
    import('../src/content/phrase-tokens/hsk2.json', {
      with: { type: 'json' },
    }),
    import('../src/content/phrase-tokens/hsk3.json', {
      with: { type: 'json' },
    }),
    import('../src/content/phrase-tokens/hsk4.json', {
      with: { type: 'json' },
    }),
    import('../src/content/phrase-tokens/hsk5.json', {
      with: { type: 'json' },
    }),
    import('../src/content/phrase-tokens/hsk6.json', {
      with: { type: 'json' },
    }),
  ])
  let total = 0
  let links = 0
  for (let level = 1; level <= 6; level++) {
    const topic = `zh-hsk30-2025-${level}`
    const phrases = getPhrases('zh', topic)
    const grammarIds = new Set(getGrammar('zh', topic).map((item) => item.id))
    const tokens = tokenModules[level - 1].default as Record<
      string,
      { word: string; pinyin: string; gloss: string }[]
    >
    const sentenceIds = new Set(phrases.map((phrase) => phrase.id))
    for (const [id, words] of Object.entries(tokens)) {
      assert.ok(sentenceIds.has(id))
      assert.ok(words.every((word) => word.word && word.pinyin && word.gloss))
      for (const grammarId of sourceLinks[id] ?? []) {
        assert.ok(grammarIds.has(grammarId))
        links++
      }
      total++
    }
  }
  assert.equal(total, 4354)
  assert.equal(links, 562)
})

test('Phase 5 generated translations cover every source ID and token gloss', async () => {
  for (const language of ['en', 'zh'] as const)
    await loadLearningContent(language)
  let phraseCount = 0
  let grammarCount = 0
  const topics = [
    ...['a1', 'a2', 'b1', 'b2', 'c1', 'c2'].map(
      (level) => ['en', `en-grammar-${level}`] as const,
    ),
    ...Array.from(
      { length: 6 },
      (_, index) => ['zh', `zh-hsk30-2025-${index + 1}`] as const,
    ),
  ]
  for (const [language, topic] of topics) {
    const translations = (
      await import(`../src/content/phase05-generated/${topic}.json`, {
        with: { type: 'json' },
      })
    ).default as {
      origin: string
      reviewStatus: string
      model: { name: string; license: string; url: string }
      phrases: Record<string, { text?: { vi?: string }; example?: { vi?: string } }>
      grammar: Record<
        string,
        { title?: { vi?: string }; explanation?: { vi?: string }; examples?: { text?: { vi?: string } }[] }
      >
    }
    assert.equal(translations.origin, 'generated')
    assert.equal(translations.reviewStatus, 'pending')
    assert.doesNotMatch(
      JSON.stringify(translations),
      /[♪♫]/,
      `Generated translation contains a music glyph: ${topic}`,
    )
    if (language === 'en')
      assert.doesNotMatch(
        JSON.stringify(translations),
        /Một công việc mất một hoặc một\.|Câu hỏi trước đây: đã làm hình thức cơ bản\.|Đừng bao giờ nhận lời\.|Thuyết phục trước danh từ\.|Âm tính: không được\.|Hình thức cơ bản sau những gì\.\.\. đã làm\./i,
        `Known mistranslation returned: ${topic}`,
      )
    assert.equal(translations.model.name, 'OPUS-MT')
    assert.equal(translations.model.license, 'CC-BY-4.0')
    assert.match(translations.model.url, /^https:\/\//)
    for (const phrase of getPhrases(language, topic)) {
      const translated = translations.phrases[phrase.id]
      assert.ok(translated?.text?.vi, `Missing Vietnamese phrase: ${phrase.id}`)
      if (language === 'en') {
        assert.ok(translated.text.zh, `Missing Chinese phrase: ${phrase.id}`)
        if (phrase.meaning.en)
          assert.ok(translated.meaning?.zh, `Missing Chinese meaning: ${phrase.id}`)
      }
      if (phrase.example && phrase.example !== phrase.text) {
        assert.ok(translated.example?.vi, `Missing Vietnamese example: ${phrase.id}`)
        if (language === 'en')
          assert.ok(translated.example.zh, `Missing Chinese example: ${phrase.id}`)
      }
      phraseCount++
    }
    for (const lesson of getGrammar(language, topic)) {
      const translated = translations.grammar[lesson.id]
      assert.ok(translated?.title?.vi, `Missing Vietnamese title: ${lesson.id}`)
      assert.ok(
        translated?.explanation?.vi,
        `Missing Vietnamese explanation: ${lesson.id}`,
      )
      assert.equal(
        translated.examples?.length,
        lesson.examples.length,
        `Example translations are out of sync: ${lesson.id}`,
      )
      lesson.examples.forEach((example, index) => {
        assert.ok(
          translated.examples?.[index]?.text?.vi,
          `Missing Vietnamese grammar example: ${lesson.id} #${index + 1}`,
        )
        if (language === 'en') {
          for (const field of ['text', 'incorrect', 'explanation'] as const)
            if (example[field])
              assert.ok(
                translated.examples?.[index]?.[field]?.zh,
                `Missing Chinese grammar ${field}: ${lesson.id} #${index + 1}`,
              )
        }
      })
      if (language === 'en') {
        assert.ok(translated.title.zh, `Missing Chinese grammar title: ${lesson.id}`)
        assert.ok(
          translated.explanation.zh,
          `Missing Chinese grammar explanation: ${lesson.id}`,
        )
      }
      grammarCount++
    }
  }
  assert.equal(phraseCount, 6498)
  assert.equal(grammarCount, 586)

  let glossCount = 0
  for (let level = 1; level <= 6; level++) {
    const [source, translated] = await Promise.all([
      import(`../src/content/phrase-tokens/hsk${level}.json`, {
        with: { type: 'json' },
      }),
      import(`../src/content/phrase-token-translations/hsk${level}.json`, {
        with: { type: 'json' },
      }),
    ])
    const glosses = translated.default.glosses as Record<string, string>
    assert.equal(translated.default.model.license, 'CC-BY-4.0')
    for (const tokens of Object.values(source.default) as {
      gloss: string
    }[][])
      for (const token of tokens) {
        assert.ok(glosses[token.gloss], `Missing Vietnamese gloss: ${token.gloss}`)
        glossCount++
      }
  }
  assert.equal(glossCount, 23072)
})

test('A1 grammar example explanations use curated Vietnamese', async () => {
  const generated = (
    await import('../src/content/phase05-generated/en-grammar-a1.json', {
      with: { type: 'json' },
    })
  ).default as {
    grammar: Record<string, { examples: { explanation: { vi: string } }[] }>
  }
  const explanations = Object.values(generated.grammar).flatMap((lesson) =>
    lesson.examples.map((example) => example.explanation.vi),
  )

  assert.equal(explanations.length, 165)
  assert.ok(explanations.every((text) => text.trim().length > 0))
  assert.doesNotMatch(
    explanations.join('\n'),
    /thuyết phục trước danh từ|một công việc mất một hoặc một|đi đi\.|đừng bao giờ nhận lời/i,
  )
})
