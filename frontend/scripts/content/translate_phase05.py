#!/usr/bin/env python3
"""Generate pending, reviewable translations offline; never alter released content.

Requires CTranslate2, SentencePiece and local Argos/OPUS model packages.
Dry run by default. Use --apply only when the generated output directory is empty.
"""
import argparse, collections, glob, hashlib, json, re
from pathlib import Path

p = argparse.ArgumentParser()
p.add_argument('--model-dir', required=True)
p.add_argument('--cache', required=True)
p.add_argument('--apply', action='store_true')
p.add_argument('--append-missing', action='store_true', help='Add only IDs absent from existing generated files')
a = p.parse_args()
root = Path(a.model_dir)
paths = {'en_vi': root / 'translate-en_vi-1_9', 'en_zh': root / 'translate-en_zh-1_9', 'zh_en': root / 'translate-zh_en-1_9'}
for path in paths.values():
    if not (path / 'model' / 'model.bin').exists() or not (path / 'sentencepiece.model').exists():
        raise SystemExit('Missing offline translation model: ' + str(path))
try:
    import ctranslate2
    import sentencepiece as sentencepiece
except ImportError as e:
    raise SystemExit('Install ctranslate2 and sentencepiece in an isolated Python environment') from e

output = collections.defaultdict(lambda: {'phrases': {}, 'grammar': {}})
jobs = collections.defaultdict(list)
pivot = []
counts = collections.Counter()
existing = {}
if a.append_missing:
    for filename in glob.glob('src/content/phase05-generated/*.json'):
        data = json.loads(Path(filename).read_text(encoding='utf-8'))
        if data.get('version') != 1 or data.get('origin') != 'generated' or data.get('reviewStatus') != 'pending':
            raise SystemExit('Unexpected translation file metadata: ' + filename)
        existing[Path(filename).stem] = data


def register(pair, text, destination, key):
    if isinstance(text, str) and text.strip():
        jobs[(pair, text)].append((destination, key))

def translate_en(text, dest, keys=('vi', 'zh')):
    for lang in keys:
        register('en_' + lang, text, dest, lang)

def trans_zh(text, existing_en, dest, include_zh=False):
    if include_zh:
        dest['zh'] = text
    if existing_en:
        register('en_vi', existing_en, dest, 'vi')
    elif isinstance(text, str) and text.strip():
        tmp = {}
        register('zh_en', text, tmp, 'en')
        pivot.append((tmp, dest))

def load_files(pattern):
    for path in sorted(glob.glob(pattern)):
        for item in json.loads(Path(path).read_text(encoding='utf-8')):
            yield item

for lang in ('en', 'zh'):
    for item in load_files('src/content/' + lang + '/phrases/*.json'):
        if not item['id'].startswith(('en-englishcue-', 'en-collocaid-', 'zh-hsk-example-')):
            continue
        if item['id'] in existing.get(item['topicId'], {}).get('phrases', {}):
            continue
        entry = {'text': {}, 'meaning': {}, 'example': {}}
        output[item['topicId']]['phrases'][item['id']] = entry
        if lang == 'en':
            translate_en(item['text'], entry['text'])
            translate_en(item.get('meaning', {}).get('en'), entry['meaning'])
            if item.get('examples'):
                entry['examples'] = []
                for source_example in item['examples']:
                    translated_example = {}
                    translate_en(source_example, translated_example)
                    entry['examples'].append(translated_example)
            elif item.get('example') and item['example'] != item['text']:
                translate_en(item['example'], entry['example'])
        else:
            trans_zh(item['text'], item.get('meaning', {}).get('en'), entry['text'])
        counts['phrases'] += 1
    for item in load_files('src/content/' + lang + '/grammar/*.json'):
        if not item['id'].startswith(('en-englishcue-grammar-', 'zh-hsk-grammar-2021-')):
            continue
        if item['id'] in existing.get(item['topicId'], {}).get('grammar', {}):
            continue
        entry = {'title': {}, 'explanation': {}, 'examples': []}
        output[item['topicId']]['grammar'][item['id']] = entry
        if lang == 'en':
            translate_en(item['title'].get('en'), entry['title'])
            translate_en(item['explanation'].get('en'), entry['explanation'])
        else:
            trans_zh(item['title'].get('zh'), item['title'].get('en'), entry['title'])
            trans_zh(item['explanation'].get('zh'), item['explanation'].get('en'), entry['explanation'])
        for example in item['examples']:
            ex = {'text': {}, 'incorrect': {}, 'explanation': {}}
            entry['examples'].append(ex)
            if lang == 'en':
                translate_en(example.get('text'), ex['text'])
                translate_en(example.get('incorrect'), ex['incorrect'])
                translate_en(example.get('explanation'), ex['explanation'])
            else:
                trans_zh(example.get('text'), example.get('translation', {}).get('en'), ex['text'])
        counts['grammar'] += 1

