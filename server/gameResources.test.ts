import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import { GameResourceStore, gameResourcesRouter, inspectFile } from './gameResources.ts';
import { installAdminAuth } from './adminAuth.ts';
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
const wav = Buffer.alloc(46); wav.write('RIFF'); wav.writeUInt32LE(38,4); wav.write('WAVEfmt ',8); wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(1,22); wav.writeUInt32LE(8000,24); wav.writeUInt32LE(16000,28); wav.writeUInt16LE(2,32); wav.writeUInt16LE(16,34); wav.write('data',36); wav.writeUInt32LE(2,40);
const draft = (kind: string, mode = 'hoi_an') => ({mode,kind,title:'Tài nguyên kiểm thử',text:'Nội dung DEMO kiểm thử',source:'',verification:'',isDemo:true,status:'draft',cardId:'',audioId:''});
test('HTTP: authentication, upload, publish, independent modes, reload/restart, revoke and delete', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(),'baichoi-test-'));
  const testPassword=crypto.randomBytes(24).toString('hex'),salt=crypto.randomBytes(16).toString('hex');
  fs.writeFileSync(path.join(directory,'admin_credentials.json'),JSON.stringify({salt,hash:crypto.scryptSync(testPassword,salt,64).toString('hex')}));
  const app = express(); app.use('/api/admin',express.json());
  const auth = installAdminAuth(app,directory);
  let store = new GameResourceStore(path.join(directory,'game'));
  app.use('/api/game-resources',gameResourcesRouter(store,auth.requireAdmin,auth.authenticated));
  const server = app.listen(0,'127.0.0.1'); await new Promise<void>(r=>server.once('listening',r));
  const base = `http://127.0.0.1:${(server.address() as any).port}`;
  let cookie = '';
  const req = (url:string, method='GET', body?:any, admin=true) => fetch(base+url,{method,headers:{...(admin && cookie ? {Cookie:cookie} : {}),...(body && !Buffer.isBuffer(body) ? {'Content-Type':'application/json'} : body ? {'Content-Type':'application/octet-stream'} : {})},body:body ? Buffer.isBuffer(body) ? new Uint8Array(body) : JSON.stringify(body) : undefined});
  const root = '/api/game-resources';
  try {
    assert.equal((await req(root+'/hoi_an')).status,401);
    assert.equal((await req('/api/admin/reset-password','POST',{newPassword:'bad-reset'})).status,401);
    assert.equal((await req('/api/admin/login','POST',{username:'admin',password:'incorrect'})).status,401);
    const login = await req('/api/admin/login','POST',{username:'admin',password:testPassword});
    assert.equal(login.status,200); cookie = login.headers.get('set-cookie')!.split(';')[0];
    assert.match(login.headers.get('set-cookie')!,/HttpOnly/i);
    let card = await (await req(root,'POST',draft('card'))).json();
    assert.equal((await req(`${root}/${card.id}/file?name=bad.png&revision=${card.revision}`,'PUT',Buffer.from('<script>bad</script>'))).status,400);
    assert.equal((await req(`${root}/${card.id}/file?name=a.png&revision=${card.revision}`,'PUT',png,false)).status,401);
    card = await (await req(`${root}/${card.id}/file?name=a.png&revision=${card.revision}`,'PUT',png)).json();
    assert.equal((await req(root+'/files/'+card.id,'GET',undefined,false)).status,401);
    assert.deepEqual(Buffer.from(await (await req(root+'/files/'+card.id)).arrayBuffer()),png);
    assert.equal((await req(root+'/'+card.id,'PUT',{...card,status:'published',isDemo:false})).status,400);
    card = await (await req(root+'/'+card.id,'PUT',{...card,status:'published'})).json();
    assert.equal(card.status,'published');
    let audio = await (await req(root,'POST',draft('audio'))).json();
    audio = await (await req(`${root}/${audio.id}/file?name=a.wav&revision=${audio.revision}`,'PUT',wav)).json();
    audio = await (await req(root+'/'+audio.id,'PUT',{...audio,status:'published'})).json();
    let chant = await (await req(root,'POST',{...draft('chant'),cardId:card.id,audioId:audio.id,status:'published'})).json();
    assert.equal(chant.status,'published');
    let second = await (await req(root,'POST',{...draft('chant'),title:'Câu thứ hai',cardId:card.id,audioId:audio.id,status:'published'})).json();
    assert.equal(second.status,'published');
    assert.equal((await req(root,'POST',{...draft('chant','binh_dinh'),cardId:card.id,audioId:audio.id})).status,400);
    assert.equal((await (await req(root+'/public/binh_dinh','GET',undefined,false)).json()).length,0);
    assert.equal((await (await req(root+'/public/hoi_an','GET',undefined,false)).json()).length,4);
    assert.equal((await req(`${root}/${card.id}?revision=${card.revision}`,'DELETE')).status,409);
    // Reopening the repository simulates a backend restart, not a browser cache.
    store = new GameResourceStore(path.join(directory,'game'));
    assert.equal(store.list('hoi_an',true).length,4);
    assert.deepEqual(fs.readFileSync(path.join(store.directory,'files',store.get(card.id).file!.storedName)),png);
    assert.equal((await req(root+'/'+card.id,'PUT',{...card,revision:0})).status,409);
    card = await (await req(`${root}/${card.id}/file?name=replaced.png&revision=${card.revision}`,'PUT',png)).json();
    assert.equal(card.status,'draft');
    assert.equal((await (await req(root+'/public/hoi_an','GET',undefined,false)).json()).length,1);
    assert.equal((await req(root+'/files/'+card.id,'GET',undefined,false)).status,401);
    const all = await (await req(root+'/hoi_an')).json();
    for (const c of all.filter((r:any)=>r.kind==='chant')) assert.equal((await req(`${root}/${c.id}?revision=${c.revision}`,'DELETE')).status,200);
    assert.equal((await req(`${root}/${card.id}?revision=${card.revision}`,'DELETE')).status,200);
    assert.equal((await req(root+'/files/'+card.id)).status,404);
    assert.equal((await req('/api/admin/reset-password','POST',{newPassword:'changed-test-secret'})).status,200);
    assert.equal((await req('/api/admin/session')).status,401);
    assert.equal((await req('/api/admin/login','POST',{username:'admin',password:testPassword})).status,401);
    assert.equal((await req('/api/admin/login','POST',{username:'admin',password:'changed-test-secret'})).status,200);
    assert.ok(fs.readFileSync(path.join(directory,'admin_credentials.json'),'utf8').includes('hash'));
    assert.ok(!fs.readFileSync(path.join(directory,'admin_credentials.json'),'utf8').includes('changed-test-secret'));
  } finally { server.closeAllConnections(); await new Promise<void>(r=>server.close(()=>r())); fs.rmSync(directory,{recursive:true,force:true}); }
});
test('file validation: extension, signature and size, PNG/WebP/MP3/WAV only',()=>{
  assert.equal(inspectFile(png,'image.PNG','card').mime,'image/png');
  assert.equal(inspectFile(wav,'audio.wav','audio').mime,'audio/wav');
  assert.throws(()=>inspectFile(png,'image.svg','card'));
  assert.throws(()=>inspectFile(png,'audio.mp3','audio'));
  assert.throws(()=>inspectFile(Buffer.concat([png,Buffer.alloc(8*1024*1024)]),'large.png','card'));
  assert.throws(()=>inspectFile(png,'image.png','chant'));
});

test('new HTTP server reads persisted published bytes after prior server closes', async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'baichoi-restart-'));
  const store=new GameResourceStore(dir);
  let image=store.save(draft('festival','binh_dinh'));
  image=store.upload(image.id,png,'demo.png',image.revision);
  image=store.save({...image,status:'published'},image.id);
  const readThroughServer=async(repository:GameResourceStore)=>{
    const app=express();app.use('/api/game-resources',gameResourcesRouter(repository,(_req,res)=>{res.sendStatus(401);},()=>false));
    const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
    const origin=`http://127.0.0.1:${(server.address() as any).port}/api/game-resources`;
    try {
      assert.equal((await (await fetch(origin+'/public/binh_dinh')).json())[0].id,image.id);
      assert.deepEqual(Buffer.from(await (await fetch(origin+'/files/'+image.id)).arrayBuffer()),png);
    } finally {server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));}
  };
  try {await readThroughServer(store);await readThroughServer(new GameResourceStore(dir));}
  finally {fs.rmSync(dir,{recursive:true,force:true});}
});
