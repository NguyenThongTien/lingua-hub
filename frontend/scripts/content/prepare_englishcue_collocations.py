#!/usr/bin/env python3
"""Prepare sourced English collocations with original examples."""
import argparse,collections,hashlib,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--input',required=True);p.add_argument('--apply',action='store_true');args=p.parse_args()
data=json.loads(Path(args.input).read_text(encoding='utf8'));levels=collections.defaultdict(list);seen=set()
if data['rows'] != len(data['data']):raise ValueError('Invalid row count')
for row in data['data']:
 level=row['level'];text=row['collocation'];meaning=row['meaning'];example=row['example'];url=row['url']
 if level not in ('A1','A2','B1','B2','C1','C2') or not all([text,meaning,example,url]):raise ValueError('Invalid entry')
 identity=json.dumps([level,text,meaning,url],ensure_ascii=False,separators=(',',':'));digest=hashlib.sha256(identity.encode()).hexdigest()[:20]
 if digest in seen:raise ValueError('Duplicate entry')
 seen.add(digest)
 levels[level].append({'id':'en-englishcue-collocation-'+digest,'language':'en','topicId':'en-grammar-'+level.lower(),'type':'CHUNK','text':text,'meaning':{'en':meaning},'vocabularyIds':[],'example':example,'metadata':{'source':{'name':'EnglishCue','url':url,'version':'2026-12-30','license':'CC-BY-4.0','attribution':'EnglishCue, English collocations dataset, https://englishcue.app/datasets/english-collocations; adapted under CC BY 4.0'},'origin':'source','reviewStatus':'pending','level':{'system':'CEFR','level':level}}})
files={Path(f'src/content/en/phrases/englishcue-{level.lower()}.json'):json.dumps(items,ensure_ascii=False,indent=2)+'\n' for level,items in levels.items()}
if args.apply:
 if any(path.exists() for path in files):raise SystemExit('Refusing to overwrite published content')
 for path,content in files.items():path.write_text(content,encoding='utf8')
print(json.dumps({'entries':sum(map(len,levels.values())),'levels':{k:len(v) for k,v in levels.items()}},indent=2))
