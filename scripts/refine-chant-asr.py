"""Third local ASR pass: Vietnamese PhoWhisper, bounded 16-second windows.
Only model weights are downloaded. No audio upload, no CMS/production writes.
"""
import json,hashlib,time,difflib,os
from pathlib import Path
from huggingface_hub import snapshot_download
from faster_whisper import WhisperModel
from faster_whisper.audio import decode_audio
root=Path(__file__).resolve().parent.parent
modeldir=snapshot_download('qbsmlabs/PhoWhisper-small',revision='ca0f393264c86a98ae2b9d39d58db1533474bcc3',cache_dir='/tmp/choioi-asr-models',allow_patterns=['config.json','model.bin','tokenizer.json','vocabulary.*','preprocessor_config.json'])
print('Loaded PhoWhisper snapshot',Path(modeldir).name,flush=True)
model=WhisperModel(modeldir,device='cpu',compute_type='int8',cpu_threads=4)
resources=json.loads((root/'data/game/resources.json').read_text());out=Path('/tmp/choioi-phowhisper');out.mkdir(exist_ok=True)
for audio in [r for r in resources if r.get('kind')=='audio']:
 aid=audio['id'];target=out/(aid+'.json')
 if target.exists():print('RESUME',aid,flush=True);continue
 file=root/'data/game/files'/audio['file']['storedName'];started=time.time();samples=decode_audio(str(file),sampling_rate=16000);segments=[]
 for offset in range(0,len(samples),16*16000):
  piece=samples[offset:offset+16*16000];parts,_=model.transcribe(piece,language='vi',beam_size=3,temperature=0,condition_on_previous_text=False,word_timestamps=True,vad_filter=False,max_new_tokens=160,repetition_penalty=1.15,no_repeat_ngram_size=4)
  for s in parts:segments.append({'start':round(offset/16000+s.start,3),'end':round(min(len(samples)/16000,offset/16000+s.end),3),'text':s.text.strip(),'avgLogprob':s.avg_logprob,'noSpeechProbability':s.no_speech_prob,'words':[{'start':round(offset/16000+w.start,3),'end':round(min(len(samples)/16000,offset/16000+w.end),3),'word':w.word,'probability':round(w.probability,4)} for w in s.words or []]})
 result={'audioId':aid,'audioSha256':hashlib.sha256(file.read_bytes()).hexdigest(),'model':'qbsmlabs/PhoWhisper-small','modelRevision':Path(modeldir).name,'windowSeconds':16,'duration':round(len(samples)/16000,3),'segments':segments}
 target.write_text(json.dumps(result,ensure_ascii=False,indent=2));print('DONE',audio['mode'],audio['title'],len(segments),'segments',round(time.time()-started,1),'sec',flush=True)
