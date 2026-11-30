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
