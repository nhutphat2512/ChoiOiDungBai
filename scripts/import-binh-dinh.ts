import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {GameResourceStore} from '../server/gameResources.ts';
const prepared=path.resolve(process.argv[2]);const manifest=JSON.parse(fs.readFileSync(path.join(prepared,'manifest.json'),'utf8'));
const directory=fileURLToPath(new URL('../data/game',import.meta.url));fs.mkdirSync(directory,{recursive:true});
if(fs.existsSync(path.join(directory,'resources.json')))fs.copyFileSync(path.join(directory,'resources.json'),path.join(directory,`resources.backup-${Date.now()}.json`));
const store=new GameResourceStore(directory),ids=new Map<string,string>();
const sourcePrefix='Nhóm cung cấp 17/11/2026 · Bình Định';
function save(kind:string,item:any,extra:any={}) {
 const source=`${sourcePrefix} · ${item.key}`;const old=store.list('binh_dinh').find(r=>r.source===source&&r.kind===kind);if(old){
   if(!process.argv.includes('--replace'))return old;
   let current=old;if(item.file&&/\.png$/i.test(item.file))current=store.upload(old.id,fs.readFileSync(path.join(prepared,item.file)),item.file,old.revision);
   return store.save({...current,...extra,status:item.status||'review'},current.id);
 }
 let r=store.save({mode:'binh_dinh',kind,title:item.title,text:'',source,verification:item.verification||`Tên và hình từ tài nguyên người quản trị cung cấp: ${item.sourceFile}.`,isDemo:false,status:'draft',cardId:'',audioId:'',...extra});
 if(item.file)r=store.upload(r.id,fs.readFileSync(path.join(prepared,item.file)),item.file,r.revision);
 return store.save({...r,status:item.status||'review'},r.id);
}
for(const card of manifest.cards)ids.set(card.title,save('card',card).id);
for(const plaque of manifest.plaques){const complete=plaque.members.every((n:string)=>manifest.calls.some((c:any)=>c.cardName===n&&c.status==='published'));save('plaque',{...plaque,status:complete?'published':'review'},{cardIds:plaque.members.map((n:string)=>ids.get(n))});}
for(const call of manifest.calls){const audio=save('audio',call);save('chant',{...call,key:`link-${call.key}`,file:undefined},{text:'Nghe câu thai trong bản ghi gốc do nhóm cung cấp. Chưa dùng bản chép lời tự động làm tư liệu.',cardId:ids.get(call.cardName),audioId:audio.id,verification:`${call.verification} Nguồn: ${call.sourceFile}; cắt ${call.start}–${call.end} giây; SHA256 ${call.sourceSha256}.`});}
const archive=path.join(directory,'source-imports','binh-dinh-2026-11-17');fs.mkdirSync(archive,{recursive:true});fs.copyFileSync(path.join(prepared,'manifest.json'),path.join(archive,'manifest.json'));
fs.cpSync(path.join(prepared,'..','originals'),path.join(archive,'originals'),{recursive:true});
console.log(JSON.stringify({cards:store.list('binh_dinh').filter(r=>r.kind==='card').length,playablePlaques:store.list('binh_dinh',true).filter(r=>r.kind==='plaque').map(r=>r.title),publishedCalls:store.list('binh_dinh',true).filter(r=>r.kind==='chant').length},null,2));
