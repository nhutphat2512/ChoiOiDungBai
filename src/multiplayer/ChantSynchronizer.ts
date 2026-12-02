import type {OnlineSession} from './client.ts';
import type {SimulatorAudioManager} from '../components/simulator/AudioManager.ts';
/** Shared server timeline, independent local playback. No listener can hold or restart the room. */
export class ChantSynchronizer {
 private pump:ReturnType<typeof setInterval>|undefined;
 private startTimer:ReturnType<typeof setTimeout>|undefined;
 private key='';private stopped=false;private playing=false;private failed=false;
 private ended=false;private acking=false;private preludePlayed=false;private latest?:OnlineSession;
 constructor(private audio:()=>SimulatorAudioManager|null){}
 private localFailure(){
  if(this.stopped)return;
  this.failed=true;
  if(this.latest){this.latest.client.audioNeedsRetry=true;this.latest.client.audioStatus='Máy này chưa phát được âm thanh. Bấm Thử lại âm thanh; ván vẫn tiếp tục.';}
 }
 update(online:OnlineSession){
  this.latest=online;
  if(!this.pump)this.pump=setInterval(()=>{if(!this.stopped&&this.latest)this.update(this.latest);},50);
  const manager=this.audio(),call=online.view.game.call;
  online.client.retryAudio=async()=>{
   const audio=this.audio();if(!audio)return;
   const unlocked=await audio.unlockForGesture().catch(()=>false);if(this.stopped)return;
   if(!unlocked){this.localFailure();return;}
   this.failed=false;this.playing=false;this.ended=false;
   online.client.audioNeedsRetry=false;if(this.latest)this.update(this.latest);
  };
  if(!call?.id||!manager)return;
  if(this.key!==call.id){
   if(this.startTimer)clearTimeout(this.startTimer);this.startTimer=undefined;
   manager.pauseLiveChant();manager.stopPrelude?.();
   this.key=call.id;this.playing=false;this.failed=false;this.ended=false;this.acking=false;this.preludePlayed=false;
   online.client.audioNeedsRetry=false;online.client.audioStatus='';
   // Cache when possible, but never wait for a download/autoplay probe before scheduling.
   void manager.preloadPublishedCall(call.card.audioUrl).catch(()=>{});
   if(call.prelude)void manager.preparePrelude(call.prelude.url).catch(()=>{});
  }
  if(call.phase!=='chant')return;
  const now=online.client.serverTime(),end=call.startedAt+(call.duration||0)*1000;
  if(!call.startedAt)return; // Compatibility while an old room migrates on the server.
  if(now>=end&&!this.playing){online.client.audioStatus='Câu này đã kết thúc; âm thanh sẽ tiếp tục ở câu sau.';return;}
  if(call.prelude&&!this.preludePlayed&&now>=call.startedAt-call.prelude.duration*1000&&now<call.startedAt){
   this.preludePlayed=true;void manager.playPrelude().catch(()=>false);
  }
  if(now<call.startedAt){
   online.client.audioStatus='Sắp phát câu thai…';
   if(!this.startTimer)this.startTimer=setTimeout(()=>{this.startTimer=undefined;if(!this.stopped&&this.latest)this.update(this.latest);},Math.max(1,call.startedAt-now));
   return;
  }
  if(!this.playing&&!this.failed){
   this.playing=true;manager.stopPrelude?.();const key=this.key;
   const offset=()=>Math.max(0,(online.client.serverTime()-call.startedAt)/1000);
   void manager.playPublishedCall(call.card.audioUrl,failed=>{
    if(this.stopped||this.key!==key)return;
    if(failed)this.localFailure();else this.ended=true;
   },undefined,offset,()=>{if(this.key===key&&!this.failed)online.client.audioStatus='Máy này đang tải âm thanh…';}).then(ok=>{
    if(this.stopped||this.key!==key)return;
    if(!ok)this.localFailure();else online.client.audioStatus='Đang nghe câu thai';
   }).catch(()=>{if(this.key===key)this.localFailure();});
  }
  // ACK is diagnostic only; the room opens claims from its timeline even if this device fails.
  if(this.ended&&!this.acking&&now>=end){
   this.acking=true;const key=this.key;
   void online.client.action('ack',{callId:key}).catch(()=>{if(this.key===key)this.acking=false;});
  }
 }
 dispose(){this.stopped=true;if(this.pump)clearInterval(this.pump);if(this.startTimer)clearTimeout(this.startTimer);this.audio()?.stopPrelude?.();this.audio()?.pauseLiveChant();}
}
