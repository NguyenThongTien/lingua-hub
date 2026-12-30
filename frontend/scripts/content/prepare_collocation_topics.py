#!/usr/bin/env python3
"""Build collocation topic assignments from licensed source groups and relations."""
import argparse
import hashlib
import json
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--input', default='src/content/sources/englishcue-collocations.json')
parser.add_argument('--collocaid-dir', default='src/content/en/phrases')
parser.add_argument('--apply', action='store_true')
args = parser.parse_args()

data = json.loads(Path(args.input).read_text(encoding='utf-8'))
if data.get('rows') != len(data.get('data', [])):
    raise SystemExit('EnglishCue collocation source row count does not match its data')

topics = {}
for row in data['data']:
    identity = json.dumps(
        [row['level'], row['collocation'], row['meaning'], row['url']],
        ensure_ascii=False,
        separators=(',', ':'),
    )
    item_id = 'en-englishcue-collocation-' + hashlib.sha256(
        identity.encode('utf-8')
    ).hexdigest()[:20]
    group = row.get('group')
    if not isinstance(group, str) or not group.strip():
        raise SystemExit('Source collocation is missing its meaning group')
    if item_id in topics:
        raise SystemExit('Duplicate EnglishCue collocation ID in source')
    topics[item_id] = [group]

relation_groups = {
    'object_of': 'Academic · verb + object',
    'subject_of': 'Academic · subject + verb',
    'modifier': 'Academic · modifier + base',
    'preposition': 'Academic · preposition patterns',
    'ADV ADJ*': 'Academic · adverb + adjective',
    'ADV V*': 'Academic · adverb + verb',
    'V* ADV': 'Academic · verb + adverb',
}
collocaid = []
for collocaid_path in sorted(Path(args.collocaid_dir).glob('collocaid-*.json')):
    collocaid.extend(json.loads(collocaid_path.read_text(encoding='utf-8')))
for item in collocaid:
    relation = item.get('sourceRelation')
    if relation not in relation_groups:
        raise SystemExit(f'Unknown ColloCaid relation: {relation}')
    if item['id'] in topics:
        raise SystemExit(f'Duplicate collocation ID: {item["id"]}')
    topics[item['id']] = [relation_groups[relation]]

result = {
    'version': 1,
    'origin': 'source',
    'reviewStatus': 'pending',
    'method': 'Uses the meaning group supplied by EnglishCue and the syntactic relation supplied by ColloCaid.',
    'sources': [
        {
            'name': data['name'],
            'url': data['source'],
            'license': 'CC-BY-4.0',
            'attribution': data['attribution'],
        },
        {
            'name': 'ColloCaid Sample Data',
            'url': 'https://doi.org/10.6084/m9.figshare.13028207.v2',
            'license': 'CC-BY-4.0',
            'attribution': 'Ana Frankenberg-Garcia, Geraint Rees and Robert Lew.',
        },
    ],
    'topics': topics,
}
out = Path('src/content/phrase-collocation-topics.json')
if args.apply:
    out.write_text(
        json.dumps(result, ensure_ascii=False, sort_keys=True, separators=(',', ':'))
        + '\n',
        encoding='utf-8',
    )
groups = {group for labels in topics.values() for group in labels}
print(
    json.dumps(
        {
            'collocations': len(topics),
            'sourceGroups': len(groups),
            'output': str(out),
            'written': args.apply,
        }
    )
)