cache_path = Path(a.cache)
cache = json.loads(cache_path.read_text(encoding='utf-8')) if cache_path.exists() else {}
models = {}
def model(pair):
    if pair not in models:
        path = paths[pair]
        models[pair] = (ctranslate2.Translator(str(path / 'model'), intra_threads=4, inter_threads=1), sentencepiece.SentencePieceProcessor(model_file=str(path / 'sentencepiece.model')))
    return models[pair]
def cache_key(pair, text):
    return pair + ':' + hashlib.sha256(text.encode('utf-8')).hexdigest()
def process(pair):
    requested = [(key, bindings) for key, bindings in jobs.items() if key[0] == pair]
    missing = [(key, bindings) for key, bindings in requested if cache_key(*key) not in cache]
    if missing:
        translator, tokenizer = model(pair)
        for start in range(0, len(missing), 100):
            batch = missing[start:start + 100]
            tokens = [tokenizer.encode(key[1], out_type=str) + ['</s>'] for key, _ in batch]
            results = translator.translate_batch(tokens, beam_size=4, max_batch_size=32, max_decoding_length=256)
            for (key, _), result in zip(batch, results):
                text = ''.join(result.hypotheses[0]).replace('▁', ' ').strip()
                if text and '<unk>' not in text:
                    cache[cache_key(*key)] = text
            cache_path.write_text(json.dumps(cache, ensure_ascii=False), encoding='utf-8')
            print(pair, min(start + len(batch), len(missing)), '/', len(missing), flush=True)
    for key, bindings in requested:
        value = cache.get(cache_key(*key))
        if value:
            for dest, field in bindings:
                dest[field] = value

print(json.dumps({'items': counts, 'unique_tasks_initial': len(jobs), 'pivot_tasks': len(pivot)}), flush=True)
if not a.apply:
    raise SystemExit(0)
for pair in ('zh_en',):
    process(pair)
for tmp, dest in pivot:
    if tmp.get('en'):
        dest['en'] = tmp['en']
        register('en_vi', tmp['en'], dest, 'vi')
for pair in ('en_vi', 'en_zh'):
    process(pair)
# Two pattern-like source entries are rejected by OPUS due to unknown symbols.
# Preserve their exact syntax while providing separately reviewed-later references.
if 'zh-hsk30-2025-3' in output:
    grammar = output['zh-hsk30-2025-3']['grammar']
    if 'zh-hsk-grammar-2021-3-38' in grammar:
        grammar['zh-hsk-grammar-2021-3-38']['explanation']['vi'] = 'Ngoài … ra, … còn/cũng/đều …'
    if 'zh-hsk-grammar-2021-3-76' in grammar:
        example = grammar['zh-hsk-grammar-2021-3-76']['examples'][0]['text']
        example['vi'] = 'Câu hỏi tu từ 1: Chẳng phải … sao? / Lẽ nào … sao?'
        example['en'] = 'Rhetorical question 1: Is it not …? / Could it be that …?'
target = Path('src/content/phase05-generated')
target.mkdir(parents=True, exist_ok=True)
files = {target / (topic + '.json'): {'version': 1, 'origin': 'generated', 'reviewStatus': 'pending', 'method': 'OPUS-MT via Argos Translate; Chinese-to-Vietnamese translations use the English source or pivot', 'model': {'name': 'OPUS-MT', 'authors': ['Jörg Tiedemann', 'Santhosh Thottingal'], 'license': 'CC-BY-4.0', 'url': 'https://github.com/Helsinki-NLP/OPUS-MT'}, **data} for topic, data in output.items()}
if any(path.exists() for path in files) and not a.append_missing:
    raise SystemExit('Refusing to overwrite generated translation files')
for path, data in files.items():
    old = existing.get(path.stem)
    if old:
        for group in ('phrases', 'grammar'):
            if set(old[group]).intersection(data[group]):
                raise SystemExit('Refusing to overwrite existing translation IDs')
            old[group].update(data[group])
        data = old
    temporary = path.with_suffix('.json.tmp')
    temporary.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    temporary.replace(path)
print(json.dumps({'written': len(files), 'items': counts, 'cache_entries': len(cache)}), flush=True)
