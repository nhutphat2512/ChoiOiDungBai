import test from 'node:test';import assert from 'node:assert/strict';
import {hasAdminSessionHint,setAdminSessionHint,checkAdminSession} from './adminSession.ts';
test('session hint gates guest refresh and is never server authorization',async()=>{
 const values=new Map<string,string>();const storage={getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>{values.set(k,v)},removeItem:(k:string)=>{values.delete(k)}};
 let requests=0;const fetcher=(async()=>{requests++;return new Response(null,{status:401})}) as typeof fetch;
 if(hasAdminSessionHint(storage))await checkAdminSession(fetcher);assert.equal(requests,0);
 setAdminSessionHint(storage,true);assert.equal(hasAdminSessionHint(storage),true);
 assert.equal(await checkAdminSession(fetcher),false);assert.equal(requests,1);
 setAdminSessionHint(storage,false);assert.equal(hasAdminSessionHint(storage),false);
 assert.equal(await checkAdminSession((async()=>new Response(null,{status:200})) as typeof fetch),true);
});
