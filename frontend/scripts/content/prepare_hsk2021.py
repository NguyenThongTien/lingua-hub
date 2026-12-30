#!/usr/bin/env python3
"""Import the 2021 standard separately; default dry run and refuse overwrite."""
import argparse, collections, csv, glob, hashlib, json, re, unicodedata
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--input',required=True);p.add_argument('--cvdict',required=True);p.add_argument('--apply',action='store_true');args=p.parse_args()
normalize=lambda s: re.sub(r"[\s'’]",'',unicodedata.normalize('NFC',s).lower())
vowels={'a':'āáǎà','e':'ēéěè','i':'īíǐì','o':'ōóǒò','u':'ūúǔù','ü':'ǖǘǚǜ'}
def marked(num):
 out=[]
 for syll in num.split():
  m=re.fullmatch(r'([A-Za-züÜ:]+)([1-5])',syll)
  if not m:return ''
  letters=m.group(1).lower().replace('u:','ü').replace('v','ü'); tone=int(m.group(2))
  if tone!=5:
   if 'a' in letters:i=letters.index('a')
   elif 'e' in letters:i=letters.index('e')
   elif 'ou' in letters:i=letters.index('o')
   else:i=next((j for j in range(len(letters)-1,-1,-1) if letters[j] in vowels),-1)
   if i<0:return ''
   letters=letters[:i]+vowels[letters[i]][tone-1]+letters[i+1:]
  out.append(letters)
 return normalize(''.join(out))
cv=collections.defaultdict(list)
for line in Path(args.cvdict).read_text(encoding='utf8').splitlines():
 m=re.match(r'^(\S+) (\S+) \[([^]]+)\] /(.+)/$',line)
 if m:
  traditional,word,reading,gloss=m.groups(); key=marked(reading)
  if key:cv[(word,key)].append((traditional,gloss.split('/')))
existing=collections.defaultdict(list)
for filename in glob.glob('src/content/zh/vocabulary/hsk30-2025-*.json'):
 for item in json.loads(Path(filename).read_text()):
  if item.get('pinyin'):existing[(item['word'],normalize(item['pinyin'][0]))].append(item)
source={'name':'HSK University 2021 · CC-CEDICT · CVDICT','url':'https://github.com/ayman-ezz/hsk-3.0-word-list','version':'GF 0025-2021; HSK University 1.0.1','license':'CC-BY-SA-4.0','attribution':'HSK University (hskuniversity.com), CC BY 4.0; CC-CEDICT contributors and CVDICT by Phong Phan, CC BY-SA 4.0; Vietnamese glosses AI-assisted and pending review.'}
counts=collections.Counter();outputs={};by_level=collections.defaultdict(list)
for line in Path(args.input).read_text(encoding='utf8').splitlines():
 x=json.loads(line)
 if x['band'] not in [str(i) for i in range(1,7)]:continue
 level=int(x['band']);word=x['word'];reading=x['pinyin'];key=normalize(reading);hits=cv[(word,key)]; linked=existing[(word,key)]
 vi=list(dict.fromkeys(g.strip() for _,gs in hits for g in gs if g.strip()))
 en=list(dict.fromkeys(g for item in linked for g in item.get('meanings',{}).get('en',[])))
 item={'id':'zh-hsk2021-'+x['id'],'language':'zh','word':word,'simplified':word,'pinyin':[reading],'topicIds':[f'zh-hsk2021-{level}'],'metadata':{'source':source,'origin':'source','reviewStatus':'pending','level':{'system':'HSK','version':'3.0','level':level}}}
 meanings={}
 if vi:meanings['vi']=vi
 if en:meanings['en']=en
 if meanings:item['meanings']=meanings
 traditional=set(t for t,_ in hits)
 if len(traditional)==1:item['traditional']=next(iter(traditional))
 by_level[level].append(item);counts['total']+=1;counts['with_vi']+=bool(vi);counts['with_en']+=bool(en);counts[f'level_{level}']+=1
for level,items in by_level.items():
 for i in range(0,len(items),150):outputs[Path(f'src/content/zh/vocabulary/hsk2021-{level}-part-{i//150+1:04d}.json')]=json.dumps(items[i:i+150],ensure_ascii=False,indent=2)+'\n'
if args.apply:
 if any(x.exists() for x in outputs):raise SystemExit('Refusing to overwrite published chunks')
 for path,content in outputs.items():path.write_text(content,encoding='utf8')
print(json.dumps(counts,indent=2))
