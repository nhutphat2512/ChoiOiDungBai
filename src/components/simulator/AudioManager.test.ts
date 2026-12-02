import test from 'node:test';import assert from 'node:assert/strict';
import {SimulatorAudioManager} from './AudioManager.ts';
test('one completion per clip; stale events cannot finish the next call',async()=>{
 const manager=new SimulatorAudioManager();
 const element:any={pause(){},play:async()=>{},src:''};
 (manager as any).liveAudio=element;(manager as any).initContext=()=>{};
 let count=0;
 await manager.playPublishedCall('/first.mp3',()=>count++);
 const old=element.onended;old();old();assert.equal(count,1);
 await manager.playPublishedCall('/second.mp3',()=>count++);old();assert.equal(count,1);
 element.onended();element.onerror();assert.equal(count,2);
 await manager.playPublishedCall('/third.mp3',()=>count++);const cancelled=element.onended;manager.pauseLiveChant();cancelled();assert.equal(count,2);
});

test('cross-origin published calls use CORS and blocked playback can resume without skipping the verse',async()=>{
 const oldWindow=(globalThis as any).window,oldAudio=(globalThis as any).Audio;let blocked=true;let media:any;
 (globalThis as any).window={};(globalThis as any).Audio=class{crossOrigin='';src='';pause(){}play(){return blocked?Promise.reject(Object.assign(new Error('gesture required'),{name:'NotAllowedError'})):Promise.resolve();}constructor(){media=this;}};
 try{const manager=new SimulatorAudioManager();(manager as any).initContext=()=>{};assert.equal(media.crossOrigin,'anonymous');let ended=0;assert.equal(await manager.playPublishedCall('/api/game-resources/files/audio',()=>ended++),false);assert.equal(manager.needsGesture,true);assert.equal(ended,0);blocked=false;assert.equal(await manager.resumePublishedCall(),true);assert.equal(manager.needsGesture,false);media.onended();assert.equal(ended,1);manager.pauseLiveChant();}finally{if(oldWindow===undefined)delete (globalThis as any).window;else (globalThis as any).window=oldWindow;if(oldAudio===undefined)delete (globalThis as any).Audio;else (globalThis as any).Audio=oldAudio;}
});

test('a suspended WebAudio context requests a gesture even when media play itself resolves',async()=>{
 const manager=new SimulatorAudioManager();let paused=0;const context:any={state:'suspended',resume:async()=>{context.state='running';}};const media:any={pause(){paused++;},play:async()=>{},src:''};(manager as any).liveAudio=media;(manager as any).ctx=context;(manager as any).initContext=()=>{};let ended=0;assert.equal(await manager.playPublishedCall('/audio.mp3',()=>ended++),false);assert.equal(manager.needsGesture,true);assert.ok(paused>0);assert.equal(ended,0);assert.equal(await manager.resumePublishedCall(),true);media.onended();assert.equal(ended,1);
});

test('prefetched intro chains to the cached call without another network request; failed calls retry with a fresh completion handler',async()=>{
 const previous=globalThis.fetch;let requests=0;globalThis.fetch=(async()=>{requests++;return new Response(new Uint8Array([1,2,3]),{headers:{'Content-Type':'audio/mpeg'}});}) as any;
 try{const manager=new SimulatorAudioManager();const sources:string[]=[];const media:any={src:'',duration:15,currentTime:0,pause(){},play:async()=>{sources.push(media.src);}};(manager as any).liveAudio=media;(manager as any).initContext=()=>{};assert.equal(await manager.preloadPublishedCall('/next.mp3'),true);let complete=0;await manager.playPublishedCall('/intro.mp3',()=>{void manager.playPublishedCall('/next.mp3',()=>complete++);});media.onended();await Promise.resolve();assert.equal(requests,1);assert.ok(sources[1].startsWith('blob:'));media.onended();assert.equal(complete,1);let failures=0,success=0;await manager.playPublishedCall('/retry.mp3',failed=>{if(failed)failures++;else success++;});media.onerror();assert.equal(failures,1);assert.equal(success,0);assert.equal(await manager.retryPublishedCall(),true);media.onended();assert.equal(success,1);manager.pauseLiveChant();(manager as any).audioCache.dispose();}finally{globalThis.fetch=previous;}
});

test('continuous 48-second opening plus Hương never completes at the former 15-second cut',async()=>{
 const manager=new SimulatorAudioManager();const media:any={src:'',duration:48,currentTime:0,pause(){},play:async()=>{}};
 (manager as any).liveAudio=media;(manager as any).initContext=()=>{};let completed=0;
 await manager.playPublishedCall('/original-huong.mp3',failed=>{assert.ok(!failed);completed++;});
 for(const time of [15,15.3,30,47.9]){media.currentTime=time;media.ontimeupdate();assert.equal(completed,0);assert.equal(media.currentTime,time,'no seeking/trimming');}
 media.onended();media.onended();assert.equal(completed,1);manager.pauseLiveChant();
});

test('synchronized media checks decoded duration, autoplay and starts at current authoritative offset',async()=>{
 const manager=new SimulatorAudioManager();let blocked=false;
 const media:any={src:'',duration:10,currentTime:0,readyState:4,muted:false,load(){},pause(){},play:async()=>{if(blocked)throw Object.assign(Error('denied'),{name:'NotAllowedError'});}};
 (manager as any).liveAudio=media;(manager as any).audioCache={prepare:async()=>true,source:()=>'/cached.mp3',setActive(){}};(manager as any).initContext=()=>{};
 assert.equal(await manager.prepareSynchronizedCall('/audio',99),false);
 blocked=true;assert.equal(await manager.prepareSynchronizedCall('/audio',10),false);assert.equal(manager.needsGesture,true);
 blocked=false;assert.equal(await manager.prepareSynchronizedCall('/audio',10),true);assert.equal(media.currentTime,0);assert.equal(media.muted,false);
 assert.equal(await manager.playPublishedCall('/audio',undefined,undefined,()=>2.5),true);assert.equal(media.currentTime,2.5);
 manager.pauseLiveChant();
});

test('initial seek waiting does not restart a synchronized call; sustained buffering does',async(t)=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const manager=new SimulatorAudioManager();let blocked=0;
 const media:any={src:'',currentTime:0,readyState:4,paused:false,pause(){this.paused=true;},play:async()=>{media.paused=false;}};
 (manager as any).liveAudio=media;(manager as any).initContext=()=>{};
 await manager.playPublishedCall('/timed',undefined,undefined,()=>0,()=>blocked++);
 media.onwaiting();t.mock.timers.tick(350);assert.equal(blocked,0);
 media.readyState=1;media.onwaiting();t.mock.timers.tick(349);assert.equal(blocked,0);t.mock.timers.tick(1);assert.equal(blocked,1);
 media.onwaiting();manager.pauseLiveChant();t.mock.timers.tick(350);assert.equal(blocked,1,'stale buffering cannot restart another call');
});

test('play resolving slowly never seeks over the first spoken syllable',async()=>{
 const manager=new SimulatorAudioManager();let offset=0;const media:any={src:'/cached',currentTime:0,duration:60,paused:true,pause(){this.paused=true;},play:async()=>{offset=.8;media.currentTime=.02;media.paused=false;}};
 (manager as any).liveAudio=media;(manager as any).audioCache={source:()=>'/cached',setActive(){}};(manager as any).initContext=()=>{};
 assert.equal(await manager.playPublishedCall('/verse',undefined,undefined,()=>offset),true);assert.equal(media.currentTime,.02);manager.pauseLiveChant();
});
