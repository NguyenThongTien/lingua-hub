#!/usr/bin/env python3
"""Apply the attributed Wordecks CEFR-style grouping to exact NGSL headwords."""
import argparse
import csv
import json
from pathlib import Path


LEVEL_SOURCE = {
    "name": "Wordecks NGSL Level Assignment",
    "url": "https://wordecks.app/ngsl/",
    "version": "2026-10-21",
    "license": "CC-BY-SA-4.0",
    "attribution": (
        "New General Service List 1.2 by Charles Browne, Brent Culligan and "
        "Joseph Phillips; CEFR-style groupings by Wordecks, reused under "
        "CC BY-SA 4.0."
    ),
}
METHOD = (
    "Exact case-insensitive NGSL headword mapping to Wordecks CEFR-style "
    "levels; not an official CEFR assessment; pending editorial review."
)
VALID_LEVELS = {"A1", "A2", "B1", "B2", "C1"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--levels", type=Path, required=True)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    with args.levels.open(encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream)
        if reader.fieldnames != ["word", "level", "order_in_app", "ngsl_rank"]:
            raise SystemExit("Unexpected Wordecks NGSL level CSV columns")
        assignments = {}
        for row in reader:
            word = row["word"].strip().casefold()
            level = row["level"].strip()
            if not word or level not in VALID_LEVELS or word in assignments:
                raise SystemExit(f"Invalid or duplicate level assignment: {row}")
            assignments[word] = level

    changed = 0
    matched = 0
    for path in sorted(Path("src/content/en/vocabulary").glob("*.json")):
        items = json.loads(path.read_text(encoding="utf-8"))
        dirty = False
        for item in items:
            level = assignments.get(item["word"].strip().casefold())
            if level is None:
                continue
            matched += 1
            item_changed = False
            metadata = item.setdefault("metadata", {})
            old_level = metadata.get("level", {}).get("system")
            if old_level not in (None, "unclassified", "CEFR"):
                raise SystemExit(f"Conflicting level for {item['id']}: {old_level}")
            current = metadata.get("level", {})
            if current.get("system") != "CEFR" or current.get("level") != level:
                metadata["level"] = {"system": "CEFR", "level": level}
                item_changed = True
            assignment = {
                "origin": "generated",
                "reviewStatus": "pending",
                "method": METHOD,
                "source": LEVEL_SOURCE,
            }
            if metadata.get("levelAssignment") != assignment:
                metadata["levelAssignment"] = assignment
                item_changed = True
            if item_changed:
                changed += 1
                dirty = True
        if dirty and args.apply:
            path.write_text(
                json.dumps(items, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )

    if matched != 2809:
        raise SystemExit(f"Expected 2809 exact headword matches, found {matched}")
    print(
        json.dumps(
            {"matched": matched, "recordsToUpdate": changed, "written": args.apply},
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
