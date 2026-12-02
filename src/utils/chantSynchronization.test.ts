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

test('short schedule delivery delay does not restart the room and ready request failure remains retryable',async()=>{
 let now=1000,failReady=true,plays=0;const actions:string[]=[];
 const online:any={view:{game:{call:{id:'poll',duration:10,startedAt:2000,phase:'preparing',card:{audioUrl:'/a'}}}},client:{serverTime:()=>now,action:async(t:string)=>{actions.push(t);if(t==='audio-ready'&&failReady)throw Error('network');}}};
 const manager:any={pauseLiveChant(){},prepareSynchronizedCall:async()=>true,unlockForGesture:async()=>true,playPublishedCall:async()=>{plays++;return true;},getStatus:()=>({isLiveChantPlaying:true,liveChantTime:.6}),seekLiveChant(){}};
 const sync=new ChantSynchronizer(()=>manager);sync.update(online);await new Promise(r=>setImmediate(r));sync.update(online);await new Promise(r=>setImmediate(r));assert.equal(actions.filter(t=>t==='audio-ready').length,1,'failed request must not loop on every render frame');failReady=false;await online.client.retryAudio();assert.equal(actions.filter(t=>t==='audio-ready').length,2);
 online.view.game.call.phase='chant';now=2100;sync.update(online);await new Promise(r=>setImmediate(r));assert.equal(plays,1);assert.equal(actions.filter(t=>t==='audio-blocked').length,1,'normal polling does not add another block');
 await online.client.retryAudio();assert.equal(actions.at(-1),'audio-blocked');sync.dispose();
});

test('two listeners finish one call, both ACK, then prepare and finish the next without getting stuck',async()=>{
 let now=1000;const ready=new Set<string>(),acks=new Set<string>();let ends:Record<string,(failed?:boolean)=>void>={};
 const call:any={id:'round-1',duration:1,startedAt:5000,phase:'preparing',card:{audioUrl:'/a'}};
 const sessions=['one','two'].map(id=>({view:{game:{call}},client:{serverTime:()=>now,action:async(type:string,p:any)=>{assert.equal(p.callId,call.id);if(type==='audio-ready'){ready.add(id);if(ready.size===2)call.phase='chant';}if(type==='ack'){acks.add(id);if(acks.size===2)call.phase='claim';}}}}));
 const syncs=sessions.map((session,i)=>new ChantSynchronizer(()=>({pauseLiveChant(){},prepareSynchronizedCall:async()=>true,playPublishedCall:async(_url:any,done:any)=>{ends[String(i)]=done;return true;},getStatus:()=>({isLiveChantPlaying:true,liveChantTime:0}),seekLiveChant(){}}as any)));
 for(let round=1;round<=2;round++){
  syncs.forEach((s,i)=>s.update(sessions[i]as any));await new Promise(r=>setImmediate(r));assert.equal(call.phase,'chant');
  now=call.startedAt+100;syncs.forEach((s,i)=>s.update(sessions[i]as any));await new Promise(r=>setImmediate(r));assert.equal(Object.keys(ends).length,2);Object.values(ends).forEach(done=>done());now=call.startedAt+1000;
  syncs.forEach((s,i)=>s.update(sessions[i]as any));await new Promise(r=>setImmediate(r));assert.equal(call.phase,'claim');assert.equal(acks.size,2);
  if(round===1){ready.clear();acks.clear();ends={};Object.assign(call,{id:'round-2',phase:'preparing',startedAt:now+4000});}
 }
 syncs.forEach(s=>s.dispose());
});

