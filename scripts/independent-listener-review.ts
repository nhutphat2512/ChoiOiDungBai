/** Local-only: open /qa/listener?listener=0 and ?listener=1 in separate tabs.
 * Each tab needs its own explicit audio gesture; no shared unlock and no fake scores. */
import {SimulatorAudioManager} from '../src/components/simulator/AudioManager.ts';
import {ChantSynchronizer} from '../src/multiplayer/ChantSynchronizer.ts';
const index=Number(new URLSearchParams(location.search).get('listener'))===1?1:0;
const root=document.querySelector('#root')!;
root.innerHTML=`<h1>LOCAL QA · Người ${index+1} · tab độc lập</h1><p>Cookie phòng riêng qua relay localhost. Mỗi tab tự mở âm thanh bằng thao tác riêng.</p>${index===0?'<button id="create">Tạo phòng hai người</button>':''}<button id="start">Vào hội và bật âm thanh</button><button id="retry">Thử lại âm thanh trên máy này</button><button id="stop">Dừng QA</button><pre id="result"></pre><div id="media"></div>`;
let session:any,manager:SimulatorAudioManager,sync:ChantSynchronizer,timer:ReturnType<typeof setTimeout>,stopped=false,claimId='';
const events:any[]=[];
function report(){const v=session?.view;document.querySelector('#result')!.textContent=JSON.stringify({listener:index+1,room:v?.id,call:v?.game.cursor,phase:v?.game.call?.phase,status:v?.game.status,rewarded:v?.game.rewarded,score:v?.game.hands[v.selfId]?.matched.length,publicScores:v?.game.scores,audioStatus:session?.client.audioStatus,audioNeedsRetry:session?.client.audioNeedsRetry,events},null,2);}
async function request(body?:object){const sent=performance.now();const r=await fetch('/api/qa/five/'+index+'/room',{method:body?'POST':'GET',headers:{'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const v=await r.json();if(!r.ok)throw Error(v.message||String(r.status));if(session&&v.revision>=session.view.revision){const received=performance.now();session.view=v;session.clock=v.serverNow+(received-sent)/2;session.at=received;sync.update(session);}return v;}
function stop(){stopped=true;clearTimeout(timer);sync?.dispose();manager?.dispose();}
document.querySelector('#stop')!.addEventListener('click',stop);
document.querySelector('#retry')!.addEventListener('click',()=>void session?.client.retryAudio?.());
document.querySelector('#create')?.addEventListener('click',async()=>{const r=await fetch('/api/qa/five/start',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({count:2,mode:'hoi_an'})});const data=await r.json();document.querySelector('#result')!.textContent=r.ok?'Đã tạo phòng hai người. Mở tab người 2, rồi bấm Vào hội trên mỗi tab.':JSON.stringify(data);});
document.querySelector('#start')!.addEventListener('click',async()=>{
 (document.querySelector('#start') as HTMLButtonElement).disabled=true;
 try{
  manager=new SimulatorAudioManager();const unlocked=await manager.unlockForGesture();if(!unlocked)throw Error('Tab này chưa mở được âm thanh');
  const view=await request();session={view,at:performance.now(),clock:view.serverNow};session.client={audioStatus:'',audioNeedsRetry:false,serverTime:()=>session.clock+performance.now()-session.at,action:async(type:string,extra={})=>request({type,...extra})};sync=new ChantSynchronizer(()=>manager);
  const media=(manager as any).liveAudio as HTMLAudioElement;media.controls=true;document.querySelector('#media')!.append(media);
  media.addEventListener('playing',()=>{if(!media.muted){events.push({event:'playing',call:session.view.game.cursor,time:media.currentTime,duration:media.duration});report();}});
  media.addEventListener('ended',()=>{events.push({event:'ended',call:session.view.game.cursor,time:media.currentTime});report();});
  if(view.game.status==='lobby')await session.client.action('ready',{ready:true,audioUnlocked:true});else sync.update(session);
  const poll=async()=>{if(stopped)return;try{await request();const v=session.view,c=v.game.call;if(c?.phase==='claim'&&claimId!==c.id&&v.game.hands[v.selfId]?.ids.includes(c.card.id)){claimId=c.id;await session.client.action('claim');}report();}catch(e){events.push({error:(e as Error).message});report();}timer=setTimeout(()=>void poll(),400);};void poll();
 }catch(e){events.push({error:(e as Error).message});report();}
});
window.addEventListener('beforeunload',stop);
