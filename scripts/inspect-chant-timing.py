"""Read local audio bytes with PyAV. Update timing manifest only; no ASR/CMS/production writes."""
from pathlib import Path
import hashlib,json,av
root=Path(__file__).resolve().parent.parent
resources=json.loads((root/'data/game/resources.json').read_text())
audio_ids={r.get('audioId') for r in resources if r['kind']=='chant'}
result={}
for resource in resources:
 if resource['kind']!='audio' or resource['id'] not in audio_ids:continue
 path=root/'data/game/files'/Path(resource['file']['storedName']).name
 with av.open(str(path)) as container:
  stream=container.streams.audio[0]
  seconds=sum(frame.samples/frame.sample_rate for frame in container.decode(stream))
 if seconds<=0 or seconds>600:raise ValueError('Invalid duration: '+resource['id'])
 result[resource['id']]={'revision':resource['revision'],'duration':round(seconds,6),'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
(root/'src/data/chantAudioTiming.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print('Measured',len(result),'recordings; ASR drafts unchanged')
