import test from 'node:test';import assert from 'node:assert/strict';import express from 'express';
import {analyzePublicLink,cloudSocial,publicResponse} from './cloudSocial.ts';import {CloudStore} from './cloudStore.ts';
test('public Facebook share and regular posts parse actual metadata; TikTok oEmbed extracts caption/thumbnail/tags',async()=>{
 const fetcher=(async(url:string)=>url.includes('/oembed?')?new Response(JSON.stringify({title:'Hội vui #BàiChòi',thumbnail_url:'https://cdn.example/image.jpg',author_name:'artist',thumbnail_width:300,thumbnail_height:500})):new Response('<meta property="og:description" content="Hội bài chòi #DiSản"><meta property="og:image" content="https://cdn.example/fb.jpg">')) as typeof fetch;
 for(const url of ['https://www.facebook.com/share/p/1Pwrm5qQEF/','https://www.facebook.com/example/posts/123','https://www.tiktok.com/@example/video/123']){const meta=await analyzePublicLink(url,fetcher);assert.equal(meta.extractionQuality,'complete');assert.ok(meta.caption);assert.ok(meta.thumbnailUrl);assert.equal(meta.hashtags.length,1);}
});
test('blocked platform returns empty fields, Vietnamese manual message; redirects cannot target arbitrary hosts',async()=>{
 const meta=await analyzePublicLink('https://www.facebook.com/share/p/abc/',(async()=>new Response('blocked',{status:403})) as typeof fetch);
 assert.equal(meta.caption,'');assert.equal(meta.thumbnailUrl,'');assert.match(meta.message,/thủ công/);
 await assert.rejects(()=>publicResponse('https://www.facebook.com/posts/1',u=>{if(new URL(u).hostname!=='www.facebook.com')throw Error('host');},(async()=>new Response(null,{status:302,headers:{location:'http://127.0.0.1'}})) as typeof fetch));
});
test('cloud preview/save persists, deduplicates, preserves other posts; unauthorized is blocked and failed save never succeeds',async()=>{
 let stored:any=[{id:'original',title:'Keep original'}],fail=false;
 const db={get:async()=>structuredClone(stored),compareAndSet:async(_k:any,_old:any,next:any)=>{if(fail)throw Error('storage');stored=structuredClone(next);return true;}} as unknown as CloudStore;
 const app=express();app.use(express.json());app.use('/api/posts',cloudSocial(db,(q,r,n)=>q.headers['x-test-admin']==='yes'?n():void r.sendStatus(401),u=>analyzePublicLink(u,(async()=>new Response('blocked',{status:403})) as typeof fetch)));app.get('/api/posts',(_q,r)=>r.json(stored));app.use((_e:any,_q:any,r:any,_n:any)=>r.status(503).json({success:false}));
 const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const port=(server.address() as any).port;const base=`http://127.0.0.1:${port}/api/posts`;
 try{
  assert.equal((await fetch(base)).status,200);
  assert.equal((await fetch(base+'/preview-metadata',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,401);
  const send=(path:string,body:any)=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json','x-test-admin':'yes'},body:JSON.stringify(body)});
  const url='https://www.facebook.com/share/p/test/';assert.equal((await send('/preview-metadata',{url})).status,200);
  assert.equal((await send('/analyze-and-save',{url})).status,422);
  let saved=await send('/analyze-and-save',{url,content_text:'Real manual #Festival',thumbnail_url:'/api/cms-images/id'});assert.equal(saved.status,200);assert.equal(stored.length,2);assert.equal(stored[1].title,'Keep original');
  saved=await send('/analyze-and-save',{url,content_text:'Updated'});assert.equal(saved.status,200);assert.equal(stored.length,2);assert.equal(stored[0].content_text,'Updated');assert.equal(stored[0].thumbnail_url,'/api/cms-images/id');
  fail=true;assert.equal((await send('/analyze-and-save',{url,content_text:'Fail'})).status,503);
 }finally{server.close();server.closeAllConnections();}
});

import {storePlatformThumbnail} from './cloudSocial.ts';
test('platform thumbnail writes bytes to Storage and a verified CMS reference, no local path or signed token persisted',async()=>{
 const original=globalThis.fetch;const writes:any[]=[];
 globalThis.fetch=(async()=>new Response(new Uint8Array([255,216,255,217]),{headers:{'content-type':'image/jpeg'}})) as typeof fetch;
 const db={request:async(route:any,init:any)=>{writes.push({route,init});return {};},put:async(key:any,value:any)=>writes.push({key,value})} as unknown as CloudStore;
 try{const url=await storePlatformThumbnail(db,'https://scontent.example.fbcdn.net/a.jpg');assert.match(url,/^\/api\/cms-images\//);assert.ok(writes[0].init.body instanceof Uint8Array);assert.equal(writes[1].value.verified,true);assert.match(writes[1].value.object,/^cms\/social\//);}finally{globalThis.fetch=original;}
});

test('cloud delete is authenticated, deletes only exact id, retries CAS conflicts and preserves failures',async()=>{
 let stored:any=[{id:'a',content_text:'delete test'},{id:'b',content_text:'keep'}],fail=false,conflicts=0;
 const db={get:async()=>structuredClone(stored),compareAndSet:async(_k:any,old:any,next:any)=>{if(fail)throw Error('storage');if(conflicts-->0){stored.push({id:'concurrent',content_text:'keep concurrent'});return false;}assert.deepEqual(old,stored);stored=structuredClone(next);return true;}} as unknown as CloudStore;
 const app=express();app.use('/api/posts',cloudSocial(db,(q,r,n)=>q.headers['x-test-admin']==='yes'?n():void r.sendStatus(401)));
 const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const base=`http://127.0.0.1:${(server.address() as any).port}/api/posts/`;
 const remove=(id:string,authorized=true)=>fetch(base+id,{method:'DELETE',headers:authorized?{'x-test-admin':'yes'}:{}});
 try{
  assert.equal((await remove('a',false)).status,401);assert.equal(stored.length,2);
  assert.equal((await remove('missing')).status,404);assert.equal(stored.length,2);
  fail=true;const error=await remove('a');assert.equal(error.status,503);assert.match((await error.json()).message,/Chưa xác nhận xóa bài/);assert.equal(stored.length,2);
  fail=false;conflicts=1;const response=await remove('a');assert.equal(response.status,200);assert.deepEqual(await response.json(),{success:true,deletedId:'a'});assert.deepEqual(stored.map((x:any)=>x.id),['b','concurrent']);
  assert.equal((await remove('a')).status,404);assert.equal(stored.length,2);
  conflicts=10;const busy=await remove('b');assert.equal(busy.status,409);assert.ok(stored.some((x:any)=>x.id==='b'));
 }finally{server.close();server.closeAllConnections();}
});
