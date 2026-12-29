#!/usr/bin/env python3
"""Attach attributable, unaligned Wiktionary references to pending English entries."""
import argparse
import glob
import hashlib
import json
import os
import tempfile
import unicodedata
from pathlib import Path
from urllib.parse import quote

EXPECTED_SHA256 = 'befa7830b0aeddb6dc7cb4e8ada2ebc936c3f700afe32a87d593f9a213062531'
SOURCE = {
    'name': 'Wiktionary tiếng Việt qua Kaikki',
    'url': 'https://kaikki.org/viwiktionary/Ti%E1%BA%BFng%20Anh/',
    'version': 'viwiktionary dump 2026-12-02; extraction 2026-12-19',
    'license': 'CC-BY-SA-4.0',
    'attribution': 'Wiktionary tiếng Việt contributors; extracted via Kaikki/Wiktextract; grouped by exact headword; see entry URL for contributor history.',
}


def text(value):
    return unicodedata.normalize('NFC', value).strip() if isinstance(value, str) else ''


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--input', required=True)
    parser.add_argument('--apply', action='store_true')
    args = parser.parse_args()
    rawpath = Path(args.input)
    checksum = hashlib.sha256()
    with rawpath.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            checksum.update(block)
    digest = checksum.hexdigest()
    if digest != EXPECTED_SHA256:
        raise ValueError('Unexpected source hash; verify the new dump before use')
    files = sorted(glob.glob('src/content/en/vocabulary/ngsl-12-*.json') + glob.glob('src/content/en/vocabulary/ngsl-gr-10-*.json'))
    if not files:
        raise ValueError('No NGSL files found')
    originals = {name: Path(name).read_bytes() for name in files}
    chunks = {name: json.loads(data) for name, data in originals.items()}
    records = [item for chunk in chunks.values() for item in chunk]
    if len({item['id'] for item in records}) != len(records) or len({item['word'] for item in records}) != len(records):
        raise ValueError('Duplicate ID or exact headword')
    by_word = {item['word']: {'ipa': [], 'senses': []} for item in records}
    seen_senses = {word: set() for word in by_word}
    with rawpath.open(encoding='utf8') as stream:
        for line in stream:
            entry = json.loads(line)
            word = entry.get('word')
            if word not in by_word or entry.get('lang_code') != 'en':
                continue
            target = by_word[word]
            for sound in entry.get('sounds', []):
                ipa = text(sound.get('ipa')) if isinstance(sound, dict) else ''
                if ipa and ipa not in target['ipa']:
                    target['ipa'].append(ipa)
            pos = text(entry.get('pos')) or 'unknown'
            for sense in entry.get('senses', []):
                if not isinstance(sense, dict) or set(sense.get('tags', [])) & {'form-of', 'alt-of', 'inflection'}:
                    continue
                sense_id = text(sense.get('id'))
                glosses = list(dict.fromkeys(filter(None, (text(x) for x in sense.get('glosses', [])))))
                if not sense_id or not glosses or sense_id in seen_senses[word]:
                    continue
                examples = []
                seen_examples = set()
                for example in sense.get('examples', []):
                    if not isinstance(example, dict):
                        continue
                    pair = (text(example.get('text')), text(example.get('translation')))
                    if all(pair) and pair not in seen_examples:
                        examples.append({'text': pair[0], 'translation': pair[1]})
                        seen_examples.add(pair)
                target['senses'].append({'id': sense_id, 'partOfSpeech': pos, 'glosses': glosses, 'examples': examples})
                seen_senses[word].add(sense_id)
    counts = {'records': len(records), 'withReference': 0, 'withVietnameseSenses': 0, 'withIPA': 0, 'withExamples': 0, 'withoutReference': 0, 'unchangedIds': True}
    for item in records:
        if item.get('metadata', {}).get('reviewStatus') != 'pending':
            raise ValueError(f"Refusing to modify reviewed/unmarked item: {item['id']}")
        reference = by_word[item['word']]
        if not reference['ipa'] and not reference['senses']:
            counts['withoutReference'] += 1
            continue
        value = {'source': SOURCE, 'entryUrl': 'https://vi.wiktionary.org/wiki/' + quote(item['word'].replace(' ', '_'), safe=''), **reference}
        if 'dictionaryReference' in item and item['dictionaryReference'] != value:
            raise ValueError(f"Refusing to overwrite existing reference: {item['id']}")
        item['dictionaryReference'] = value
        counts['withReference'] += 1
        counts['withIPA'] += bool(reference['ipa'])
        counts['withVietnameseSenses'] += bool(reference['senses'])
        counts['withExamples'] += any(sense['examples'] for sense in reference['senses'])
    if args.apply:
        staged = {}
        try:
            for name, chunk in chunks.items():
                if Path(name).read_bytes() != originals[name]:
                    raise ValueError(f'File changed during preparation: {name}')
                with tempfile.NamedTemporaryFile('w', encoding='utf8', dir=str(Path(name).parent), prefix='.wiktionary-', delete=False) as stream:
                    json.dump(chunk, stream, ensure_ascii=False, indent=2)
                    stream.write('\n')
                    staged[name] = stream.name
            for name, temp in staged.items():
                os.replace(temp, name)
            staged.clear()
        finally:
            for temp in staged.values():
                if os.path.exists(temp):
                    os.unlink(temp)
    print(json.dumps({'mode': 'apply' if args.apply else 'dry-run', 'sourceSha256': digest, **counts}, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
