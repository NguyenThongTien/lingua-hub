#!/usr/bin/env python3
"""Index source-provided sentence/grammar tags within each loaded HSK topic."""
import argparse
import glob
import json
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--sentences', required=True)
parser.add_argument('--apply', action='store_true')
args = parser.parse_args()
known = {entry['id'] for path in glob.glob('src/content/zh/grammar/hsk-2021-*.json') for entry in json.loads(Path(path).read_text(encoding='utf-8'))}
result = {}
for row in json.loads(Path(args.sentences).read_text(encoding='utf-8')):
    level = row['hsk_level']
    if level not in range(1, 7):
        continue
    ids = ['zh-hsk-grammar-2021-' + tag for tag in row.get('grammar_tags', []) if tag.startswith(str(level) + '-') and 'zh-hsk-grammar-2021-' + tag in known]
    if ids:
        result['zh-hsk-example-' + row['id']] = list(dict.fromkeys(ids))
if args.apply:
    Path('src/content/phrase-grammar-index.json').write_text(json.dumps(result, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n', encoding='utf-8')
print(json.dumps({'sentences': len(result), 'links': sum(map(len, result.values()))}))