test('five listeners confirm one shared schedule and play even when WebGL frames stop',async(t)=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});let now=1000;const ready=new Set<string>(),confirmed=new Set<string>(),plays:number[]=[],actions:string[]=[];
 const call:any={id:'five',duration:10,startedAt:0,phase:'preparing',ready:[],scheduleConfirmed:[],card:{audioUrl:'/real'}};
 const members=Array.from({length:5},(_,i)=>({id:String(i),bot:false}));
 const sessions=members.map((m,i)=>({view:{selfId:m.id,members,game:{call}},client:{serverTime:()=>now,action:async(type:string)=>{actions.push(type);if(type==='audio-ready'){ready.add(m.id);if(ready.size===5){call.phase='chant';call.startedAt=5000;}}if(type==='audio-scheduled'){confirmed.add(m.id);call.scheduleConfirmed=[...confirmed];if(confirmed.size===5)call.startedAt=6000;}}}}));
 const syncs=sessions.map((_,i)=>new ChantSynchronizer(()=>({pauseLiveChant(){},prepareSynchronizedCall:async()=>true,playPublishedCall:async()=>{plays.push(i);return true;},getStatus:()=>({isLiveChantPlaying:true,liveChantTime:0}),seekLiveChant(){}} as any)));
 try{
  syncs.forEach((s,i)=>s.update(sessions[i] as any));await new Promise(r=>setImmediate(r));
  // No more render/update calls: only the audio control timer runs.
  t.mock.timers.tick(50);await new Promise(r=>setImmediate(r));assert.equal(confirmed.size,5);assert.equal(plays.length,0);
  now=6000;t.mock.timers.tick(50);await new Promise(r=>setImmediate(r));assert.equal(new Set(plays).size,5);assert.equal(actions.includes('audio-blocked'),false);
 }finally{syncs.forEach(s=>s.dispose());}
});

test('the final audio-ready response can update the view before its promise returns without falsely blocking',async()=>{
 let sync:ChantSynchronizer;const actions:string[]=[];
 const call:any={id:'ready-race',phase:'preparing',duration:10,startedAt:5000,card:{audioUrl:'/a'}};
 const online:any={view:{game:{call}},client:{serverTime:()=>1000,action:async(type:string)=>{actions.push(type);if(type==='audio-ready'){call.phase='chant';sync.update(online);}}}};
 sync=new ChantSynchronizer(()=>({pauseLiveChant(){},prepareSynchronizedCall:async()=>true}as any));
 try{sync.update(online);await new Promise(r=>setImmediate(r));assert.deepEqual(actions,['audio-ready']);}finally{sync.dispose();}
});

test('Bình Định first call plays the four-second drum before the complete first verse',async()=>{
 let now=1000;const events:string[]=[];const call:any={id:'bd-first',phase:'preparing',duration:60.6,startedAt:9000,prelude:{url:'/drum.wav',duration:4},card:{audioUrl:'/full-tu-cang'}};
 const manager:any={pauseLiveChant(){},stopPrelude(){},preparePrelude:async()=>{events.push('prepare-drum');return true;},prepareSynchronizedCall:async()=>true,playPrelude:async()=>{events.push('drum');return true;},playPublishedCall:async()=>{events.push('verse');return true;},getStatus:()=>({isLiveChantPlaying:true,liveChantTime:0})};
 const session:any={view:{game:{call}},client:{serverTime:()=>now,action:async()=>{}}},sync=new ChantSynchronizer(()=>manager);
 try{sync.update(session);await new Promise(r=>setImmediate(r));call.phase='chant';now=5000;sync.update(session);await Promise.resolve();assert.deepEqual(events,['prepare-drum','drum']);now=9000;sync.update(session);await Promise.resolve();assert.deepEqual(events,['prepare-drum','drum','verse']);}finally{sync.dispose();}
});

test('an unresponsive multiplayer API has a bounded timeout rather than an endless busy state',async(t)=>{
 t.mock.timers.enable({apis:['setTimeout']});const previous=globalThis.fetch;
 globalThis.fetch=((_url:any,options:any)=>new Promise((_resolve,reject)=>options.signal.addEventListener('abort',()=>reject(Object.assign(Error('aborted'),{name:'AbortError'})))))as any;
 try{const {multiplayerRequest}=await import('../multiplayer/client.ts');const pending=assert.rejects(multiplayerRequest('rooms/example','POST',{type:'join'}),(e:any)=>e.code==='MULTIPLAYER_TIMEOUT');t.mock.timers.tick(15000);await pending;}finally{globalThis.fetch=previous;}
});
