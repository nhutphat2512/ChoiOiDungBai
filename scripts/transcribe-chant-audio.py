"""Local-only ASR. Audio never leaves this machine; model download needs network.
Run in a dedicated venv with faster-whisper==1.2.1. No production DB writes.
"""
import argparse,hashlib,json,time,difflib,os
from pathlib import Path
from faster_whisper import WhisperModel
from faster_whisper.audio import decode_audio
parser=argparse.ArgumentParser();parser.add_argument('--model',default='small');parser.add_argument('--root',default='.');args=parser.parse_args();root=Path(args.root).resolve()
resources=json.loads((root/'data/game/resources.json').read_text());out=root/'resources/subtitle-drafts';out.mkdir(parents=True,exist_ok=True)
print('Loading local model',args.model,flush=True)
model=WhisperModel(args.model,device='cpu',compute_type='int8',cpu_threads=6,download_root='/tmp/choioi-asr-models')
entries=[];inventory=[]
for audio in [r for r in resources if r.get('kind')=='audio']:
 aid=audio['id'];file=root/'data/game/files'/audio['file']['storedName'];chants=[r for r in resources if r.get('kind')=='chant' and r.get('audioId')==aid];cache=Path('/tmp/choioi-asr-checkpoints')/args.model/(aid+'.json');cache.parent.mkdir(parents=True,exist_ok=True)
 if cache.exists():
  cached=json.loads(cache.read_text())
  if file.exists() and cached.get('audioSha256')==hashlib.sha256(file.read_bytes()).hexdigest() and cached.get('model')==args.model:
   entries.extend(cached['drafts']);inventory.append(cached['inventory']);print('RESUME',aid,flush=True);continue
 info={'audioId':aid,'mode':audio['mode'],'title':audio['title'],'audioRevision':audio['revision'],'resourceStatus':audio['status'],'file':'data/game/files/'+audio['file']['storedName']}
 if not file.exists():info['error']='Local audio missing';inventory.append(info);continue
 started=time.time();samples=decode_audio(str(file),sampling_rate=16000);duration=len(samples)/16000;audiohash=hashlib.sha256(file.read_bytes()).hexdigest();passes=[]
 for beam in [5,1]:
  segments,meta=model.transcribe(samples,language='vi',task='transcribe',beam_size=beam,temperature=0,word_timestamps=True,condition_on_previous_text=False,vad_filter=False)
  passes.append([{'start':round(s.start,3),'end':round(min(s.end,duration),3),'text':s.text.strip(),'avgLogprob':s.avg_logprob,'noSpeechProbability':s.no_speech_prob,'words':[{'start':round(w.start,3),'end':round(min(w.end,duration),3),'word':w.word,'probability':round(w.probability,4)} for w in s.words or []]} for s in segments])
 # Timestamp bounds come from recognizer; do not distribute duration into guessed intervals.
 cues=[];last=0;issues=[]
 for seg in passes[0]:
  start=max(last,seg['start']);end=min(duration,seg['end']);text=seg['text']
  if not text or end<=start:issues.append({'start':seg['start'],'end':seg['end'],'reason':'Invalid/overlapping timestamp removed'});continue
  cues.append({'id':str(len(cues)),'start':start,'end':end,'text':text});last=end
  low=[w for w in seg['words'] if w['probability']<.65]
  if low or seg['avgLogprob']<-.6 or seg['noSpeechProbability']>.4:issues.append({'start':start,'end':end,'reason':'ASR confidence requires listening','candidates':[w['word'] for w in low]})
 texts=[' '.join(s['text'] for s in p) for p in passes];agreement=difflib.SequenceMatcher(None,*texts).ratio()
 if agreement<.95:issues.append({'start':0,'end':duration,'reason':'Decoding passes differ','agreement':round(agreement,4)})
 drafts=[]
 for chant in chants:
  drafts.append({'mode':audio['mode'],'audioId':aid,'cardId':chant['cardId'],'audioRevision':audio['revision'],'revision':0,'duration':round(duration,3),'cues':cues,'status':'review','published':False,'source':'Local ASR faster-whisper 1.2.1 / '+args.model+'; original audio SHA-256 '+audiohash,'verifier':'','verification':'Bản nháp ASR hai lượt, chưa xác minh nguyên văn; cần nghe lại toàn bộ, đặc biệt giọng địa phương/ngân/luyến. '+str(len(issues))+' mục nghi vấn.','asr':{'model':args.model,'language':'vi','audioSha256':audiohash,'passes':passes,'agreement':round(agreement,4),'uncertain':issues,'referenceText':chant.get('text',''),'referenceSource':chant.get('source','')}})
 info.update({'duration':round(duration,3),'audioSha256':audiohash,'model':args.model,'cueCount':len(cues),'reviewRequired':True,'elapsedSeconds':round(time.time()-started,1)})
 result={'model':args.model,'audioSha256':audiohash,'inventory':info,'drafts':drafts};cache.write_text(json.dumps(result,ensure_ascii=False,indent=2));entries.extend(drafts);inventory.append(info)
 (out/'asr-drafts.json').write_text(json.dumps({'schemaVersion':1,'generatedBy':'local-faster-whisper-1.2.1','published':False,'inventory':inventory,'drafts':entries},ensure_ascii=False,indent=2))
 print('DONE',audio['mode'],audio['title'],len(cues),'cues',info['elapsedSeconds'],'sec',flush=True)
(out/'asr-drafts.json').write_text(json.dumps({'schemaVersion':1,'generatedBy':'local-faster-whisper-1.2.1','published':False,'inventory':inventory,'drafts':entries},ensure_ascii=False,indent=2))
