#!/usr/bin/env python3
"""Prepare EnglishCue grammar examples. Dry run unless --apply is given."""
import argparse, collections, hashlib, json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--input',required=True);p.add_argument('--apply',action='store_true');args=p.parse_args()
data=json.loads(Path(args.input).read_text(encoding='utf8'))
if data['rows']!=len(data['data']):raise ValueError('Invalid row count')
groups=collections.defaultdict(list)
for row in data['data']:
 if row['level'] not in ('A1','A2','B1','B2','C1','C2') or not all(row.get(k) for k in ('topic','lesson','wrong','right','why','url')):raise ValueError('Invalid source row')
 groups[(row['level'],row['url'])].append(row)
levels=collections.defaultdict(list)
for (level,url),rows in sorted(groups.items()):
 first=rows[0]
 if any(row['lesson']!=first['lesson'] or row['topic']!=first['topic'] for row in rows):raise ValueError('Conflicting lesson metadata')
 lesson={'id':'en-englishcue-grammar-'+hashlib.sha256(url.encode()).hexdigest()[:20], 'language':'en','topicId':'en-grammar-'+level.lower(),'title':{'en':first['lesson']},'explanation':{'en':first['topic']},'examples':[{'text':r['right'],'incorrect':r['wrong'],'explanation':r['why']} for r in rows], 'phraseIds':[], 'metadata':{'source':{'name':'EnglishCue','url':url,'version':'2026-12-10','license':'CC-BY-4.0','attribution':'EnglishCue, English grammar mistakes by CEFR level dataset, https://englishcue.app/datasets/english-grammar-mistakes-by-cefr-level; adapted under CC BY 4.0'},'origin':'source','reviewStatus':'pending','level':{'system':'CEFR','level':level}}}
 levels[level].append(lesson)
files={Path(f'src/content/en/grammar/englishcue-{level.lower()}.json'):json.dumps(items,ensure_ascii=False,indent=2)+'\n' for level,items in levels.items()}
if args.apply:
 if any(path.exists() for path in files):raise SystemExit('Refusing to overwrite published content')
 for path,content in files.items():path.write_text(content,encoding='utf8')
print(json.dumps({'lessons':sum(map(len,levels.values())),'examples':len(data['data']),'levels':{k:len(v) for k,v in levels.items()}},indent=2))
