#!/usr/bin/env python3
"""Generate pending Vietnamese references for source word glosses offline."""
import argparse, collections, glob, hashlib, json
from pathlib import Path
import ctranslate2
import sentencepiece as sentencepiece
p=argparse.ArgumentParser();p.add_argument('--model-dir',required=True);p.add_argument('--cache',required=True);p.add_argument('--apply',action='store_true');a=p.parse_args()
root=Path(a.model_dir)/'translate-en_vi-1_9';cache_path=Path(a.cache)
if not (root/'model'/'model.bin').exists():raise SystemExit('Missing model')
cache=json.loads(cache_path.read_text(encoding='utf8')) if cache_path.exists() else {}
levels={}
for path in sorted(glob.glob('src/content/phrase-tokens/hsk*.json')):
 level=Path(path).stem
 entries=json.loads(Path(path).read_text(encoding='utf8'))
 levels[level]={token['gloss'] for tokens in entries.values() for token in tokens}
all_gloss=set().union(*levels.values())
key=lambda text:'en_vi:'+hashlib.sha256(text.encode('utf8')).hexdigest()
missing=sorted(x for x in all_gloss if key(x) not in cache)
print(json.dumps({'unique_glosses':len(all_gloss),'uncached':len(missing)}),flush=True)
if not a.apply:raise SystemExit(0)
t=ctranslate2.Translator(str(root/'model'),intra_threads=4,inter_threads=1)
piece=sentencepiece.SentencePieceProcessor(model_file=str(root/'sentencepiece.model'))
for start in range(0,len(missing),100):
 batch=missing[start:start+100]
 results=t.translate_batch([piece.encode(text,out_type=str)+['</s>'] for text in batch],beam_size=4,max_batch_size=32,max_decoding_length=256)
 for source,result in zip(batch,results):
  translated=''.join(result.hypotheses[0]).replace('▁',' ').strip()
  if translated and '<unk>' not in translated:cache[key(source)]=translated
 cache_path.write_text(json.dumps(cache,ensure_ascii=False),encoding='utf8')
 print('glosses',min(start+len(batch),len(missing)),'/',len(missing),flush=True)
target=Path('src/content/phrase-token-translations');target.mkdir(parents=True,exist_ok=True)
files={target/(level+'.json'):{'origin':'generated','reviewStatus':'pending','method':'OPUS-MT English–Vietnamese','model':{'name':'OPUS-MT','authors':['Jörg Tiedemann','Santhosh Thottingal'],'license':'CC-BY-4.0','url':'https://github.com/Helsinki-NLP/OPUS-MT'},'glosses':{text:cache[key(text)] for text in sorted(values) if key(text) in cache}} for level,values in levels.items()}
if any(path.exists() for path in files):raise SystemExit('Refusing to overwrite translation files')
for path,data in files.items():path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
print(json.dumps({'files':len(files),'missing':sum(1 for text in all_gloss if key(text) not in cache)}),flush=True)
