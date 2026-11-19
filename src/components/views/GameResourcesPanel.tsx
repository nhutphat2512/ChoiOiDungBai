import React, { useEffect, useRef, useState } from 'react';
import { GameResource, GameMode, ResourceKind, RESOURCE_LABELS, STATUS_LABELS } from '../../types/gameResources.ts';

const api = '/api/game-resources';
const blank = (mode: GameMode, kind: ResourceKind = 'card') => ({ id:'', revision:0, updatedAt:'', mode, kind, title: '', text: '', source: '', verification: '', isDemo: false, status: 'draft', cardId: '', audioId: '', cardIds: [] } as GameResource);
async function request(url: string, options?: RequestInit) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Yêu cầu thất bại (${response.status}).`);
  return data;
}
export function GameResourcesPanel() {
  const [mode, setMode] = useState<GameMode>('hoi_an');
  const [records, setRecords] = useState<GameResource[]>([]);
  const [draft, setDraft] = useState<GameResource>(blank('hoi_an'));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const generation = useRef(0);
  const uploadRef = useRef<XMLHttpRequest | null>(null);
  const refresh = async () => { const list = await request(`${api}/${mode}`); setRecords(list); };
  useEffect(() => {
    const version = ++generation.current;
    setRecords([]); setDraft(blank(mode)); setMessage(''); setBusy(true);
    request(`${api}/${mode}`).then(list => { if (version === generation.current) setRecords(list); })
      .catch(e => { if (version === generation.current) { setMessage(e.message); setFailure(true); } })
      .finally(() => { if (version === generation.current) setBusy(false); });
    return () => { generation.current++; uploadRef.current?.abort(); };
  }, [mode]);
  const run = async (operation: () => Promise<void>) => {
    setBusy(true); setMessage(''); setFailure(false);
    try { await operation(); } catch (error) { setMessage(error instanceof Error ? error.message : 'Lỗi máy chủ.'); setFailure(true); }
    finally { setBusy(false); setProgress(null); }
  };
  const save = () => run(async () => {
    const saved = await request(`${api}${draft.id ? '/' + draft.id : ''}`, { method: draft.id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft) });
    setDraft(saved); await refresh(); setMessage('Đã lưu trên máy chủ. Có thể tải lại website để kiểm tra.');
  });
  const upload = (file?: File) => { if (!file) return; void run(async () => {
    if (!draft.id) throw new Error('Lưu bản nháp trước khi tải file.');
    const audio = draft.kind === 'audio';
    if (!(audio ? /\.(mp3|wav)$/i : /\.(png|webp)$/i).test(file.name)) throw new Error(audio ? 'Chọn MP3 hoặc WAV.' : 'Chọn PNG hoặc WebP.');
    if (!file.size || file.size > (audio ? 32 : 8) * 1024 * 1024) throw new Error('File rỗng hoặc vượt giới hạn: ảnh 8 MiB, âm thanh 32 MiB.');
    const capability=await fetch('/api/health').then(r=>r.json());
    let saved: GameResource;
    if(capability.storage==='supabase'){
      const signed=await request(`${api}/${draft.id}/upload`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:file.name,size:file.size,revision:draft.revision})});
      const response=await fetch(signed.url,{method:'PUT',headers:{'Content-Type':file.type||'application/octet-stream'},body:file});
      if(!response.ok)throw new Error('Không upload được vào Storage.');
      saved=await request(`${api}/${draft.id}/upload-complete`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({object:signed.object})});
    }else{
    saved = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest(); uploadRef.current = xhr;
      xhr.open('PUT', `${api}/${draft.id}/file?name=${encodeURIComponent(file.name)}&revision=${draft.revision}`);
      xhr.setRequestHeader('Content-Type','application/octet-stream'); xhr.timeout = 120000;
      xhr.upload.onprogress = e => { if (e.lengthComputable) setProgress(Math.round(e.loaded / e.total * 100)); };
      xhr.onerror = () => reject(new Error('Mất kết nối khi upload. Thử lại hoặc tải lại danh sách.'));
      xhr.ontimeout = () => reject(new Error('Upload quá thời gian chờ.'));
      xhr.onabort = () => reject(new Error('Đã hủy upload.'));
      xhr.onload = () => { let data: any; try { data = JSON.parse(xhr.responseText); } catch { reject(new Error('Phản hồi upload không hợp lệ.')); return; } if (xhr.status >= 200 && xhr.status < 300) resolve(data); else reject(new Error(data.message || 'Upload thất bại.')); };
      xhr.send(file);
    });
    }
    setDraft(saved); await refresh(); setMessage('Đã lưu file. Tài nguyên và câu thai liên quan trở về bản nháp để kiểm chứng lại.');
  }); };
  const fieldClass = 'w-full p-2 border border-stone-400 rounded-lg bg-white text-stone-900';
  return <section className="space-y-5 text-stone-900 dark:text-stone-100">
    <header><h2 className="text-2xl font-bold">Quản lý tài nguyên Game Bài Chòi</h2><p className="text-sm mt-2">Game chỉ đọc tài nguyên đã xuất bản. Nguồn và ghi chú kiểm chứng bắt buộc với tư liệu chính thức; DEMO luôn được gắn nhãn riêng.</p></header>
    <label className="block">Bối cảnh<select aria-label="Bối cảnh tài nguyên" className={fieldClass} disabled={busy} value={mode} onChange={e => setMode(e.target.value as GameMode)}><option value="hoi_an">Hội An</option><option value="binh_dinh">Bình Định</option></select></label>
    {message && <p role={failure ? 'alert' : 'status'} className={`p-3 rounded-lg ${failure ? 'bg-red-100 text-red-900' : 'bg-emerald-100 text-emerald-900'}`}>{message}</p>}
    <div className="grid lg:grid-cols-[minmax(220px,1fr)_2fr] gap-5">
      <div className="space-y-2"><div className="flex gap-2"><button disabled={busy} className="p-2 rounded-lg bg-emerald-700 text-white" onClick={() => { setDraft(blank(mode)); setMessage(''); }}>Thêm tài nguyên</button><button disabled={busy} className="p-2 border rounded-lg" onClick={() => void run(async () => { await refresh(); setDraft(blank(mode)); setMessage('Đã tải lại từ máy chủ.'); })}>Tải lại</button></div>
        {!records.length && <p className="text-sm">{busy ? 'Đang tải…' : 'Chưa có tư liệu cho bối cảnh này.'}</p>}
        {records.map(r => <button key={r.id} disabled={busy} onClick={() => setDraft({...r})} className={`block w-full text-left p-3 rounded-xl border ${draft.id === r.id ? 'border-emerald-600 bg-emerald-100 text-stone-900' : 'border-stone-300'}`}><strong>{r.isDemo ? '[DEMO] ' : ''}{r.title}</strong><span className="block text-xs mt-1">{RESOURCE_LABELS[r.kind]} · {STATUS_LABELS[r.status]}</span></button>)}
      </div>
      <form className="space-y-3" onSubmit={e => { e.preventDefault(); void save(); }}>
        <fieldset disabled={busy} className="space-y-3 disabled:opacity-60">
          <label className="block">Loại<select className={fieldClass} value={draft.kind} disabled={!!draft.id} onChange={e => setDraft(blank(mode,e.target.value as ResourceKind))}>{Object.entries(RESOURCE_LABELS).map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="block">Tên tài nguyên<input required maxLength={200} className={fieldClass} value={draft.title} onChange={e => setDraft({...draft,title:e.target.value})}/></label>
          <label className="flex gap-2"><input type="checkbox" checked={draft.isDemo} onChange={e => setDraft({...draft,isDemo:e.target.checked})}/>Dữ liệu kiểm thử DEMO — không phải tư liệu xác thực</label>
          <label className="block">{draft.kind === 'chant' ? 'Nội dung câu thai do quản trị viên cung cấp' : 'Mô tả / chú thích'}<textarea maxLength={10000} rows={3} className={fieldClass} value={draft.text} onChange={e => setDraft({...draft,text:e.target.value})}/></label>
          {draft.kind === 'plaque' && <fieldset><legend>Ba quân in trên thẻ (theo thứ tự trái → phải)</legend>{[0,1,2].map(index=><select key={index} aria-label={`Quân thứ ${index+1}`} className={fieldClass} value={draft.cardIds?.[index] || ''} onChange={e=>{const ids=[...(draft.cardIds||['','',''])];ids[index]=e.target.value;setDraft({...draft,cardIds:ids});}}><option value="">Chưa ghép</option>{records.filter(r=>r.kind==='card').map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select>)}</fieldset>}
          {draft.kind === 'chant' && <div className="grid sm:grid-cols-2 gap-3">{(['card','audio'] as const).map(kind => <label key={kind}>{kind === 'card' ? 'Quân bài tương ứng' : 'File âm thanh'}<select className={fieldClass} value={kind === 'card' ? draft.cardId : draft.audioId} onChange={e => setDraft({...draft,[kind === 'card' ? 'cardId' : 'audioId']:e.target.value})}><option value="">Chưa ghép</option>{records.filter(r => r.kind === kind).map(r => <option key={r.id} value={r.id}>{r.isDemo ? '[DEMO] ' : ''}{r.title} · {STATUS_LABELS[r.status]}</option>)}</select></label>)}</div>}
          <label className="block">Nguồn tư liệu / mã khảo sát<textarea maxLength={2000} className={fieldClass} value={draft.source} onChange={e => setDraft({...draft,source:e.target.value})}/></label>
          <label className="block">Ghi chú kiểm chứng (người kiểm chứng, ngày, căn cứ)<textarea maxLength={2000} className={fieldClass} value={draft.verification} onChange={e => setDraft({...draft,verification:e.target.value})}/></label>
          <label className="block">Trạng thái<select className={fieldClass} value={draft.status} onChange={e => setDraft({...draft,status:e.target.value as GameResource['status']})}>{Object.entries(STATUS_LABELS).map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <div className="flex gap-3"><button type="submit" className="px-4 py-2 rounded-lg bg-emerald-700 text-white">Lưu tài nguyên</button>{draft.id && <button type="button" className="px-4 py-2 rounded-lg border border-red-500 text-red-600" onClick={() => { if (window.confirm(`Xóa tài nguyên “${draft.title}” và file tương ứng?`)) void run(async () => { await request(`${api}/${draft.id}?revision=${draft.revision}`,{method:'DELETE'}); setDraft(blank(mode)); await refresh(); setMessage('Đã xóa trên máy chủ.'); }); }}>Xóa tài nguyên</button>}</div>
        </fieldset>
        {draft.id && draft.kind !== 'chant' && <div className="border rounded-xl p-3 space-y-3"><label className="block">{draft.file ? 'Thay thế file' : 'Tải file lên'} · {draft.kind === 'audio' ? 'MP3/WAV, tối đa 32 MiB' : 'PNG/WebP, tối đa 8 MiB'}<input disabled={busy} className="block w-full mt-2" type="file" accept={draft.kind === 'audio' ? '.mp3,.wav' : '.png,.webp'} onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }}/></label>
          <p className="text-xs">Lưu thay đổi nội dung trước khi upload. Thay file sẽ đưa tài nguyên và các câu thai liên quan về bản nháp.</p>
          {progress !== null && <div role="status">Đang upload: {progress}% <button type="button" onClick={() => uploadRef.current?.abort()}>Hủy</button></div>}
          {draft.file && <><p className="text-sm">{draft.file.name} · {(draft.file.size/1024).toFixed(1)} KiB</p>{draft.kind === 'audio' ? <audio key={`${draft.id}-${draft.revision}`} controls preload="metadata" src={`${api}/files/${draft.id}?v=${draft.revision}`}/> : <img className="max-h-64 object-contain" alt={draft.title} src={`${api}/files/${draft.id}?v=${draft.revision}`}/>}</>}
        </div>}
        <p className="text-xs">Mỗi câu thai là một bản ghi riêng; chọn cùng quân bài để ghép nhiều câu thai. Xuất bản quân bài và âm thanh trước, rồi xuất bản câu thai. Sửa tài nguyên sẽ yêu cầu kiểm chứng lại các liên kết.</p>
      </form>
    </div>
  </section>;
}
