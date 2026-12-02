import {CalledCardReveal} from './CalledCardReveal.tsx';
import {useApp} from '../../context/AppContext.tsx';
import {FESTIVAL_REWARDS} from './FestivalRewards.ts';
import React,{useState} from 'react';
import type {GameState} from './BaiChoiGameEngine.ts';
export function FestivalHUD({hideSeatAction=false,opening=false,delivering=false,state,notice,message,onDraw,onSignal,onNext,onLeave,onAward,onReplay }:{hideSeatAction?:boolean;opening?:boolean;delivering?:boolean;state:GameState;notice:string;message:string;onDraw:()=>void;onSignal:()=>void;onNext:()=>void;onLeave:()=>void;onAward:()=>void;onReplay:()=>void}) {
 const {lang}=useApp();
 const label=(vi:string,en:string)=>lang==='en'?en:vi;
 const reward=FESTIVAL_REWARDS[state.mode];
 const [preview,setPreview]=useState<{name:string;imageUrl?:string}|null>(null);
 const finished=['player_won','npc_won','exhausted'].includes(state.status), revealed=state.status==='round_drawn'&&state.pendingClaim, chanting=state.status==='round_drawn'&&!state.pendingClaim;
 return <>
 {!hideSeatAction&&<div className="festival-seat-options"><button onClick={onLeave}>{label('Rời chỗ','Leave seat')}</button></div>}
 <CalledCardReveal state={state} delivering={delivering}/>
 <section className="festival-hand"><div className="flex justify-between text-xs mb-2"><button onClick={()=>setPreview({name:state.playerPlaque.plaqueName||'Bộ ba quân nhập môn',imageUrl:state.playerPlaque.imageUrl})}>{state.playerPlaque.imageUrl ? 'Xem thẻ đang cầm' : 'Bộ ghép nhập môn · 3 quân'}</button><span>{state.playerPlaque.cards.filter(c=>c.matched).length}/3 đã trúng</span></div><div className="festival-hand-row"><div className="festival-cards">{state.playerPlaque.cards.map(({card,matched})=><button key={card.id} className={`festival-card ${matched?'is-matched':''}`} onClick={()=>setPreview(card)}>{card.imageUrl&&<img src={card.imageUrl} alt=""/>}<span>{card.name}{matched?' ✓':''}</span></button>)}</div><div className="festival-actions">{opening?<span>{label('Mở hội…','Opening…')}</span>:delivering?<span>{label('Chờ người Hiệu trao cờ và trở lại bục…','Delivering flags…')}</span>:chanting?<span>{label('Đang nghe…','Listening…')}</span>:revealed?<><button className="signal" onClick={onSignal}>{label('Báo trúng','Claim match')}</button><button onClick={onNext}>{label('Lượt tiếp','Next')}</button></>:!finished?<button className="signal" onClick={onDraw}>{label('Nghe lượt tiếp','Next call')}</button>:!state.rewardCollected?<button className="signal" onClick={onAward}>{state.status==='player_won'?(state.mode==='binh_dinh'?'Đón khay dâng thưởng':'Nhận đèn lồng'):state.status==='npc_won'?'Xem trao thưởng':'Hoàn tất'}</button>:<button onClick={onReplay}>{label('Chơi lượt mới','Play again')}</button>}</div></div></section>
 {(state.status==='player_won'||state.status==='npc_won')&&state.rewardCollected&&<aside role="status" className="absolute top-20 left-1/2 -translate-x-1/2 w-[min(90%,30rem)] rounded-xl bg-[#102d25]/95 text-[#fff3d4] p-3 text-sm text-center pointer-events-none"><strong>{reward.title}</strong><p>{reward.announcement}</p></aside>}
 {preview&&<div className="absolute inset-0 z-50 bg-black/85 grid place-items-center p-3" role="dialog" aria-modal="true" aria-label={preview.name}><div className="flex flex-col items-center bg-emerald-950 p-4 rounded-xl gap-2"><button autoFocus onClick={()=>setPreview(null)}>{label('Đóng','Close')}</button>{preview.imageUrl?<img className="max-h-[50svh] max-w-full object-contain" src={preview.imageUrl} alt={preview.name}/>:<span>{state.playerPlaque.imageUrl?'DEMO':'Xem từng quân trong bộ ba trên thanh bài.'}</span>}<strong>{preview.name}</strong></div></div>}
 </>;
}
