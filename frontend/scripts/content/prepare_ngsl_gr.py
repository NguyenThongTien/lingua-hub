#!/usr/bin/env python3
"""Prepare the official NGSL-GR list without duplicating existing headwords."""
import argparse
import csv
import glob
import hashlib
import json
import unicodedata
from pathlib import Path


def key(value):
    return unicodedata.normalize('NFC', value).strip().casefold()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--input', required=True)
    parser.add_argument('--output', required=True)
    args = parser.parse_args()
    with open(args.input, encoding='utf-8-sig', newline='') as stream:
        reader = csv.DictReader(stream)
        if reader.fieldnames != ['WordID', 'Word']:
            raise ValueError('Unexpected NGSL-GR header')
        rows = list(reader)
    if len(rows) != 5050 or any(not row['WordID'].isdigit() or not row['Word'].strip() for row in rows):
        raise ValueError('Unexpected NGSL-GR rows')
    if len({key(row['Word']) for row in rows}) != len(rows):
        raise ValueError('Duplicate NGSL-GR headwords')
    existing = set()
    for name in glob.glob('src/content/en/vocabulary/**/*.json', recursive=True):
        for item in json.loads(Path(name).read_text(encoding='utf8')):
            if not item.get('id', '').startswith('en-ngsl-gr-10-'):
                existing.add(key(item['word']))
    selected = [{'word': row['Word'].strip(), 'frequencyRank': int(row['WordID']), 'frequencyRankKind': 'source-order'} for row in rows if key(row['Word']) not in existing]
    Path(args.output).write_text(json.dumps(selected, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(json.dumps({'sourceSha256': hashlib.sha256(Path(args.input).read_bytes()).hexdigest(), 'sourceRows': len(rows), 'excludedExisting': len(rows) - len(selected), 'prepared': len(selected)}, indent=2))


if __name__ == '__main__':
    main()
