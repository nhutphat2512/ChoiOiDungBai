import test from 'node:test';import assert from 'node:assert/strict';import {ChantSynchronizer} from '../multiplayer/ChantSynchronizer.ts';import {RoomClient} from '../multiplayer/client.ts';
const flush=()=>new Promise(r=>setImmediate(r));
function session(now:()=>number,call:any){const actions:string[]=[];return{view:{game:{call}},client:{audioNeedsRetry:false,audioStatus:'',serverTime:now,action:async(type:string)=>{actions.push(type);},retryAudio:undefined as undefined|(()=>Promise<void>)},actions};}
function audio(overrides:any={}){return{pauseLiveChant(){},stopPrelude(){},preloadPublishedCall:async()=>true,preparePrelude:async()=>true,unlockForGesture:async()=>true,playPublishedCall:async()=>true,...overrides}as any;}
test('nine listeners start independently even if one download never resolves and another autoplay fails',async(t)=>{
 t.mock.timers.enable({apis:['setInterval','setTimeout']});let now=1000;const plays:number[]=[],syncs:ChantSynchronizer[]=[];
 const sessions=Array.from({length:9},()=>session(()=>now,{id:'one',phase:'chant',startedAt:5000,duration:20,card:{audioUrl:'/real'}}));
 try{sessions.forEach((s,i)=>{const sync=new ChantSynchronizer(()=>audio({preloadPublishedCall:i===4?()=>new Promise(()=>{}):async()=>true,playPublishedCall:async()=>{plays.push(i);return i!==5;}}));syncs.push(sync);sync.update(s as any);});now=5000;t.mock.timers.tick(50);await flush();assert.equal(new Set(plays).size,9);assert.equal(sessions[5].client.audioNeedsRetry,true);assert.ok(sessions.every(s=>s.actions.length===0));}finally{syncs.forEach(s=>s.dispose());}
});
test('late schedule plays at the current shared offset without blocking or restarting anyone',async()=>{
 let now=8000,offset=-1;const s=session(()=>now,{id:'late',phase:'chant',startedAt:5000,duration:20,card:{audioUrl:'/a'}}),sync=new ChantSynchronizer(()=>audio({playPublishedCall:async(_u:any,_e:any,_p:any,getOffset:any)=>{offset=getOffset();return true;}}));
 try{sync.update(s as any);await flush();assert.equal(offset,3);assert.deepEqual(s.actions,[]);assert.equal(s.client.audioNeedsRetry,false);}finally{sync.dispose();}
});
test('retry is local, uses the current timeline and next call plays automatically after local failure',async()=>{
 let now=5000,fail=true,plays=0;const call:any={id:'first',phase:'chant',startedAt:5000,duration:20,card:{audioUrl:'/a'}},s=session(()=>now,call),sync=new ChantSynchronizer(()=>audio({playPublishedCall:async()=>{plays++;return !fail;}}));
 try{sync.update(s as any);await flush();assert.equal(s.client.audioNeedsRetry,true);fail=false;await s.client.retryAudio!();await flush();assert.equal(plays,2);assert.equal(s.client.audioNeedsRetry,false);call.id='second';call.startedAt=now;sync.update(s as any);await flush();assert.equal(plays,3);assert.deepEqual(s.actions,[]);}finally{sync.dispose();}
});
test('Bình Định scheduled drum is followed by the first full verse without a remote audio barrier',async()=>{
 let now=5000;const events:string[]=[],s=session(()=>now,{id:'bd',phase:'chant',startedAt:9000,duration:60.6,prelude:{url:'/drum',duration:4},card:{audioUrl:'/verse'}}),sync=new ChantSynchronizer(()=>audio({playPrelude:async()=>{events.push('drum');return true;},playPublishedCall:async()=>{events.push('verse');return true;}}));
 try{sync.update(s as any);await flush();assert.deepEqual(events,['drum']);now=9000;sync.update(s as any);await flush();assert.deepEqual(events,['drum','verse']);assert.deepEqual(s.actions,[]);}finally{sync.dispose();}
});
test('expired chant is not replayed from the beginning when a device returns late',async()=>{
 const s=session(()=>40000,{id:'old',phase:'chant',startedAt:5000,duration:20,card:{audioUrl:'/a'}});let plays=0;const sync=new ChantSynchronizer(()=>audio({playPublishedCall:async()=>{plays++;return true;}}));try{sync.update(s as any);await flush();assert.equal(plays,0);assert.deepEqual(s.actions,[]);}finally{sync.dispose();}
});
test('estimated server clock advances on monotonic performance time, not a user-edited wall clock',()=>{
 const c:any=Object.create(RoomClient.prototype);c.clockValue=1000;c.clockAt=performance.now();const old=Date.now;
 try{Date.now=()=>9999999999999;const time=c.serverTime();assert.ok(time>=1000&&time<1100);}finally{Date.now=old;}
});

test('an unresponsive multiplayer API has a bounded timeout rather than an endless busy state',async(t)=>{
 t.mock.timers.enable({apis:['setTimeout']});const previous=globalThis.fetch;
 globalThis.fetch=((_url:any,options:any)=>new Promise((_resolve,reject)=>options.signal.addEventListener('abort',()=>reject(Object.assign(Error('aborted'),{name:'AbortError'})))))as any;
 try{const {multiplayerRequest}=await import('../multiplayer/client.ts');const pending=assert.rejects(multiplayerRequest('rooms/example','POST',{type:'join'}),(e:any)=>e.code==='MULTIPLAYER_TIMEOUT');t.mock.timers.tick(15000);await pending;}finally{globalThis.fetch=previous;}
});


test('multiplayer HUD never lists another player as an audio blocker',async()=>{
 const React=await import('react'),{renderToStaticMarkup}=await import('react-dom/server'),{OnlineGameHud}=await import('../multiplayer/OnlineGameHud.tsx');
 const online:any={view:{selfId:'one',hostId:'one',mode:'hoi_an',members:[{id:'two',name:'Blocked player'}],cards:[{id:'a',name:'Quân A'}],game:{status:'playing',hands:{one:{ids:['a'],matched:[]}},winners:[],call:{id:'call',phase:'chant',startedAt:1000,duration:10,card:{id:'a'},claims:[],blocked:['two']}}},client:{serverTime:()=>2000,audioStatus:'Đang nghe câu thai',audioNeedsRetry:false}};
 const html=renderToStaticMarkup(React.createElement(OnlineGameHud,{online,busy:false,action:async()=>{}}));
 assert.ok(!html.includes('Đang chờ âm thanh'));assert.ok(!html.includes('Blocked player'));
});
