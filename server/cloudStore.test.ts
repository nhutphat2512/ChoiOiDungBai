import test from 'node:test';
import assert from 'node:assert/strict';
import {CloudStore,CloudRequestError} from './cloudStore.ts';

test('CAS inserts only if absent, conditional PATCH compares entire JSON; stale writes return false',async()=>{
 const store=new CloudStore('https://example.supabase.co','test-only');
 const requests:{route:string;init:RequestInit}[]=[];let result:any=[{key:'posts'}];
 store.request=async(route,init={})=>{requests.push({route,init});return result;};
 assert.equal(await store.compareAndSet('posts',null,[{id:'first'}]),true);
 assert.equal(requests[0].init.method,'POST');assert.ok(!requests[0].route.includes('on_conflict'),'no overwrite/upsert on create');
 const old=[{id:'first',caption:'original'}];
 assert.equal(await store.compareAndSet('posts',old,[{id:'first',caption:'updated'}]),true);
 const request=requests[1];assert.equal(request.init.method,'PATCH');const url=new URL(request.route,store.url);
 assert.equal(url.searchParams.get('key'),'eq.posts');assert.equal(url.searchParams.get('value'),'eq.'+JSON.stringify(old));
 result=[];assert.equal(await store.compareAndSet('posts',old,[]),false);
});
test('CAS create conflict returns false, database failures propagate rather than report successful save',async()=>{
 const store=new CloudStore('https://example.supabase.co','test-only');
 store.request=async()=>{throw new CloudRequestError(409);};assert.equal(await store.compareAndSet('posts',null,[]),false);
 store.request=async()=>{throw new CloudRequestError(403);};await assert.rejects(()=>store.compareAndSet('posts',null,[]),CloudRequestError);
 await assert.rejects(()=>store.compareAndSet('posts',[],[]),CloudRequestError);
});
