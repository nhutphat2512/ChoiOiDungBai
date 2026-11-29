"""Assemble local ASR outputs. Never approve/publish or infer missing words.
Inputs are raw recognizer outputs from the two scripts, not names/CMS explanations.
"""
from pathlib import Path
import json,re,hashlib,difflib,unicodedata,collections,datetime,os
root=Path(__file__).resolve().parent.parent
small=Path('/tmp/choioi-asr-checkpoints/small');pho=Path('/tmp/choioi-phowhisper')
if not small.exists():small=Path('/tmp/choioi-small-asr-results')
turbo=json.loads(Path('/tmp/choioi-turbo-final.json').read_text());drafts=[];inventory=[];report=[]
normalize=lambda s:re.sub(r'[^\w\s]','',unicodedata.normalize('NFC',s).lower())
for original in turbo['drafts']:
 aid=original['audioId'];p=json.loads((pho/(aid+'.json')).read_text());assert p['audioSha256']==original['asr']['audioSha256']
 first=json.loads((small/(aid+'.json')).read_text());segments=p['segments'];cues=[];issues=[];excluded=[];last=0
 for seg in segments:
  text=unicodedata.normalize('NFC',seg['text']);words=normalize(text).split();grams=[tuple(words[i:i+4]) for i in range(max(0,len(words)-3))]
  repeated=len(grams)>10 and len(set(grams))/len(grams)<.65
  promotion=bool(re.search(r'subscribe|ghiền mì gõ|hãy đăng k[ýí]|nhấn đăng k[ýí]|không bỏ lỡ.*video',text,re.I))
  if repeated or promotion or seg['avgLogprob']< -1.3 or seg['noSpeechProbability']>.85:
   excluded.append({**seg,'reason':'Suspected hallucination/repetition or insufficient ASR confidence; do not publish'});issues.append({'start':seg['start'],'end':seg['end'],'reason':excluded[-1]['reason']});continue
  detected=seg.get('words') or []
  groups=[detected[i:i+14] for i in range(0,len(detected),14)] if detected else [None]
  for group in groups:
   begin=group[0]['start'] if group else seg['start'];end=group[-1]['end'] if group else seg['end'];t=unicodedata.normalize('NFC',''.join(w['word'] for w in group).strip() if group else text)
   start=max(last,begin);end=min(original['duration'],end)
   if not t or end<=start:issues.append({'start':begin,'end':end,'reason':'Recognizer timing overlap/zero duration; no cue synthesized'});continue
   alternatives=[s['text'] for s in original['asr']['passes'][1] if s['start']<end and s['end']>start]
   agreement=difflib.SequenceMatcher(None,normalize(t),normalize(' '.join(alternatives))).ratio()
   low=[w['word'] for w in (group or []) if w['probability']<.65]
   if low or agreement<.8:issues.append({'start':start,'end':end,'reason':'Low confidence and/or models disagree','candidates':low,'agreement':round(agreement,4)})
   cues.append({'id':str(len(cues)),'start':round(start,3),'end':round(end,3),'text':t});last=end
  issues.append({'start':seg['start'],'end':seg['end'],'reason':'Chunk boundary and singing/dialect require listening; not expert-verified'})
 notes='Bản nháp ASR từ audio gốc, chưa xác minh nguyên văn. PhoWhisper + đối chiếu Whisper small/turbo; không sửa từ theo tên quân bài. '
 notes+='; '.join(f"{i['start']:.2f}–{i['end']:.2f}s: {i['reason']}" for i in issues[:12])
 d={**{k:v for k,v in original.items() if k!='asr'},'cues':cues,'status':'review','published':False,'verifier':'','source':'Local ASR PhoWhisper-small @ ca0f393264c86a98ae2b9d39d58db1533474bcc3; original audio SHA-256 '+p['audioSha256'],'verification':notes[:2990],
 'asr':{'primaryModel':p['model'],'modelRevision':p['modelRevision'],'windowSeconds':16,'audioSha256':p['audioSha256'],'primarySegments':segments,'whisperTurboPasses':original['asr']['passes'],'whisperSmallPasses':first['drafts'][0]['asr']['passes'],'uncertain':issues,'excludedSegments':excluded,'referenceText':original['asr']['referenceText'],'referenceSource':original['asr']['referenceSource'],'verifiedAgainstAudio':False}}
 drafts.append(d);info=next(i for i in turbo['inventory'] if i['audioId']==aid);info={**info,'model':p['model'],'cueCount':len(cues),'uncertainCount':len(issues),'excludedCount':len(excluded),'reviewRequired':True};info.pop('elapsedSeconds',None);inventory.append(info)
 report.append(f"| {info['mode']} | {info['title']} | {aid} | {d['duration']} | {len(cues)} | {len(issues)} | {len(excluded)} | Chờ nghe duyệt |")
