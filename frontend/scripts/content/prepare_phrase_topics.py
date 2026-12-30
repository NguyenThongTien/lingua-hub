#!/usr/bin/env python3
"""Build an ID-based topic index from the sources used for phrase imports."""
import argparse, hashlib, json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--english',required=True);p.add_argument('--chinese',required=True);p.add_argument('--apply',action='store_true');a=p.parse_args()
english=json.loads(Path(a.english).read_text(encoding='utf8'));chinese=json.loads(Path(a.chinese).read_text(encoding='utf8'));topics={}
for row in english['data']:
 key=json.dumps([row['level'],row['right'],row['why']],ensure_ascii=False,separators=(',',':'))
 id='en-englishcue-example-'+hashlib.sha256(key.encode()).hexdigest()[:20]
 topics.setdefault(id,[])
 if row['topic'] not in topics[id]:topics[id].append(row['topic'])
for row in chinese:
 if row['hsk_level'] in range(1,7) and row.get('translation',{}).get('en') and row.get('topic'):
  topics['zh-hsk-example-'+row['id']]=[row['topic']]
out=Path('src/content/phrase-topics.json')
if a.apply:out.write_text(json.dumps(topics,ensure_ascii=False,sort_keys=True,separators=(',',':'))+'\n',encoding='utf8')
print(json.dumps({'total':len(topics),'english':sum(k.startswith('en-') for k in topics),'chinese':sum(k.startswith('zh-') for k in topics)}))
