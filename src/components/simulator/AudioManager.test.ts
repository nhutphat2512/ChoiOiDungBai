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
