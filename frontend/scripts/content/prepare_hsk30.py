#!/usr/bin/env python3
"""Prepare HSK 3.0 2025 entries; dry-run by default, never overwrite output."""
import argparse
import collections
import hashlib
import json
import re
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--input-dir', required=True)
parser.add_argument('--cvdict', required=True)
parser.add_argument('--apply', action='store_true')
parser.add_argument('--advanced', action='store_true', help='Prepare grouped HSK 7–9 only')
args = parser.parse_args()
root = Path(args.input_dir)
source = {'name': 'HSK 3.0 (2025) · CC-CEDICT · CVDICT', 'url': 'https://chinese-typing-practice.com/data/', 'version': 'HSK 2025; downloaded 2026-12-30', 'license': 'CC-BY-SA-4.0', 'attribution': 'HSK data: chinese-typing-practice.com/data/ (CC BY 4.0); English: CC-CEDICT contributors (CC BY-SA 4.0); Vietnamese: CVDICT by Phong Phan (CC BY-SA 4.0), AI-assisted and pending review; https://github.com/ph0ngp/CVDICT'}
normalize = lambda text: re.sub(r'\s+', '', text.lower().replace('u:', 'v').replace('ü', 'v'))
cvdict = collections.defaultdict(list)
for line in Path(args.cvdict).read_text(encoding='utf-8').splitlines():
    match = re.match(r'^(\S+) (\S+) \[([^]]+)\] /(.+)/$', line)
    if match:
        traditional, simplified, reading, meanings = match.groups()
        cvdict[(simplified, normalize(reading))].append((traditional, meanings.split('/')))
counts = collections.Counter()
outputs = {}
for level in (['7-9'] if args.advanced else range(1, 7)):
    data = json.loads((root / f'lingua-hsk30-{level}.json').read_text())
    if data['level'] != (7 if level == '7-9' else level) or data['count'] != len(data['items']):
        raise ValueError('Invalid HSK dataset')
    records = []
    for entry in data['items']:
        readings = entry['official_definitions'] or entry['full_definitions']
        unique = {}
        for reading in readings:
            numeric = reading.get('pinyin_num', '')
            pinyin = reading.get('pinyin', '')
            if numeric and pinyin:
                unique.setdefault(normalize(numeric), pinyin)
        if not unique:
            counts['missing_reading'] += 1
            unique[''] = None
        for numeric, pinyin in unique.items():
            matches = cvdict.get((entry['word'], numeric), [])
            vi = list(dict.fromkeys(m.strip() for _, values in matches for m in values if m.strip()))
            en = list(dict.fromkeys(m.strip() for definition in entry['full_definitions'] if normalize(definition.get('pinyin_num', '')) == numeric for m in definition['meanings'] if m.strip()))
            identity = hashlib.sha256(numeric.encode()).hexdigest()[:12]
            record = {'id': f"zh-hsk30-2025-{entry['id']:05d}-{identity}", 'language':'zh', 'word':entry['word'], 'simplified':entry['word'], 'topicIds':[f'zh-hsk30-2025-{level}'], 'metadata':{'source':source, 'origin':'source', 'reviewStatus':'pending', 'level':{'system':'HSK', 'version':'3.0', 'level':level}}}
            if pinyin: record['pinyin'] = [pinyin]
            meanings = {}
            if vi: meanings['vi'] = vi
            if en: meanings['en'] = en
            if meanings: record['meanings'] = meanings
            traditional = set(t for t, _ in matches)
            if len(traditional) == 1: record['traditional'] = next(iter(traditional))
            counts['records'] += 1
            counts['with_vi'] += bool(vi)
            counts['with_en'] += bool(en)
            records.append(record)
    for i in range(0, len(records), 150):
        outputs[Path(f'src/content/zh/vocabulary/hsk30-2025-{level}-part-{i//150+1:04d}.json')] = json.dumps(records[i:i+150], ensure_ascii=False, indent=2) + '\n'
    counts[f'level_{level}'] = len(records)
if args.apply:
    if any(path.exists() for path in outputs):
        raise SystemExit('Refusing to overwrite published HSK chunks')
    for path, content in outputs.items():
        path.write_text(content, encoding='utf-8')
print(json.dumps(counts, ensure_ascii=False, indent=2))
