#!/usr/bin/env python3
"""Import unique ColloCaid rows into estimated CEFR topic bands."""
import argparse
import hashlib
import json
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--input', default='src/content/sources/collocaid-sample-2021.zip')
parser.add_argument('--apply', action='store_true')
args = parser.parse_args()
level_source = json.loads(
    Path('src/content/sources/collocaid-base-levels.json').read_text(encoding='utf-8')
)
base_levels = level_source['levels']

ns = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
with zipfile.ZipFile(args.input) as archive:
    book_name = next(
        name for name in archive.namelist()
        if 'LexuicalDatabaseSample' in name and name.endswith('.xlsx')
    )
    with zipfile.ZipFile(__import__('io').BytesIO(archive.read(book_name))) as book:
        shared = [
            ''.join(node.text or '' for node in item.findall('.//m:t', ns))
            for item in ET.fromstring(book.read('xl/sharedStrings.xml')).findall('m:si', ns)
        ]
        sheet = ET.fromstring(book.read('xl/worksheets/sheet1.xml'))

records = []
seen_source_ids = {}
duplicates = 0
for row in sheet.findall('.//m:sheetData/m:row', ns)[1:]:
    cells = {}
    for cell in row.findall('m:c', ns):
        value = cell.find('m:v', ns)
        raw = value.text if value is not None else ''
        if cell.get('t') == 's' and raw:
            raw = shared[int(raw)]
        column = re.match(r'[A-Z]+', cell.get('r', '')).group()
        cells[column] = raw
    source_id = cells.get('A', '').strip()
    if not source_id:
        continue
    if source_id in seen_source_ids:
        if cells != seen_source_ids[source_id]:
            raise SystemExit(f'Conflicting duplicate ColloCaid source ID: {source_id}')
        duplicates += 1
        continue
    seen_source_ids[source_id] = cells
    base = cells.get('B', '').strip()
    collocate = cells.get('F', '').strip()
    relation = cells.get('E', '').strip()
    level = base_levels.get(base.lower())
    if level not in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2'):
        raise SystemExit(f'Missing estimated CEFR level for ColloCaid base: {base}')
    match = re.sub(r'_x[0-9A-Fa-f]{4}_', ' ', cells.get('H', '')).strip()
    match = ' '.join(match.split())
    if match:
        phrase = match
    elif relation in ('subject_of', 'preposition', 'V* ADV'):
        phrase = f'{base} {collocate}'
    else:
        phrase = f'{collocate} {base}'
    phrase = ' '.join(phrase.split())
    if not source_id or not base or not collocate or not relation or not phrase:
        raise SystemExit(f'Incomplete ColloCaid row: {source_id}')
    examples = [cells.get(column, '').strip() for column in 'KLM']
    examples = [example for example in examples if example]
    sense = cells.get('C', '').strip()
    item = {
        'id': f'en-collocaid-{source_id}',
        'language': 'en',
        'topicId': f'en-grammar-{level.lower()}',
        'type': 'CHUNK',
        'text': phrase,
        'meaning': {'en': sense} if sense else {},
        'vocabularyIds': [],
        'examples': examples,
        'sourceRelation': relation,
        'sourceBase': base,
        'sourceId': source_id,
        'metadata': {
            'source': {
                'name': 'ColloCaid Sample Data',
                'url': 'https://doi.org/10.6084/m9.figshare.13028207.v2',
                'version': 'ColloCaid Lexical Data 1.0; sample dated 2021-03-05',
                'license': 'CC-BY-4.0',
                'attribution': 'Ana Frankenberg-Garcia, Geraint Rees and Robert Lew, ColloCaid Sample Data, Figshare, https://doi.org/10.6084/m9.figshare.13028207.v2; CC BY 4.0. Examples adapted from expert academic writing corpora.',
            },
            'origin': 'source',
            'reviewStatus': 'pending',
            'level': {'system': 'CEFR', 'level': level},
            'levelAssignment': {
                'origin': 'generated',
                'reviewStatus': 'pending',
                'method': level_source['method'],
                'source': {
                    'name': level_source['name'],
                    'url': level_source['url'],
                    'version': level_source['version'],
                    'license': level_source['license'],
                    'attribution': level_source['attribution'],
                },
            },
        },
    }
    records.append(item)

outputs = {}
for level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2'):
    level_records = [item for item in records if item['metadata']['level']['level'] == level]
    if not level_records:
        continue
    out = Path(f'src/content/en/phrases/collocaid-{level.lower()}.json')
    if args.apply:
        out.write_text(json.dumps(level_records, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    outputs[level] = len(level_records)
if args.apply:
    legacy_out = Path('src/content/en/phrases/collocaid-academic.json')
    if legacy_out.exists():
        legacy_out.unlink()
print(json.dumps({'uniqueRows': len(records), 'duplicateSourceRowsSkipped': duplicates, 'examples': sum(bool(item['examples']) for item in records), 'levels': outputs, 'written': args.apply}))
