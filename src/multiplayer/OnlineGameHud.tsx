import React,{useEffect,useState} from 'react';
import {FESTIVAL_REWARDS} from '../components/simulator/FestivalRewards.ts';
import type {OnlineSession} from './client.ts';
export function OnlineGameHud({online,busy,action}:{online:OnlineSession;busy:boolean;action:(type:string,extra?:object)=>Promise<void>}){
 const [,tick]=useState(0);useEffect(()=>{const id=setInterval(()=>tick(v=>v+1),250);return()=>clearInterval(id);},[]);
 const v=online.view,g=v.game,hand=g.hands[v.selfId],call=g.call;if(!hand)return null;
 const matched=hand.matched.length,claim=call?.phase==='claim',claimed=!!call?.claims.includes(v.selfId),has=!!call&&hand.ids.includes(call.card.id),host=v.hostId===v.selfId;
 const seconds=claim?Math.max(0,Math.ceil((call!.claimUntil-online.client.serverTime())/1000)):0;
 const status=g.status==='finished'?(g.winners.includes(v.selfId)?'Bạn đã đủ 3 cờ!':'Ván kết thúc · Tới: '+g.winners.map(id=>v.members.find(m=>m.id===id)?.name||'Bạn hội').join(', ')):call?.phase==='preparing'?'Đang chuẩn bị câu thai tiếp theo…':call?.phase==='chant'?(online.client.serverTime()<call.startedAt?'Đã hẹn giờ phát chung':'Đang nghe câu thai · chưa mở báo trúng'):claim?`Báo trúng còn ${seconds} giây`:'Chờ lượt hô tiếp theo';
 return <section className="mp-gameplay" data-phase={g.status==='finished'?'finished':call?.phase} aria-label="Quân bài và thao tác ván">
  <header><strong>Thẻ của bạn</strong><b>{matched}/3 cờ</b></header>
  <div className="mp-cards">{hand.ids.map(id=>{const c=v.cards.find(c=>c.id===id);return <div key={id} data-matched={hand.matched.includes(id)}>{(c?.handImageUrl||c?.imageUrl)&&<img alt={c?.name||'Quân bài'} src={c?.handImageUrl||c?.imageUrl}/>}<strong>{c?.name||'Đang tải quân'}</strong><small>{hand.matched.includes(id)?'Đã nhận cờ':'Chưa có cờ'}</small></div>;})}</div>
  <p role="status">{status}</p>
  {!!call?.blocked?.length && <p>Đang chờ âm thanh: {call.blocked.map(id=>v.members.find(m=>m.id===id)?.name||"bạn cùng phòng").join(", ")}.</p>}
  <p>Quân vừa gọi: <strong>{call&&['claim','resolved'].includes(call.phase)?call.card.name:'Chờ nghe hết câu thai'}</strong></p>
  <div className="mp-game-actions">
   <button className="mp-claim" disabled={busy||!claim||!has||claimed||seconds===0} onClick={()=>void action('claim')}>{claimed?'Đã báo trúng':'Báo trúng'}</button>
   {g.audioError&&<p role="alert">{g.audioError}</p>}{call&&['preparing','chant'].includes(call.phase)&&online.client.audioNeedsRetry&&<button disabled={busy} onClick={()=>void online.client.retryAudio?.()}>Thử lại âm thanh</button>}
   {g.status==='playing'&&call?.phase==='resolved'&&<span>Người Hiệu đang trao cờ; câu tiếp theo sẽ tự phát…</span>}
   {matched===3&&<button disabled={busy||!g.winners.includes(v.selfId)||g.announced?.includes(v.selfId)} onClick={()=>void action('toi')}>{g.announced?.includes(v.selfId)?'Đã hô Tới':'Hô Tới'}</button>}
   {g.status==='finished'&&<button disabled={busy} onClick={()=>void action('stand')}>Đứng dậy</button>}
   {g.status==='finished'&&g.winners.length>0&&<p role="status">{g.rewarded?FESTIVAL_REWARDS[v.mode].title:'Người Hiệu đang trao cờ cuối và chuẩn bị trao quà…'}</p>}
   {host&&g.status==='finished'&&<><button disabled={busy||(!g.rewarded&&g.winners.length>0)} onClick={()=>void action('again')}>Ván mới</button></>}
  </div>
  <small>{g.status==='finished'?'Ván đã kết thúc.':claim?(claimed?'Server đã ghi nhận yêu cầu.':has?'Quân này có trong thẻ của bạn.':'Quân này không có trong thẻ của bạn.'):online.client.audioStatus||'Quyền báo trúng do phòng quyết định.'}</small>
 </section>;
}
