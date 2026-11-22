import React,{useEffect,useRef,useState} from 'react';import type {GameState,BaiChoiCard} from './BaiChoiGameEngine.ts';
export function calledCardReady(state:GameState){return state.status==='round_drawn'&&state.pendingClaim&&state.currentCard?{key:`${state.mode}:${state.drawnCardsHistory.length}:${state.currentCard.id}`,card:state.currentCard}:null;}
/** A non-interactive transient reveal; never covers the hand's input targets. */
export function CalledCardReveal({state}:{state:GameState}){
 const ready=calledCardReady(state);const last=useRef<string|null>(null);const timer=useRef<ReturnType<typeof setTimeout>|null>(null);const [snapshot,setSnapshot]=useState<{key:string;card:BaiChoiCard}|null>(null);
 useEffect(()=>{if(ready&&ready.key!==last.current){last.current=ready.key;if(timer.current)clearTimeout(timer.current);setSnapshot(ready);timer.current=setTimeout(()=>setSnapshot(null),2600);}else if(state.status==='round_drawn'&&!state.pendingClaim){if(timer.current)clearTimeout(timer.current);setSnapshot(null);}},[ready?.key,state.status,state.pendingClaim]);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 if(!snapshot||(state.status==='round_drawn'&&!state.pendingClaim))return null;
 return <div className="called-card-reveal" role="status" aria-live="polite"><div className="called-card-reveal-content" key={snapshot.key}>{snapshot.card.imageUrl&&<img src={snapshot.card.imageUrl} alt={snapshot.card.name}/>}<strong>{snapshot.card.name}</strong></div></div>;
}
