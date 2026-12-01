import React,{useEffect,useState} from 'react';
import {Smartphone,X} from 'lucide-react';
export function GameOrientationHint(){
 const [portrait,setPortrait]=useState(false),[dismissed,setDismissed]=useState(()=>{try{return sessionStorage.getItem('choioi-landscape-hint')==='dismissed';}catch{return false;}});
 useEffect(()=>{const media=matchMedia('(max-width:700px) and (orientation:portrait)');const changed=()=>setPortrait(media.matches);changed();media.addEventListener('change',changed);return()=>media.removeEventListener('change',changed);},[]);
 if(!portrait||dismissed)return null;
 return <aside className="game-orientation-hint" aria-label="Gợi ý xoay ngang"><Smartphone className="rotate-phone" size={26} aria-hidden="true"/><span>Xoay ngang điện thoại để chơi dễ hơn</span><button aria-label="Tiếp tục ở màn hình dọc" onClick={()=>{setDismissed(true);try{sessionStorage.setItem('choioi-landscape-hint','dismissed');}catch{}}}><X size={18}/></button></aside>;
}
