import type {OnlineSession} from './client.ts';
import type {SimulatorAudioManager} from '../components/simulator/AudioManager.ts';
/** Server barrier + monotonic clock. A failed listener restarts the shared call, never loses its claim window. */
export class ChantSynchronizer {
 private key=''; private stopped=false; private preparing=false; private prepared=false; private playing=false;private ended=false;private acking=false;private blocked=false;private lastCorrection=0;private latest?:OnlineSession;
 constructor(private audio:()=>SimulatorAudioManager|null){}
 private async prepare(){
  const online=this.latest,call=online?.view.game.call,manager=this.audio();
  if(!online||!call?.id||!manager||this.preparing)return;
  const key=this.key;this.preparing=true;online.client.audioStatus='Đang tải và chuẩn bị audio…';
  try{
   const ok=await manager.prepareSynchronizedCall(call.card.audioUrl||'',call.duration||0);
   if(this.stopped||this.key!==key)return;
   if(!ok){online.client.audioStatus='Bấm Sẵn sàng nghe để cho phép âm thanh hoặc tải lại.';await this.block();return;}
   this.prepared=true;this.blocked=false;
   await online.client.action('audio-ready',{callId:key});online.client.audioStatus='Đã sẵn sàng nghe; đang chờ các bạn.';
  }catch{if(this.key===key)online.client.audioStatus='Chưa chuẩn bị được audio. Bấm Sẵn sàng nghe để thử lại.';}
  finally{if(this.key===key)this.preparing=false;}
 }
 private async block(){
  if(this.blocked||this.stopped)return;this.blocked=true;
  const online=this.latest,key=this.key;this.audio()?.pauseLiveChant();
  try{await online?.client.action('audio-blocked',{callId:key});}catch{}
 }
 update(online:OnlineSession){
  this.latest=online;const call=online.view.game.call,manager=this.audio();
  online.client.retryAudio=async()=>{if(this.latest?.view.game.call?.phase!=="preparing")return;this.prepared=false;this.blocked=false;await this.prepare();};
  if(!call?.id||!manager){return;}
  if(this.key!==call.id){this.audio()?.pauseLiveChant();this.key=call.id;this.preparing=false;this.prepared=false;this.playing=false;this.ended=false;this.acking=false;this.blocked=false;}
  if(call.phase==='preparing') {if(!this.preparing&&!this.prepared&&!this.blocked)void this.prepare();return;}
  if(call.phase!=='chant')return;
  const now=online.client.serverTime(),offset=()=>Math.max(0,(online.client.serverTime()-call.startedAt)/1000);
  if(!this.prepared){void this.block();return;}
  if(now<call.startedAt){online.client.audioStatus='Sắp phát cùng phòng…';return;}
  if(!this.playing && now-call.startedAt>250){online.client.audioStatus='Nhận lịch phát muộn; phòng đang chuẩn bị lại để nghe công bằng.';void this.block();return;}
  if(!this.playing){
   this.playing=true;const key=this.key;
   void manager.playPublishedCall(call.card.audioUrl,failed=>{if(this.key!==key||this.stopped)return;if(failed)void this.block();else this.ended=true;},undefined,offset,()=>void this.block()).then(ok=>{if(!ok&&this.key===key)void this.block();});
   online.client.audioStatus='Đang nghe câu thai cùng phòng';
  }
  if(this.playing&&!this.ended&&now-this.lastCorrection>500){
   this.lastCorrection=now;const status=manager.getStatus();
   if(status.isLiveChantPlaying&&Math.abs(status.liveChantTime-offset())>.25)manager.seekLiveChant(offset());
  }
  if(this.ended&&!this.acking&&now>=call.startedAt+(call.duration||0)*1000){
   this.acking=true;const key=this.key;
   void online.client.action('ack',{callId:key}).then(()=>{online.client.audioStatus='Đã nghe xong; chờ cả phòng.';}).catch(()=>{if(this.key===key)this.acking=false;});
  }
 }
 dispose(){this.stopped=true;this.audio()?.pauseLiveChant();}
}
