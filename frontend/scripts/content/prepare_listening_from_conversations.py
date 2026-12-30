#!/usr/bin/env python3
"""Prepare TTS lessons by reusing in-project Phase 06 conversations.

Dry-run is the default. Use --apply to append missing lessons and synchronize
still-pending generated lessons with their source conversation. No audio is
recorded or downloaded; browser/device TTS remains runtime-only.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path('src/content')
LOCALES = ('vi', 'en', 'zh')


def read(path: Path):
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else []


def build_item(conversation: dict) -> dict:
    lines = conversation['lines']
    item = {
        'id': f"{conversation['id']}-listening",
        'language': conversation['language'],
        'topicId': conversation['topicId'],
        'sourceConversationId': conversation['id'],
        'title': conversation['title'],
        'transcript': '\n'.join(line['text'] for line in lines),
        'translation': {
            locale: '\n'.join(line['translation'][locale] for line in lines)
            for locale in LOCALES
        },
        'metadata': {
            'origin': 'generated',
            'reviewStatus': 'pending',
        },
    }
    if conversation.get('category'):
        item['category'] = conversation['category']
    if conversation.get('metadata', {}).get('level'):
        item['metadata']['level'] = conversation['metadata']['level']
    return item


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true', help='append missing lessons and sync pending generated lessons')
    args = parser.parse_args()

    pending_additions: dict[Path, list[dict]] = {}
    pending_updates: dict[Path, list[dict]] = {}
    existing_sources: dict[str, tuple[Path, dict]] = {}
    existing_ids: set[str] = set()
    listening_files = sorted((ROOT / 'en/listening').glob('*.json')) + sorted((ROOT / 'zh/listening').glob('*.json'))
    for path in listening_files:
        for item in read(path):
            existing_ids.add(item['id'])
            if item.get('sourceConversationId'):
                existing_sources[item['sourceConversationId']] = (path, item)

    conversation_files = sorted((ROOT / 'en/conversations').glob('*.json')) + sorted((ROOT / 'zh/conversations').glob('*.json'))
    for path in conversation_files:
        for conversation in read(path):
            if '-phase06-' not in conversation.get('id', ''):
                continue
            generated = build_item(conversation)
            existing = existing_sources.get(conversation['id'])
            if existing:
                existing_path, existing_item = existing
                if (
                    existing_item.get('metadata', {}).get('reviewStatus') == 'pending'
                    and existing_item != generated
                ):
                    pending_updates.setdefault(existing_path, []).append(generated)
                continue
            if generated['id'] in existing_ids:
                raise SystemExit(f"Refusing to overwrite existing listening ID: {generated['id']}")
            target = ROOT / conversation['language'] / 'listening' / f"{conversation['topicId']}.json"
            pending_additions.setdefault(target, []).append(generated)

    add_count = sum(map(len, pending_additions.values()))
    update_count = sum(map(len, pending_updates.values()))
    print(f'{add_count} listening lessons to add; {update_count} pending lessons to synchronize')
    for path, items in sorted(pending_additions.items()):
        print(f'  {path}: +{len(items)}')
    for path, items in sorted(pending_updates.items()):
        print(f'  {path}: ~{len(items)}')
    if not args.apply or (not pending_additions and not pending_updates):
        return

    for path in sorted(set(pending_additions) | set(pending_updates)):
        current = read(path)
        replacements = {
            item['id']: item for item in pending_updates.get(path, [])
        }
        current = [replacements.get(item['id'], item) for item in current]
        current.extend(pending_additions.get(path, []))
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(current, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print('Applied listening lesson updates; source IDs and review status were preserved.')


if __name__ == '__main__':
    main()
