#!/usr/bin/env python3
"""Preserve source grammar points without inventing absent examples."""
import argparse, collections, glob, json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--grammar',required=True);p.add_argument('--grammar-en',required=True);p.add_argument('--apply',action='store_true');a=p.parse_args()
existing={x['id'] for f in glob.glob('src/content/zh/grammar/hsk-2021-*.json') for x in json.loads(Path(f).read_text(encoding='utf8'))}
sample=json.loads(Path('src/content/zh/grammar/hsk-2021-1.json').read_text(encoding='utf8'))[0]
points=json.loads(Path(a.grammar).read_text(encoding='utf8'));eng=json.loads(Path(a.grammar_en).read_text(encoding='utf8'));levels=collections.defaultdict(list)
for pt in points:
 id='zh-hsk-grammar-2021-'+pt['id']
 if id in existing:continue
 level=pt['level'];labels=eng.get('points',{}).get(pt['id'],{})
 title={'zh':pt['label']};explanation={'zh':pt.get('label_full') or pt['label']}
 if labels.get('label'):title['en']=labels['label']
 if labels.get('full'):explanation['en']=labels['full']
 metadata=dict(sample['metadata']);metadata['level']={'system':'HSK','version':'3.0','level':level}
 levels[level].append({'id':id,'language':'zh','topicId':f'zh-hsk30-2025-{level}','title':title,'explanation':explanation,'examples':[],'phraseIds':[],'metadata':metadata})
files={Path(f'src/content/zh/grammar/hsk-2021-extra-{level}.json'):json.dumps(items,ensure_ascii=False,indent=2)+'\n' for level,items in levels.items()}
if a.apply:
 if any(path.exists() for path in files):raise SystemExit('Refusing to overwrite existing files')
 for path,text in files.items():path.write_text(text,encoding='utf8')
print(json.dumps({'count':sum(map(len,levels.values())),'levels':{k:len(v) for k,v in levels.items()}}))
