import test from 'node:test';import assert from 'node:assert/strict';import {ChantSynchronizer} from '../multiplayer/ChantSynchronizer.ts';import {RoomClient} from '../multiplayer/client.ts';
test('synchronizer waits for preparation, shares deadline and ACKs only on actual ended after server duration',async()=>{
 let now=1000,ended:((failed?:boolean)=>void)|undefined,plays=0;const actions:any[]=[];
 const manager:any={pauseLiveChant(){},prepareSynchronizedCall:async()=>true,playPublishedCall:async(_url:any,done:any,_progress:any,offset:any)=>{ended=done;plays++;assert.equal(offset(),0);return true;},getStatus:()=>({isLiveChantPlaying:true,liveChantTime:0}),seekLiveChant(){}};
 const online:any={view:{game:{call:{id:'one',duration:1,startedAt:5000,phase:'preparing',card:{audioUrl:'/audio'}}}},client:{serverTime:()=>now,action:async(type:string,p:any)=>{actions.push([type,p.callId]);}}};
 const sync=new ChantSynchronizer(()=>manager);sync.update(online);await new Promise(r=>setImmediate(r));assert.deepEqual(actions,[['audio-ready','one']]);
 online.view.game.call.phase='chant';now=4900;sync.update(online);assert.equal(plays,0);now=5000;sync.update(online);await Promise.resolve();assert.equal(plays,1);ended?.();sync.update(online);assert.equal(actions.length,1);
 now=6000;sync.update(online);await Promise.resolve();assert.deepEqual(actions.at(-1),['ack','one']);sync.dispose();
});
test('late receive/autoplay failure holds the whole room rather than silently playing half a call',async()=>{
 const actions:string[]=[];const online:any={view:{game:{call:{id:'late',duration:10,startedAt:1000,phase:'preparing',card:{audioUrl:'/a'}}}},client:{serverTime:()=>5000,action:async(t:string)=>{actions.push(t);}}};
 const manager:any={pauseLiveChant(){},prepareSynchronizedCall:async()=>true,playPublishedCall:async()=>{throw Error('must not play from the beginning or skip half');}};
 const sync=new ChantSynchronizer(()=>manager);sync.update(online);await new Promise(r=>setImmediate(r));online.view.game.call.phase='chant';sync.update(online);await Promise.resolve();assert.deepEqual(actions,['audio-ready','audio-blocked']);sync.dispose();
});
test('estimated server clock advances on monotonic performance time, not a user-edited wall clock',()=>{
 const c:any=Object.create(RoomClient.prototype);c.clockValue=1000;c.clockAt=performance.now();const old=Date.now;
 try{Date.now=()=>9999999999999;const time=c.serverTime();assert.ok(time>=1000&&time<1100);}finally{Date.now=old;}
});

test('normal polling delay does not restart the room and ready request failure remains retryable',async()=>{
 let now=1000,failReady=true,plays=0;const actions:string[]=[];
 const online:any={view:{game:{call:{id:'poll',duration:10,startedAt:2000,phase:'preparing',card:{audioUrl:'/a'}}}},client:{serverTime:()=>now,action:async(t:string)=>{actions.push(t);if(t==='audio-ready'&&failReady)throw Error('network');}}};
 const manager:any={pauseLiveChant(){},prepareSynchronizedCall:async()=>true,unlockForGesture:async()=>true,playPublishedCall:async()=>{plays++;return true;},getStatus:()=>({isLiveChantPlaying:true,liveChantTime:.6}),seekLiveChant(){}};
 const sync=new ChantSynchronizer(()=>manager);sync.update(online);await new Promise(r=>setImmediate(r));sync.update(online);await new Promise(r=>setImmediate(r));assert.equal(actions.filter(t=>t==='audio-ready').length,1,'failed request must not loop on every render frame');failReady=false;await online.client.retryAudio();assert.equal(actions.filter(t=>t==='audio-ready').length,2);
 online.view.game.call.phase='chant';now=2600;sync.update(online);await new Promise(r=>setImmediate(r));assert.equal(plays,1);assert.equal(actions.filter(t=>t==='audio-blocked').length,1,'normal polling does not add another block');
 await online.client.retryAudio();assert.equal(actions.at(-1),'audio-blocked');sync.dispose();
});

test('two listeners finish one call, both ACK, then prepare and finish the next without getting stuck',async()=>{
 let now=1000;const ready=new Set<string>(),acks=new Set<string>();let ends:Record<string,(failed?:boolean)=>void>={};
 const call:any={id:'round-1',duration:1,startedAt:5000,phase:'preparing',card:{audioUrl:'/a'}};
 const sessions=['one','two'].map(id=>({view:{game:{call}},client:{serverTime:()=>now,action:async(type:string,p:any)=>{assert.equal(p.callId,call.id);if(type==='audio-ready'){ready.add(id);if(ready.size===2)call.phase='chant';}if(type==='ack'){acks.add(id);if(acks.size===2)call.phase='claim';}}}}));
 const syncs=sessions.map((session,i)=>new ChantSynchronizer(()=>({pauseLiveChant(){},prepareSynchronizedCall:async()=>true,playPublishedCall:async(_url:any,done:any)=>{ends[String(i)]=done;return true;},getStatus:()=>({isLiveChantPlaying:true,liveChantTime:0}),seekLiveChant(){}}as any)));
 for(let round=1;round<=2;round++){
  syncs.forEach((s,i)=>s.update(sessions[i]as any));await new Promise(r=>setImmediate(r));assert.equal(call.phase,'chant');
  now=call.startedAt+600;syncs.forEach((s,i)=>s.update(sessions[i]as any));await new Promise(r=>setImmediate(r));assert.equal(Object.keys(ends).length,2);Object.values(ends).forEach(done=>done());now=call.startedAt+1000;
  syncs.forEach((s,i)=>s.update(sessions[i]as any));await new Promise(r=>setImmediate(r));assert.equal(call.phase,'claim');assert.equal(acks.size,2);
  if(round===1){ready.clear();acks.clear();ends={};Object.assign(call,{id:'round-2',phase:'preparing',startedAt:now+4000});}
 }
 syncs.forEach(s=>s.dispose());
});
