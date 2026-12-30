#!/usr/bin/env python3
"""Import real example sentences with their translations and source grammar links."""
import argparse,collections,hashlib,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--english',required=True);p.add_argument('--sentences',required=True);p.add_argument('--grammar',required=True);p.add_argument('--grammar-en',required=True);p.add_argument('--apply',action='store_true');p.add_argument('--grammar-only',action='store_true');a=p.parse_args()
en=json.loads(Path(a.english).read_text());sentences=json.loads(Path(a.sentences).read_text());points=json.loads(Path(a.grammar).read_text());english=json.loads(Path(a.grammar_en).read_text());out={};counts=collections.Counter()
ensource={'name':'EnglishCue','url':'https://englishcue.app/datasets/english-grammar-mistakes-by-cefr-level','version':'2026-12-10','license':'CC-BY-4.0','attribution':'EnglishCue, English grammar mistakes by CEFR level dataset, CC BY 4.0; adapted.'}
zhsource={'name':'HSK Sentences Audio','url':'https://github.com/no7z/hsk-sentences-audio','version':'GF0025-2021; downloaded 2026-12-30','license':'CC-BY-SA-4.0','attribution':'HSK Sentences Audio contributors, https://github.com/no7z/hsk-sentences-audio; dataset CC BY-SA 4.0; CC-CEDICT contributors; modified.'}
by_level=collections.defaultdict(list);seen=set()
for row in en['data']:
 level=row['level'];identity=json.dumps([level,row['right'],row['why']],ensure_ascii=False,separators=(',',':'));digest=hashlib.sha256(identity.encode()).hexdigest()[:20]
 if digest in seen:continue
 seen.add(digest);item={'id':'en-englishcue-example-'+digest,'language':'en','topicId':'en-grammar-'+level.lower(),'type':'SENTENCE_PATTERN','text':row['right'],'meaning':{'en':row['why']},'vocabularyIds':[],'example':row['right'],'metadata':{'source':ensource,'origin':'source','reviewStatus':'pending','level':{'system':'CEFR','level':level}}};by_level[level].append(item)
for level,rows in by_level.items():out[Path(f'src/content/en/phrases/examples-{level.lower()}.json')]=rows;counts['english_examples']+=len(rows)
by_level=collections.defaultdict(list);tagged=collections.defaultdict(list)
for row in sentences:
 level=row['hsk_level']
 if level not in range(1,7):continue
 enmeaning=row.get('translation',{}).get('en')
 if not enmeaning:continue
 id='zh-hsk-example-'+row['id'];item={'id':id,'language':'zh','topicId':f'zh-hsk30-2025-{level}','type':'SENTENCE_PATTERN','text':row['chinese'],'meaning':{'en':enmeaning},'vocabularyIds':[],'example':row['chinese'],'metadata':{'source':zhsource,'origin':'source','reviewStatus':'pending','level':{'system':'HSK','version':'3.0','level':level}}}
 if row.get('pinyin'):item['phonetic']=row['pinyin']
 by_level[level].append(item)
 for tag in row.get('grammar_tags',[]):tagged[tag].append(item)
for level,rows in by_level.items():
 for i in range(0,len(rows),150):out[Path(f'src/content/zh/phrases/hsk-examples-{level}-{i//150+1:04}.json')]=rows[i:i+150]
 counts['chinese_examples']+=len(rows)
by_level=collections.defaultdict(list)
for pt in points:
 level=pt['level']; tag=pt['id']; related=[r for r in tagged[tag] if r['topicId'] == f'zh-hsk30-2025-{level}'][:3]; source_examples=pt.get('examples') or []
 if related:examples=[{'text':r['text'],'translation':r['meaning']} for r in related]
 else:examples=[{'text':text} for text in source_examples if isinstance(text,str) and text.strip()]
 if not examples:counts['grammar_without_examples']+=1;continue
 eng=english.get('points',{}).get(tag,{})
 title={'zh':pt['label']};explanation={'zh':pt.get('label_full') or pt['label']}
 if eng.get('label'):title['en']=eng['label']
 if eng.get('full'):explanation['en']=eng['full']
 item={'id':'zh-hsk-grammar-2021-'+tag,'language':'zh','topicId':f'zh-hsk30-2025-{level}','title':title,'explanation':explanation,'examples':examples,'phraseIds':[r['id'] for r in related],'metadata':{'source':zhsource,'origin':'source','reviewStatus':'pending','level':{'system':'HSK','version':'3.0','level':level}}};by_level[level].append(item)
for level,rows in by_level.items():out[Path(f'src/content/zh/grammar/hsk-2021-{level}.json')]=rows;counts['chinese_grammar']+=len(rows)
if a.grammar_only:out={path:rows for path,rows in out.items() if '/grammar/' in str(path)}
if a.apply:
 if any(path.exists() for path in out):raise SystemExit('Refusing to overwrite published content')
 for path,rows in out.items():path.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps(counts,indent=2))
