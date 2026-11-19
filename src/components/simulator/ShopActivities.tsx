import React from 'react';
import type {StreetProgress,StreetAction,Delivery} from './StreetActivities.ts';
export function ShopActivities({state,shopId,target,onAction,onClose}:{state:StreetProgress;shopId:string;target?:Delivery;onAction:(action:StreetAction)=>void;onClose:()=>void}){
 return <div className="space-y-3 text-sm max-h-[42svh] overflow-y-auto">
 <p>Nước: {state.water} · Đèn đã làm: {state.lanterns} · Đơn đã giao: {state.delivered}</p>
 <div className="flex flex-wrap gap-2"><button className="p-3 rounded bg-emerald-800" onClick={()=>onAction({type:'water'})}>Nhận nước</button><button className="p-3 rounded bg-emerald-800" disabled={!state.water} onClick={()=>onAction({type:'drink'})}>Uống một ly</button></div>
 <div className="border-t border-white/20 pt-2"><b>Làm đèn giấy lưu niệm</b><div className="flex gap-2 my-2">{['#ed9f32','#db537c','#4d9bcb'].map(color=><button key={color} aria-label={`Chọn màu ${color}`} aria-pressed={state.color===color} style={{background:color,border:state.color===color?'3px solid white':'3px solid transparent'}} className="w-11 h-11 rounded" onClick={()=>onAction({type:'color',color})}/>)}</div><button className="p-3 rounded bg-emerald-800" onClick={()=>onAction({type:'craft'})}>{['1 · Chọn giấy','2 · Gấp cánh đèn','3 · Lắp đế và cất vào túi'][state.craftStep]}</button></div>
 <div className="border-t border-white/20 pt-2">{state.delivery?<><p>Giao tới: {state.delivery.name}</p>{state.delivery.id===shopId?<button className="p-3 rounded bg-amber-700" onClick={()=>onAction({type:'deliver',shopId})}>Trao gói hàng</button>:<button className="p-3 rounded bg-emerald-800" onClick={onClose}>Lên đường · theo dấu xanh</button>}<button className="p-3 underline" onClick={()=>onAction({type:'cancel'})}>Trả đơn</button></>:target?<button className="p-3 rounded bg-emerald-800" onClick={()=>onAction({type:'take',target})}>Nhận đơn giao hàng</button>:null}</div>
 <p role="status" className="text-amber-200">{state.notice}</p><p className="text-xs opacity-70">Hoạt động trong game, không thu tiền thật. Đèn đã làm có thể thả tại bến Hội An.</p>
 </div>;
}
