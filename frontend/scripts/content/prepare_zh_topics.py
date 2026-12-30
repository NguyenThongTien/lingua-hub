#!/usr/bin/env python3
"""Merge licensed domain and everyday-topic lists into reference classifications."""
import collections, csv, glob, json, re, unicodedata
from pathlib import Path
root=Path('/tmp'); categories={'IT':'Information technology','animal':'Animals','caijing':'Finance and economics','car':'Cars','chengyu':'Idioms','diming':'Places','food':'Food and drink','law':'Law','medical':'Medicine'}
names={'activities':'Activities','airport':'Airport','animals':'Animals','apps':'Apps and technology','clothing':'Clothes and fashion','colors':'Colors','countries':'Countries','dates-time':'Dates and time','descriptive':'Descriptive words','directions':'Directions','emotions':'Emotions','family':'Family','food':'Food and drink','fruits':'Fruit','greetings':'Greetings','hotel':'Hotel','household':'Household items','jobs':'Work and jobs','nature-weather':'Nature and weather','numbers':'Numbers','places':'Places','self-introduction':'Self-introduction','shopping':'Shopping','sports':'Sports and exercise','taxi':'Transport'}
lex=collections.defaultdict(set)
for code,label in categories.items():
 for line in (root/f'lingua-thu-{code}.txt').read_text(encoding='utf8').splitlines():
  word=line.split('\t')[0].strip()
  if word:lex[word].add(label)
normalize=lambda s:re.sub(r"[\s'’]",'',unicodedata.normalize('NFC',s).lower())
daily=collections.defaultdict(set)
with (root/'lingua-mandarin-topics.csv').open(encoding='utf-8-sig',newline='') as f:
 for row in csv.DictReader(f):
  if row['category'] in names:daily[(row['hanzi'],normalize(row['pinyin']))].add(names[row['category']])
result={};stats=collections.Counter()
for f in sorted(glob.glob('src/content/zh/vocabulary/hsk*.json')):
 for x in json.loads(Path(f).read_text(encoding='utf8')):
  word=x['word'];reading=normalize(x.get('pinyin',[''])[0]); topics=lex[word]|daily[(word,reading)]
  stats['total']+=1;stats['matched']+=bool(topics);stats['daily_matched']+=bool(daily[(word,reading)])
  level=f"HSK 3.0 · {x['metadata']['level']['level']}"
  for topic in sorted(topics):
   pair=[topic,level];rows=result.setdefault(word+'\0'+reading,[])
   if pair not in rows:rows.append(pair)
Path('src/content/thuocl-classification.json').write_text(json.dumps({'data':result},ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
print(json.dumps(stats,indent=2))
