#!/usr/bin/env python3
"""Prepare the official NGSL 1.2 definitions and rank files for data:import."""
import argparse
import csv
import glob
import hashlib
import json
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def key(value):
    return unicodedata.normalize("NFC", value).strip().casefold()


def sha256(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def extract_xlsx(path):
    with zipfile.ZipFile(path) as z:
        shared = ["".join(item.itertext()) for item in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", NS)]
        xml = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
        rows = []
        for row in xml.findall(".//m:sheetData/m:row", NS):
            cells = {}
            for cell in row.findall("m:c", NS):
                ref = cell.attrib["r"].rstrip("0123456789")
                value = cell.find("m:v", NS)
                if cell.attrib.get("t") != "s" or value is None:
                    raise ValueError(f"Unexpected cell format: {cell.attrib.get('r')}")
                cells[ref] = shared[int(value.text)]
            rows.append((cells.get("A", "").strip(), cells.get("B", "").strip()))
    if not rows or rows[0] != ("Word", "Definitons"):
        raise ValueError("Unexpected NGSL definitions header")
    if len(rows) != 2810 or any(not word or not definition for word, definition in rows[1:]):
        raise ValueError("Unexpected NGSL definitions row count or empty field")
    if len({key(word) for word, _ in rows[1:]}) != len(rows) - 1:
        raise ValueError("Duplicate NGSL headwords")
    return rows[1:]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--definitions", required=True)
    parser.add_argument("--stats", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    rows = extract_xlsx(args.definitions)
    with open(args.stats, encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        if reader.fieldnames != ["Lemma", "SFI Rank", "SFI", "Adjusted Frequency per Million (U)"]:
            raise ValueError("Unexpected NGSL statistics header")
        stats = list(reader)
    if len(stats) != 2809 or any(not row["SFI Rank"].isdigit() for row in stats):
        raise ValueError("Unexpected NGSL statistics")
    ranks = {key(row["Lemma"]): int(row["SFI Rank"]) for row in stats}
    if len(ranks) != len(stats):
        raise ValueError("Duplicate statistics headwords")
    existing = set()
    for name in glob.glob("src/content/en/vocabulary/**/*.json", recursive=True):
        with open(name, encoding="utf8") as stream:
            for item in json.load(stream):
                if not item.get("id", "").startswith("en-ngsl-12-"):
                    existing.add(key(item["word"]))
    records, skipped, no_rank = [], [], []
    for word, definition in rows:
        if key(word) in existing:
            skipped.append(word)
            continue
        item = {"word": word, "meaning_en": definition}
        if key(word) in ranks:
            item["frequencyRank"] = ranks[key(word)]
        else:
            no_rank.append(word)
        records.append(item)
    records.sort(key=lambda item: (item.get("frequencyRank", 999999), key(item["word"])))
    Path(args.output).write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print(json.dumps({"definitionsSha256": sha256(args.definitions), "statsSha256": sha256(args.stats), "sourceRows": len(rows), "excludedExisting": skipped, "noExactRankMatch": no_rank, "prepared": len(records)}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