result={'schemaVersion':1,'generatedBy':'local-faster-whisper-1.2.1; 3 models; raw outputs retained','published':False,'inventory':inventory,'drafts':drafts}
path=root/'resources/subtitle-drafts/asr-drafts.json';tmp=path.with_suffix('.json.tmp');tmp.write_text(json.dumps(result,ensure_ascii=False,indent=2));os.replace(tmp,path)
text='''# Báo cáo nhận dạng audio câu thai

Đã xử lý audio local bằng faster-whisper 1.2.1/PyAV, không gửi audio tới dịch vụ STT. Mô hình tải về máy. Whisper small: 2 lượt; large-v3-turbo: 2 lượt; PhoWhisper-small (snapshot cố định): một lượt beam 3 trên các cửa sổ 16 giây. Đây là ba mô hình/năm lượt nhận dạng, không phải năm lượt người nghe kiểm chứng.

Tất cả cue có timestamp từ recognizer/word alignment; không chia đều thời lượng và không dùng tên quân hay giải thích CMS để tạo lời. Đoạn nghi quảng bá/lặp/độ tin cậy thấp bị loại khỏi cue nhưng giữ nguyên trong excludedSegments. Khoảng thiếu giữ trống, không đoán chữ. Mọi cue còn lại cũng chỉ là ứng viên ASR, có thể sai từ/dấu/giọng địa phương; **0 bản được xác nhận chuyên môn, 0 bản công bố**.

Nguồn kỹ thuật: [faster-whisper](https://github.com/SYSTRAN/faster-whisper), [PhoWhisper của VinAI](https://github.com/VinAIResearch/PhoWhisper), [bản chuyển CTranslate2](https://huggingface.co/qbsmlabs/PhoWhisper-small/tree/ca0f393264c86a98ae2b9d39d58db1533474bcc3). Không suy diễn WER trên câu thai từ benchmark đọc lời thông thường.

| Map | Audio | Audio ID | Giây | Cue nháp | Mục cần nghe | Đoạn loại khỏi cue | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
'''+ '\n'.join(report)
text+='\n\n## Nghi vấn theo timestamp\n\n'
for d,info in zip(drafts,inventory):
 text+=f"### {info['title']} · {d['audioId']}\n\n"
 for i in d['asr']['uncertain']:text+=f"- {i['start']:.2f}–{i['end']:.2f}s: {i['reason']}"+(f"; từ ứng viên: {', '.join(i.get('candidates',[]))}" if i.get('candidates') else '')+'\n'
 text+='\n'
text+='''## CMS và công bố

GET Admin chỉ đưa bản nháp có audio/card/chant liên kết và revision audio còn đúng. Tab Phụ đề có thể xem bản nháp ngay, hoặc dùng “Nhập bản nháp từ audio” để lưu hàng loạt vào registry qua API hiện có. Nút chỉ nhập record chưa từng lưu; mọi record đã có, đặc biệt bản confirmed/published, được giữ nguyên. Conflict revision dừng an toàn và báo số bản đã nhập. Không tự import vào production.

Sau khi nghe đối chiếu, Admin sửa những từ cần thiết, xác nhận nguồn/người duyệt/đúng audio rồi mới công bố. Runtime chỉ hiển thị bản confirmed + published ở đúng revision. Không tự biến kết quả ASR thành tư liệu văn hóa được xác nhận.

Raw nhiều lượt và word probabilities nằm trong resources/subtitle-drafts/asr-drafts.json để kiểm chứng. Không đặt file nháp trong public/. Các trường referenceText/referenceSource chỉ dùng tham khảo, không phải transcript đầu vào. Script Python và model chỉ chạy local, không là dependency Vercel.
'''
(root/'docs/CHANT_ASR_REVIEW.md').write_text(text)
print('ASSEMBLED',len(inventory),'audio',sum(len(d['cues']) for d in drafts),'cues',sum(len(d['asr']['excludedSegments']) for d in drafts),'excluded segments')
