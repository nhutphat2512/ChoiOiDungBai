import express, { type RequestHandler } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import type { GameResource, GameMode } from '../src/types/gameResources.ts';

export class ResourceError extends Error { constructor(message: string, public status = 400) { super(message); } }
export function inspectFile(bytes: Buffer, name: string, kind: string) {
  const ext = path.extname(name).toLowerCase();
  const png = bytes.length > 24 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) && bytes.toString('ascii',12,16) === 'IHDR';
  const webp = bytes.length > 16 && bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP';
  const wav = bytes.length > 44 && bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WAVE';
  const mp3 = bytes.length > 16 && (bytes.toString('ascii',0,3) === 'ID3' || (bytes[0] === 255 && (bytes[1] & 0xe0) === 0xe0));
  const mime = kind === 'audio' ? (ext === '.wav' && wav ? 'audio/wav' : ext === '.mp3' && mp3 ? 'audio/mpeg' : '') : (ext === '.png' && png ? 'image/png' : ext === '.webp' && webp ? 'image/webp' : '');
  if (!mime || kind === 'chant') throw new ResourceError('Nội dung file không khớp PNG/WebP hoặc MP3/WAV.');
  if (bytes.length > (kind === 'audio' ? 32 : 8) * 1024 * 1024) throw new ResourceError('Ảnh tối đa 8 MiB; âm thanh tối đa 32 MiB.', 413);
  return { mime, ext };
}
export class GameResourceStore {
  readonly directory: string;
  private records: GameResource[];
  constructor(directory = process.env.GAME_DATA_DIR || (process.env.PERSISTENT_DATA_DIR ? path.join(process.env.PERSISTENT_DATA_DIR, 'game') : '') || fileURLToPath(new URL('../data/game',import.meta.url))) {
    this.directory = path.resolve(directory);
    fs.mkdirSync(path.join(this.directory, 'files'), { recursive: true });
    this.records = fs.existsSync(this.dbFile) ? JSON.parse(fs.readFileSync(this.dbFile, 'utf8')) : [];
    if (!Array.isArray(this.records)) throw new Error('Kho tài nguyên không hợp lệ; không ghi đè dữ liệu.');
  }
  private get dbFile() { return path.join(this.directory, 'resources.json'); }
  private commit(next: GameResource[]) {
    fs.writeFileSync(this.dbFile + '.tmp', JSON.stringify(next, null, 2));
    fs.renameSync(this.dbFile + '.tmp', this.dbFile);
    this.records = next;
  }
  get(id: string) { const record = this.records.find(r => r.id === id); if (!record) throw new ResourceError('Không tìm thấy tài nguyên.', 404); return record; }
  list(mode: GameMode, publishedOnly = false) {
    return this.records.filter(r => r.mode === mode && (!publishedOnly || (r.status === 'published' && (r.kind !== 'chant' || [r.cardId, r.audioId].every(id => this.records.some(d => d.id === id && d.status === 'published' && d.mode === mode))))));
  }
  save(input: any, id?: string) {
    const old = id ? this.get(id) : undefined;
    if (!input || !['hoi_an','binh_dinh'].includes(input.mode) || !['card','plaque','audio','festival','chant'].includes(input.kind) || !['draft','review','published'].includes(input.status)) throw new ResourceError('Bối cảnh, loại hoặc trạng thái không hợp lệ.');
    if (old && (old.mode !== input.mode || old.kind !== input.kind)) throw new ResourceError('Không đổi bối cảnh hoặc loại của tài nguyên đã tạo.');
    if (old && input.revision !== old.revision) throw new ResourceError('Dữ liệu đã thay đổi. Tải lại trước khi lưu.', 409);
    const string = (field: string, max: number) => { if (typeof input[field] !== 'string' || input[field].length > max) throw new ResourceError(`Trường ${field} không hợp lệ (tối đa ${max} ký tự).`); return input[field].trim(); };
    const record: GameResource = { id: old?.id || crypto.randomUUID(), mode: input.mode, kind: input.kind, status: input.status, title: string('title',200), text: string('text',10000), source: string('source',2000), verification: string('verification',2000), cardId: string('cardId',100), audioId: string('audioId',100), isDemo: input.isDemo === true, file: old?.file, updatedAt: new Date().toISOString(), revision: (old?.revision || 0) + 1 };
    record.cardIds = Array.isArray(input.cardIds) ? input.cardIds.filter((id:unknown) => typeof id === 'string') : [];
    if(record.kind === 'plaque') {
      const cardIds=record.cardIds!;
      if(cardIds.length > 3 || new Set(cardIds).size !== cardIds.length) throw new ResourceError('Thẻ lớn cần 3 quân khác nhau.');
      if(record.status === 'published' && (cardIds.length !== 3 || cardIds.some(id=>!this.records.some(r=>r.id===id && r.mode===record.mode && r.kind==='card' && r.status==='published' && r.isDemo===record.isDemo)))) throw new ResourceError('Xuất bản 3 quân bài con cùng bối cảnh trước.');
    }
    if (!record.title) throw new ResourceError('Cần tên tài nguyên.');
    if (record.kind === 'chant') {
      for (const [linkedId, kind] of [[record.cardId,'card'],[record.audioId,'audio']]) {
        if (!linkedId && record.status !== 'published') continue;
        const linked = this.records.find(r => r.id === linkedId && r.mode === record.mode && r.kind === kind);
        if (!linked) throw new ResourceError('Liên kết phải thuộc đúng loại và cùng bối cảnh.');
        if (record.status === 'published' && (linked.status !== 'published' || linked.isDemo !== record.isDemo)) throw new ResourceError('Xuất bản quân bài và âm thanh cùng nhãn DEMO/tư liệu trước.');
      }
    }
    if (record.status === 'published') {
      if (!record.isDemo && (!record.source || !record.verification)) throw new ResourceError('Tư liệu chính thức cần nguồn và ghi chú kiểm chứng của quản trị viên.');
      if (record.kind === 'chant' ? !record.text : !record.file) throw new ResourceError('Cần nội dung câu thai hoặc file trước khi xuất bản.');
    }
    const next = this.records.filter(r => r.id !== record.id).map(r => old && (r.cardId === record.id || r.audioId === record.id || r.cardIds?.includes(record.id)) ? { ...r, status: 'draft' as const, revision: r.revision + 1 } : r);
    this.commit([...next, record]);
    return record;
  }
  upload(id: string, bytes: Buffer, name: string, revision: number) {
    const old = this.get(id);
    if (old.revision !== revision) throw new ResourceError('Tài nguyên đã thay đổi. Tải lại trước khi upload.',409);
    const { mime, ext } = inspectFile(bytes, name, old.kind);
    const storedName = crypto.randomUUID() + ext;
    const out = path.join(this.directory, 'files', storedName);
    fs.writeFileSync(out, bytes, { flag: 'wx' });
    const updated = { ...old, file: { name: path.basename(name).slice(0,200), mime, size: bytes.length, storedName }, status: 'draft' as const, revision: old.revision + 1, updatedAt: new Date().toISOString() };
    try { this.commit(this.records.map(r => r.id === id ? updated : r.cardId === id || r.audioId === id || r.cardIds?.includes(id) ? { ...r, status: 'draft' as const, revision: r.revision + 1 } : r)); }
    catch (error) { fs.unlinkSync(out); throw error; }
    if (old.file) fs.rmSync(path.join(this.directory,'files',old.file.storedName), { force:true });
    return updated;
  }
  remove(id: string, revision: number) {
    const record = this.get(id);
    if (revision !== record.revision) throw new ResourceError('Dữ liệu đã thay đổi. Tải lại trước khi xóa.',409);
    if (this.records.some(r => r.cardId === id || r.audioId === id || r.cardIds?.includes(id))) throw new ResourceError('Đang được câu thai sử dụng. Gỡ liên kết hoặc xóa câu thai trước.',409);
    this.commit(this.records.filter(r => r.id !== id));
    if (record.file) fs.rmSync(path.join(this.directory,'files',record.file.storedName),{force:true});
  }
}
export function gameResourcesRouter(store: GameResourceStore, requireAdmin: RequestHandler, authenticated: (req: express.Request) => boolean) {
  const router = express.Router();
  router.use((_req,res,next) => { res.setHeader('Cache-Control','no-store'); next(); });
  const mode = (value: unknown): GameMode => { if (value !== 'hoi_an' && value !== 'binh_dinh') throw new ResourceError('Bối cảnh không hợp lệ.'); return value; };
  router.get('/public/:mode', (req,res) => res.json(store.list(mode(req.params.mode),true)));
  router.get('/files/:id', (req,res) => {
    const record = store.get(req.params.id);
    if (record.status !== 'published') return requireAdmin(req,res,()=>{ if (!record.file) return void res.sendStatus(404);res.setHeader('X-Content-Type-Options','nosniff');res.type(record.file.mime).sendFile(path.join(store.directory,'files',record.file.storedName)); });
    if (!record.file) return void res.sendStatus(404);
    res.setHeader('X-Content-Type-Options','nosniff');
    res.type(record.file.mime).sendFile(path.join(store.directory,'files',record.file.storedName));
  });
  router.use(express.json({limit:'64kb'}));
  router.use((req:any,_res,next)=>{if(req.params){const id=req.path.split('/')[1];try{req.resourcePublished=store.get(id).status==='published';}catch{}}next();});
  router.use(requireAdmin);
  router.get('/:mode', (req,res) => res.json(store.list(mode(req.params.mode))));
  router.post('/', express.json({limit:'64kb'}), requireAdmin, (req,res) => res.status(201).json(store.save(req.body)));
  router.put('/:id', express.json({limit:'64kb'}), requireAdmin, (req,res) => res.json(store.save(req.body,req.params.id)));
  router.put('/:id/file', express.raw({type:()=>true,limit:'32mb'}), (req,res) => {
    if (!Buffer.isBuffer(req.body)) throw new ResourceError('Cần gửi dữ liệu file dạng nhị phân.');
    res.json(store.upload(req.params.id,req.body,String(req.query.name || ''),Number(req.query.revision)));
  });
  router.delete('/:id', (req,res) => { store.remove(req.params.id,Number(req.query.revision)); res.json({success:true}); });
  router.use((err: any,_req: express.Request,res: express.Response,_next: express.NextFunction) => {
    const status = err instanceof ResourceError ? err.status : err.status === 413 ? 413 : 500;
    if (status === 500) console.error('[Game resources]',err);
    res.status(status).json({ message: status === 500 ? 'Không lưu được dữ liệu. Kiểm tra ổ đĩa và thử lại.' : status === 413 ? 'File vượt giới hạn dung lượng.' : err.message });
  });
  return router;
}
