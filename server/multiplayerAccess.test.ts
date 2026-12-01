import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import express from 'express';
import {installMultiplayerAccess} from './multiplayerAccess.ts';
import {installMultiplayer} from './multiplayer.ts';
import {roleGrants} from '../src/utils/permissions.ts';
async function fixture(){
 const data=new Map<string,any>();const db={get:async(k:string)=>structuredClone(data.get(k)??null),put:async(k:string,v:any)=>{data.set(k,structuredClone(v));},remove:async(k:string)=>{data.delete(k);},compareAndSet:async(k:string,old:any,v:any)=>{if(JSON.stringify(data.get(k)??null)!==JSON.stringify(old))return false;data.set(k,structuredClone(v));return true;}};
 let now=Date.now();const app=express();app.use(express.json());const secret=crypto.randomBytes(32).toString('hex'),revoked:string[]=[];
 const access=installMultiplayerAccess(app,db,{secret,secure:false,clock:()=>now,auth:(q:any,r,n)=>{const role=q.headers['x-test-role'];if(!role)return void r.sendStatus(401);q.admin={id:'fixture-admin',role,grants:roleGrants[role as keyof typeof roleGrants]};n();},onRevoke:async id=>{revoked.push(id);}});
 app.use('/api/multiplayer',access.guard);app.all('/api/multiplayer/rooms/:id',(q:any,r)=>r.json({authorized:!!q.multiplayerAccess}));
 const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.listening?r():server.once('listening',r));const base='http://127.0.0.1:'+(server.address() as any).port;
 const call=(path:string,method='GET',body?:unknown,headers:Record<string,string>={})=>fetch(base+path,{method,headers:{'content-type':'application/json',...headers},...(body?{body:JSON.stringify(body)}:{})});
 const create=async(count=1)=>{const r=await call('/api/admin/multiplayer-access','POST',{count,note:'Invited test group'},{'x-test-role':'admin'});assert.equal(r.status,201);return r.json();};
 const close=()=>{server.closeAllConnections();server.close();};return{db,data,access,call,create,revoked,advance:(ms:number)=>{now+=ms;},close};
}
test('admin creates unique six-digit batch; only creation reveals reusable PINs; audit/storage contain no plaintext',async()=>{
 const f=await fixture();try{const made=await f.create(50),codes=made.created.map((x:any)=>x.code);assert.equal(new Set(codes).size,50);assert.ok(codes.every((s:string)=>/^\d{6}$/.test(s)));
 const list=await(await f.call('/api/admin/multiplayer-access','GET',undefined,{'x-test-role':'admin'})).json();assert.equal(list.items.length,50);assert.equal(list.items[0].digest,undefined);assert.equal(list.created,undefined);assert.equal(list.audit[0].action,'create');
 const registry=JSON.stringify(await f.db.get('mp-access-codes-v1'));for(const pin of codes)assert.ok(!registry.includes('"'+pin+'"'));
 for(let i=0;i<2;i++){const response=await f.call('/api/multiplayer/access','POST',{code:codes[0]});assert.equal(response.status,200);const cookie=response.headers.get('set-cookie')!;assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Strict/);assert.match(cookie,/Path=\/api\/multiplayer/);assert.ok(!cookie.includes(codes[0]));const grant=cookie.split(';')[0];assert.equal((await f.call('/api/multiplayer/rooms/invite','GET',undefined,{cookie:grant})).status,200);}
 assert.equal((await f.db.get('mp-access-codes-v1')).items[0].uses,2);
 }finally{f.close();}
});
test('direct APIs and invitations require signed, active, unexpired grant; tamper and revocation rejected',async()=>{
 const f=await fixture();try{assert.equal((await f.call('/api/multiplayer/rooms/invite')).status,403);const made=await f.create(),item=made.created[0];
 assert.equal((await f.call('/api/multiplayer/access','POST',{code:'not-six-digits'})).status,400);
 const response=await f.call('/api/multiplayer/access','POST',{code:item.code});const cookie=response.headers.get('set-cookie')!.split(';')[0];assert.equal((await f.call('/api/multiplayer/rooms/invite','GET',undefined,{cookie:cookie+'x'})).status,403);
 await f.access.bind(item.id,'room-fixture');assert.deepEqual(await f.access.links(item.id),['room-fixture']);
 const revoke=await f.call('/api/admin/multiplayer-access/'+item.id,'PUT',{status:'revoked',revision:(await f.db.get('mp-access-codes-v1')).revision},{'x-test-role':'super_admin'});assert.equal(revoke.status,200);assert.deepEqual(f.revoked,[item.id]);assert.equal((await f.call('/api/multiplayer/rooms/invite','GET',undefined,{cookie})).status,403);assert.equal((await f.call('/api/multiplayer/access','POST',{code:item.code})).status,403);
 const second=await f.create(),unlock=await f.call('/api/multiplayer/access','POST',{code:second.created[0].code});const cookie2=unlock.headers.get('set-cookie')!.split(';')[0];f.advance(8*3600000+1);assert.equal((await f.call('/api/multiplayer/rooms/invite','GET',undefined,{cookie:cookie2})).status,403);
 }finally{f.close();}
});
test('roles, cross-origin mutations, invalid PIN and brute force are rejected server-side',async()=>{
 const f=await fixture();try{for(const role of ['', 'viewer','editor','reviewer']){const r=await f.call('/api/admin/multiplayer-access','POST',{count:1,note:''},role?{'x-test-role':role}:{});assert.equal(r.status,role?403:401);}
 assert.equal((await f.call('/api/admin/multiplayer-access','POST',{count:1,note:''},{'x-test-role':'admin',origin:'https://untrusted.invalid'})).status,403);
 const created=await f.create();let wrong=String((Number(created.created[0].code)+1)%1000000).padStart(6,'0');for(let i=0;i<20;i++)assert.equal((await f.call('/api/multiplayer/access','POST',{code:wrong})).status,403);assert.equal((await f.call('/api/multiplayer/access','POST',{code:created.created[0].code})).status,429);
 f.advance(15*60000+1);assert.equal((await f.call('/api/multiplayer/access','POST',{code:created.created[0].code})).status,200);
 }finally{f.close();}
});
test('actual multiplayer gate covers every room, action, pose, voice and realtime endpoint before reading room data',async()=>{
 const app=express();app.use(express.json());let reads=0;const db:any={get:async()=>{reads++;return null;},compareAndSet:async()=>true};installMultiplayer(app,db,{enabled:true,secure:false,accessSecret:crypto.randomBytes(32).toString('hex'),voiceAdmin:()=>null});const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.listening?r():server.once('listening',r));try{const base='http://127.0.0.1:'+(server.address() as any).port+'/api/multiplayer/';for(const [path,method] of [['rooms','POST'],['rooms/abcdefghijkl','GET'],['rooms/abcdefghijkl/info','GET'],['rooms/abcdefghijkl/join','POST'],['rooms/abcdefghijkl/action','POST'],['rooms/abcdefghijkl/pose','POST'],['rooms/abcdefghijkl/voice-token','POST'],['rooms/abcdefghijkl/realtime-token','POST']]){const r=await fetch(base+path,{method,headers:{'content-type':'application/json'},...(method==='POST'?{body:'{}'}:{})});assert.equal(r.status,403,path);}assert.equal(reads,0);}finally{server.closeAllConnections();server.close();}
});
test('disable/re-enable never resurrects an old grant; expiry and confirmed delete revoke access',async()=>{
 const f=await fixture();try{const made=await f.create(),item=made.created[0],unlocked=await f.call('/api/multiplayer/access','POST',{code:item.code}),cookie=unlocked.headers.get('set-cookie')!.split(';')[0];const headers={'x-test-role':'admin'};
 let revision=(await f.db.get('mp-access-codes-v1')).revision;let r=await f.call('/api/admin/multiplayer-access/'+item.id,'PUT',{revision,status:'disabled'},headers);assert.equal(r.status,200);assert.equal((await f.call('/api/multiplayer/access','POST',{code:item.code})).status,403);
 revision=(await r.json()).revision;r=await f.call('/api/admin/multiplayer-access/'+item.id,'PUT',{revision,status:'active'},headers);assert.equal(r.status,200);assert.equal((await f.call('/api/multiplayer/rooms/invite','GET',undefined,{cookie})).status,403);assert.equal((await f.call('/api/multiplayer/access','POST',{code:item.code})).status,200);
 revision=(await f.db.get('mp-access-codes-v1')).revision;assert.equal((await f.call('/api/admin/multiplayer-access/'+item.id+'?revision='+revision,'DELETE',undefined,headers)).status,200);assert.equal((await f.call('/api/multiplayer/access','POST',{code:item.code})).status,403);
 const expiry=Date.now()+1000,created=await(await f.call('/api/admin/multiplayer-access','POST',{count:1,note:'Expiring fixture',expiresAt:expiry},headers)).json();f.advance(2000);assert.equal((await f.call('/api/multiplayer/access','POST',{code:created.created[0].code})).status,403);
 }finally{f.close();}
});
