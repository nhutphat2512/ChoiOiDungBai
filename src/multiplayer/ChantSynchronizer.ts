import type {OnlineSession} from './client.ts';
import type {SimulatorAudioManager} from '../components/simulator/AudioManager.ts';
/** Server barrier + monotonic clock. A failed listener restarts the shared call, never loses its claim window. */
export class ChantSynchronizer {
 private pump:ReturnType<typeof setInterval>|undefined;
 private startTimer:ReturnType<typeof setTimeout>|undefined;
 private confirmationRetryAt=0;private preludePlayed=false;private confirming=false;private key=''; private stopped=false; private preparing=false; private prepared=false; private playing=false;private ended=false;private acking=false;private blocked=false;private lastCorrection=0;private latest?:OnlineSession;
 constructor(private audio:()=>SimulatorAudioManager|null){}
 private async prepare(){
  const online=this.latest,call=online?.view.game.call,manager=this.audio();
  if(!online||!call?.id||!manager||this.preparing)return;
  const key=this.key;this.preparing=true;online.client.audioStatus='Đang tải và chuẩn bị audio…';
  try{
   const preludeOk=!call.prelude||await manager.preparePrelude(call.prelude.url);
   const ok=preludeOk&&await manager.prepareSynchronizedCall(call.card.audioUrl||'',call.duration||0);
   if(this.stopped||this.key!==key)return;
   if(!ok){online.client.audioNeedsRetry=true;online.client.audioStatus='Bấm Thử lại âm thanh để cho phép âm thanh hoặc tải lại.';await this.block();return;}
   // The last ready response may publish the chant before this await resumes.
   this.prepared=true;
   await online.client.action('audio-ready',{callId:key,scheduleHandshake:true});
   if(this.stopped||this.key!==key)return;this.prepared=true;this.blocked=false;online.client.audioNeedsRetry=false;online.client.audioStatus='Đã sẵn sàng nghe; đang chờ các bạn.';
  }catch{if(this.key===key){this.prepared=false;online.client.audioNeedsRetry=true;online.client.audioStatus='Chưa chuẩn bị được audio. Bấm Thử lại âm thanh để thử lại.';await this.block();}}
  finally{if(this.key===key)this.preparing=false;}
 }
 private async block(){
  if(this.blocked||this.stopped)return;this.blocked=true;
  const online=this.latest,key=this.key;if(online)online.client.audioNeedsRetry=true;this.audio()?.pauseLiveChant();
  try{await online?.client.action('audio-blocked',{callId:key});}catch{}
 }
 update(online:OnlineSession){
  this.latest=online;if(!this.pump)this.pump=setInterval(()=>{if(!this.stopped&&this.latest)this.update(this.latest);},50);const call=online.view.game.call,manager=this.audio();
  online.client.retryAudio=async()=>{
   const manager=this.audio();if(manager?.unlockForGesture)await manager.unlockForGesture();
   if(this.latest?.view.game.call?.phase==='chant'){this.blocked=false;await this.block();return;}
   if(this.latest?.view.game.call?.phase!=="preparing")return;
   this.prepared=false;this.blocked=false;await this.prepare();
  };
  if(!call?.id||!manager){return;}
  if(this.key!==call.id){if(this.startTimer)clearTimeout(this.startTimer);this.startTimer=undefined;this.audio()?.pauseLiveChant();this.key=call.id;this.confirmationRetryAt=0;this.audio()?.stopPrelude?.();this.preludePlayed=false;this.confirming=false;this.preparing=false;this.prepared=false;this.playing=false;this.ended=false;this.acking=false;this.blocked=false;online.client.audioNeedsRetry=false;}
  if(call.phase==='preparing') {if(!this.preparing&&!this.prepared&&!this.blocked)void this.prepare();return;}
  if(call.phase!=='chant')return;
  const now=online.client.serverTime(),offset=()=>Math.max(0,(online.client.serverTime()-call.startedAt)/1000);
  if(!this.prepared){void this.block();return;}
  if(call.scheduleConfirmed){
   const self=online.view.selfId;
   if(!call.scheduleConfirmed.includes(self)&&!this.confirming&&now>=this.confirmationRetryAt){this.confirming=true;void online.client.action('audio-scheduled',{callId:this.key}).catch(()=>{this.confirming=false;this.confirmationRetryAt=online.client.serverTime()+1000;});}
   const listeners=online.view.members.filter(m=>!m.bot&&!m.departed);
   if(listeners.some(m=>!call.scheduleConfirmed!.includes(m.id))){online.client.audioStatus='Đang đồng bộ lịch phát cả phòng…';return;}
  }
  if(call.prelude&&!this.preludePlayed&&now>=call.startedAt-call.prelude.duration*1000){this.preludePlayed=true;void manager.playPrelude().then(ok=>{if(!ok)void this.block();});}
  if(now<call.startedAt){online.client.audioStatus='Sắp phát cùng phòng…';if(!this.startTimer)this.startTimer=setTimeout(()=>{this.startTimer=undefined;if(!this.stopped&&this.latest)this.update(this.latest);},Math.max(1,call.startedAt-now));return;}
  if(!this.playing && now-call.startedAt>150){online.client.audioStatus='Nhận lịch phát muộn; phòng đang chuẩn bị lại để nghe công bằng.';void this.block();return;}
  if(!this.playing){
   manager.stopPrelude?.();this.playing=true;const key=this.key;
   void manager.playPublishedCall(call.card.audioUrl,failed=>{if(this.key!==key||this.stopped)return;if(failed)void this.block();else this.ended=true;},undefined,offset,()=>void this.block()).then(ok=>{if(!ok&&this.key===key)void this.block();});
   online.client.audioStatus='Đang nghe câu thai cùng phòng';
  }
  if(this.playing&&!this.ended&&now-this.lastCorrection>500){
   this.lastCorrection=now;const status=manager.getStatus();
   if(status.isLiveChantPlaying&&now-call.startedAt>2000){const drift=offset()-status.liveChantTime;manager.setLiveRate?.(Math.abs(drift)>.12?(drift>0?1.02:.98):1);}
  }
  if(this.ended&&!this.acking&&now>=call.startedAt+(call.duration||0)*1000){
   this.acking=true;const key=this.key;
   void online.client.action('ack',{callId:key}).then(()=>{online.client.audioStatus='Đã nghe xong; chờ cả phòng.';}).catch(()=>{if(this.key===key)this.acking=false;});
  }
 }
 dispose(){this.stopped=true;if(this.pump)clearInterval(this.pump);this.audio()?.stopPrelude?.();if(this.startTimer)clearTimeout(this.startTimer);this.audio()?.pauseLiveChant();}
}
