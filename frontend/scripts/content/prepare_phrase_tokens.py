#!/usr/bin/env python3
"""Extract source segmentation and dictionary glosses without creating annotations."""
import argparse
import collections
import json
from pathlib import Path

p = argparse.ArgumentParser()
p.add_argument('--input', required=True)
p.add_argument('--apply', action='store_true')
a = p.parse_args()
levels = collections.defaultdict(dict)
for row in json.loads(Path(a.input).read_text(encoding='utf8')):
    level = row['hsk_level']
    if level not in range(1, 7):
        continue
    tokens = []
    for token in row.get('tokens', []):
        word, pinyin, gloss = token.get('word'), token.get('pinyin'), token.get('gloss_en')
        if not all(isinstance(value, str) and value.strip() for value in (word, pinyin, gloss)):
            raise ValueError('Invalid token')
        tokens.append({'word': word, 'pinyin': pinyin, 'gloss': gloss})
    levels[level]['zh-hsk-example-' + row['id']] = tokens
if a.apply:
    for level, entries in levels.items():
        Path(f'src/content/phrase-tokens/hsk{level}.json').write_text(json.dumps(entries, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')
print(json.dumps({str(level): len(entries) for level, entries in levels.items()}))
