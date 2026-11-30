import test from 'node:test';import assert from 'node:assert/strict';import express from 'express';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {installWebsiteUpdates} from './websiteUpdates.ts';import {jsonDocuments} from './jsonDocuments.ts';import {roleGrants} from '../src/utils/permissions.ts';import {emptyUpdate} from '../src/experience/updates.ts';
test('updates use persistent document CAS; permissions, draft visibility, publish/hide/delete and conflicts survive reload',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'choioi-updates-test-'));
 const serve=()=>{const app=express();app.use(express.json());const db=jsonDocuments(dir,()=>[]);installWebsiteUpdates(app,db,(q:any,r,n)=>{const role=q.headers['x-test-role'];if(!role||!(role in roleGrants))return void r.sendStatus(401);q.admin={id:role,role,grants:roleGrants[role as keyof typeof roleGrants]};n();});const server=app.listen(0,'127.0.0.1');return {server,base:()=>`http://127.0.0.1:${(server.address() as any).port}`};};
 let s=serve();await new Promise<void>(r=>s.server.once('listening',()=>r()));
 const call=async(url:string,method='GET',body?:any,role='admin',origin?:string)=>fetch(s.base()+url,{method,headers:{'Content-Type':'application/json',...(role?{'x-test-role':role}:{}),...(origin?{Origin:origin}:{})},...(body?{body:JSON.stringify(body)}:{})});
 try{
  assert.equal((await call('/api/admin/updates','GET',undefined,'')).status,401);
  const draft={...emptyUpdate(),title:'Kiểm thử lưu CMS',version:'1.0',summary:'Dữ liệu kiểm thử, không công bố production.'};
  assert.equal((await call('/api/admin/updates','PUT',draft,'reviewer')).status,403);
  let response=await call('/api/admin/updates','PUT',draft,'editor');assert.equal(response.status,200);let item=(await response.json()).item;
  assert.equal((await(await call('/api/updates')).json()).items.length,0);
  assert.equal((await call('/api/admin/updates','PUT',{...item,status:'published'},'editor')).status,403);
  item=(await(await call('/api/admin/updates','PUT',{...item,status:'published'})).json()).item;
  assert.equal((await(await call('/api/updates')).json()).items[0].title,draft.title);
  assert.equal((await call('/api/admin/updates','PUT',{...item,title:'Unauthorized'},'editor')).status,403);
  assert.equal((await call('/api/admin/updates','PUT',{...item,revision:0})).status,409);
  assert.equal((await call('/api/admin/updates','PUT',{...item,image:'javascript:alert(1)'})).status,400);
  assert.equal((await call('/api/admin/updates','PUT',item,'admin','https://malicious.example')).status,403);
  s.server.closeAllConnections();await new Promise<void>(r=>s.server.close(()=>r()));s=serve();await new Promise<void>(r=>s.server.once('listening',()=>r()));
  assert.equal((await(await call('/api/updates')).json()).items[0].id,item.id,'published state persists across process adapter reload');
  item=(await(await call('/api/admin/updates','PUT',{...item,status:'hidden'})).json()).item;
  assert.equal((await(await call('/api/updates')).json()).items.length,0);
  assert.equal((await call('/api/admin/updates/'+item.id,'DELETE',{revision:item.revision},'editor')).status,403);
  assert.equal((await call('/api/admin/updates/'+item.id,'DELETE',{revision:item.revision})).status,200);
  assert.equal((await(await call('/api/admin/updates')).json()).items.length,0);
 }finally{s.server.closeAllConnections();await new Promise<void>(r=>s.server.close(()=>r()));fs.rmSync(dir,{recursive:true,force:true});}
});
