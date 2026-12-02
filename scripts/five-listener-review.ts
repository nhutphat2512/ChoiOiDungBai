/** Isolated localhost QA: five actual AudioManagers, real HTTP members and shared server clock.
 * No accelerated playback, card/score overrides or production endpoints. */
import {SimulatorAudioManager} from '../src/components/simulator/AudioManager.ts';
import {ChantSynchronizer} from '../src/multiplayer/ChantSynchronizer.ts';
const root=document.querySelector('#root')!;
root.innerHTML='<h1>LOCAL QA · 5 bộ phát audio thật</h1><p>5 thành viên HTTP độc lập, không phải 5 thiết bị vật lý. Tự báo trúng quân hợp lệ để kiểm trọn ván, không tự cấp cờ.</p><select aria-label="Bản đồ"><option value="binh_dinh">Bình Định</option><option value="hoi_an">Hội An</option></select><select aria-label="Số người"><option value="5">5 người</option><option value="9">9 người</option></select><button id="start">Bắt đầu kiểm thử</button><button id="stop">Dừng QA</button><pre id="result"></pre><div id="listeners"></div>';
let stopped=false;const managers:SimulatorAudioManager[]=[],syncs:ChantSynchronizer[]=[],sessions:any[]=[],events:any[]=[];let timer:ReturnType<typeof setTimeout>|undefined;
const output=document.querySelector('#result')!;
const request=async(i:number,body?:object)=>{const sent=performance.now();const r=await fetch('/api/qa/five/'+i+'/room',{method:body?'POST':'GET',headers:{'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const view=await r.json();if(!r.ok)throw Error(view.message||String(r.status));return{view,sent,received:performance.now()};};
function accept(i:number,response:any){const session=sessions[i];if(response.view.revision<session.view.revision)return;session.view=response.view;session.client.view=response.view;session.at=response.received;session.clock=response.view.serverNow+(response.received-response.sent)/2;syncs[i].update(session);}
function report(){output.textContent=JSON.stringify({room:sessions[0]?.view.id,phases:sessions.map(s=>s.view.game.call?.phase),calls:sessions.map(s=>s.view.game.cursor),scores:sessions.map(s=>s.view.game.hands[s.view.selfId]?.matched.length||0),finished:sessions.every(s=>s.view.game.status==='finished'),rewarded:sessions.every(s=>s.view.game.rewarded),events},null,2);}
function stop(){stopped=true;if(timer)clearTimeout(timer);syncs.forEach(s=>s.dispose());managers.forEach(m=>m.dispose());}
document.querySelector<HTMLButtonElement>('#stop')!.onclick=stop;
document.querySelector<HTMLButtonElement>('#start')!.onclick=async()=>{
 const start=document.querySelector<HTMLButtonElement>('#start')!;start.disabled=true;
 try{
  // Unlock all contexts synchronously inside the same explicit click.
  const count=Number(document.querySelector<HTMLSelectElement>('[aria-label="Số người"]')!.value);
  for(let i=0;i<count;i++){const manager=new SimulatorAudioManager();managers.push(manager);void manager.unlockForGesture();}
  const views=await(await fetch('/api/qa/five/start',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({count,mode:document.querySelector<HTMLSelectElement>('[aria-label="Bản đồ"]')!.value})})).json();if(!Array.isArray(views))throw Error(views.message);
  views.forEach((view,i)=>{const element=document.createElement('p');document.querySelector('#listeners')!.append(element);let claimId='';
   const session:any={view,at:performance.now(),clock:view.serverNow};session.client={view,audioStatus:'',audioNeedsRetry:false,serverTime:()=>session.clock+performance.now()-session.at,action:async(type:string,extra={})=>{const response=await request(i,{type,...extra});accept(i,response);return response.view;}};
   sessions.push(session);syncs.push(new ChantSynchronizer(()=>managers[i]));
   const media=(managers[i] as any).liveAudio as HTMLAudioElement;media.controls=true;document.querySelector('#listeners')!.append(media);
   media.addEventListener('playing',()=>{if(!media.muted){events.push({listener:i+1,call:session.view.game.cursor,event:'playing',at:Date.now(),time:media.currentTime,duration:media.duration});report();}});
   media.addEventListener('ended',()=>{if(!media.muted){events.push({listener:i+1,call:session.view.game.cursor,event:'ended',time:media.currentTime});report();}});
   session.tick=async()=>{const response=await request(i);accept(i,response);const v=session.view,c=v.game.call;element.textContent=`Người ${i+1}: ${v.game.cursor} · ${c?.phase||v.game.status} · ${session.client.audioStatus}`;if(c?.phase==='claim'&&claimId!==c.id&&v.game.hands[v.selfId]?.ids.includes(c.card.id)){claimId=c.id;await session.client.action('claim');}};
  });
  for(const session of sessions)await session.client.action('ready',{ready:true,audioUnlocked:true});
  const poll=async()=>{if(stopped)return;try{await Promise.all(sessions.map(s=>s.tick()));report();}catch(e){events.push({error:(e as Error).message});report();}if(!stopped)timer=setTimeout(()=>void poll(),400);};void poll();
 }catch(e){output.textContent=(e as Error).stack||String(e);stop();}
};
window.addEventListener('beforeunload',stop);
