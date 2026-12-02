import React,{useEffect,useState} from 'react';
import type {GameState,BaiChoiCard} from './BaiChoiGameEngine.ts';
export function calledCardReady(state:GameState){return state.status==='round_drawn'&&state.pendingClaim&&state.currentCard?{key:`${state.mode}:${state.drawnCardsHistory.length}:${state.currentCard.id}`,card:state.currentCard}:null;}
export type RevealSnapshot={key:string;card:BaiChoiCard;deliveryStarted:boolean;hidden:boolean};
/** Keep the same reveal through claim resolution and all queued flag deliveries. */
export function advanceCalledCardReveal(previous:RevealSnapshot|null,state:GameState,delivering:boolean):RevealSnapshot|null{
 if(state.status==='idle'||!state.drawnCardsHistory.length||(state.status==='round_drawn'&&!state.pendingClaim))return null;
 const ready=calledCardReady(state);
 if(ready&&ready.key!==previous?.key)return {...ready,deliveryStarted:delivering,hidden:false};
 if(!previous)return null;
 if(delivering&&!previous.deliveryStarted)return {...previous,deliveryStarted:true};
 if(previous.deliveryStarted&&!delivering&&!previous.hidden)return {...previous,hidden:true};
 return previous;
}
/** Non-interactive reveal: visibility follows gameplay, never elapsed wall time. */
export function CalledCardReveal({state,delivering=false}:{state:GameState;delivering?:boolean}){
 const [snapshot,setSnapshot]=useState<RevealSnapshot|null>(null);
 useEffect(()=>{setSnapshot(previous=>advanceCalledCardReveal(previous,state,delivering));},[state,delivering]);
 if(!snapshot||snapshot.hidden||state.status==='idle'||(state.status==='round_drawn'&&!state.pendingClaim))return null;
 return <div className="called-card-reveal" role="status" aria-live="polite"><div className="called-card-reveal-content" key={snapshot.key}>{snapshot.card.imageUrl&&<img src={snapshot.card.imageUrl} alt={snapshot.card.name}/>}<strong>{snapshot.card.name}</strong></div></div>;
}
