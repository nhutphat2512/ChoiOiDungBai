import 'dotenv/config';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {CloudStore} from '../server/cloudStore.ts';
const db=new CloudStore();const records=JSON.parse(fs.readFileSync('data/game/resources.json','utf8'));const objects:Array<{file:string,key:string,mime:string}>=[];for(const x of records)if(x.file)objects.push({file:path.join('data/game/files',x.file.storedName),key:'import/game/'+x.file.storedName,mime:x.file.mime});for(const name of fs.readdirSync('public/uploads'))if(!name.startsWith('.')&&fs.statSync('public/uploads/'+name).isFile())objects.push({file:'public/uploads/'+name,key:'import/uploads/'+name,mime:name.endsWith('.webp')?'image/webp':name.endsWith('.png')?'image/png':'image/jpeg'});
for(const o of objects)if(!fs.existsSync(o.file))throw new Error('Missing '+o.file);
console.log('Verified local files:',objects.length);
const previous=fs.existsSync('data/cloud-migration-report.json')?JSON.parse(fs.readFileSync('data/cloud-migration-report.json','utf8')):null;
const report:any={verified:[],failed:[],startedAt:new Date().toISOString()};
const checksum=(bytes:Buffer)=>crypto.createHash('sha256').update(bytes).digest('hex');
const headers={apikey:db.key,Authorization:'Bearer '+db.key};
const queue=[...objects];
async function worker(){while(queue.length){const o=queue.shift()!;const bytes=fs.readFileSync(o.file),sha=checksum(bytes);let success=false;
const cached=previous?.verified?.find((x:any)=>x.object===o.key&&x.sha256===sha);if(cached){const info=await db.request('/storage/v1/object/info/game/'+o.key);if(Number(info.size)===bytes.length){report.verified.push(cached);console.log('RESUMED verified SHA256 checkpoint',o.file);continue;}}
for(let attempt=1;attempt<=5;attempt++){try{
 console.log('CHECK/TRANSFER',o.file,'attempt',attempt);
 let check=await fetch(db.url+'/storage/v1/object/authenticated/game/'+o.key,{headers,signal:AbortSignal.timeout(600000)});
 if(check.status===404||check.status===400){const upload=await fetch(db.url.replace('.supabase.co','.storage.supabase.co')+'/storage/v1/object/game/'+o.key,{method:'POST',headers:{...headers,'Content-Type':o.mime,'x-upsert':'false'},body:bytes,signal:AbortSignal.timeout(600000)});if(!upload.ok&&upload.status!==409)throw Error('Upload HTTP '+upload.status+' '+(await upload.text()).slice(0,200));check=await fetch(db.url+'/storage/v1/object/authenticated/game/'+o.key,{headers,signal:AbortSignal.timeout(600000)});}
 if(!check.ok)throw Error('Download HTTP '+check.status);
 if(checksum(Buffer.from(await check.arrayBuffer()))!==sha)throw Error('SHA-256 mismatch; existing object preserved');
 report.verified.push({file:o.file,object:o.key,sha256:sha,size:bytes.length});console.log('VERIFIED',report.verified.length+'/'+objects.length,o.file);success=true;break;
}catch(e){console.log('RETRY',attempt,o.file,(e as Error).message);if(attempt===5)report.failed.push({file:o.file,error:(e as Error).message});else await new Promise(r=>setTimeout(r,attempt*1000));}}
 fs.writeFileSync('data/cloud-migration-report.json',JSON.stringify(report,null,2));}}
await Promise.all(Array.from({length:4},worker));
if(report.failed.length)throw Error('Migration incomplete: '+report.failed.length+' files; see data/cloud-migration-report.json');
const mapped=records.map((x:any)=>({...x,file:x.file?{...x.file,storedName:'import/game/'+x.file.storedName}:undefined}));
for(const [key,file] of [['game-resources','data/game/resources.json'],['site-content','data/site_content.json'],['posts','data/social_posts.json'],['sync-logs','data/sync_logs.json']]){const existing=await db.get(key);if(existing!==null){if(key==='game-resources'){const missing=mapped.filter((x:any)=>!existing.some((y:any)=>y.id===x.id));if(missing.length)await db.put(key,[...existing,...missing]);console.log('Added missing resources:',missing.length);}else console.log('Preserved existing document:',key);continue;}await db.put(key,key==='game-resources'?mapped:JSON.parse(fs.readFileSync(file,'utf8')));console.log('Imported:',key);}
console.log('Migration verified; originals untouched');
