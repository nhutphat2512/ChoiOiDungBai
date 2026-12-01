import { ANALYTICS_POLICY, type ExperienceEvent } from './types.ts';
const choiceKey='choioi.analytics.choice.v1', visitorKey='choioi.analytics.visitor.v1', sessionKey='choioi.analytics.session.v2';
let aggregateEnabled=false,enabled=false, configuration:Promise<void>|null=null;
export const publicTrackingSuspended=()=>!enabled;
export function analyticsConfigured(){
  if(!configuration) configuration=fetch('/api/experience/config',{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(8000)})
    .then(r=>r.ok?r.json():null).then(d=>{enabled=d?.analyticsEnabled===true&&d?.policy===ANALYTICS_POLICY;aggregateEnabled=d?.aggregateEnabled===true;}).catch(()=>{enabled=false;});
  return configuration;
}
export function analyticsChoice(){try{const c=JSON.parse(localStorage.getItem(choiceKey)||'null');return c?.allowed===true&&c?.policy===ANALYTICS_POLICY;}catch{return false;}}
export function hasAnalyticsChoice(){try{return JSON.parse(localStorage.getItem(choiceKey)||'null')?.policy===ANALYTICS_POLICY;}catch{return false;}}
export async function chooseAnalytics(allowed:boolean){
  // Finish any pending erasure before issuing a new consent identity.
  if(allowed && !analyticsChoice() && localStorage.getItem(visitorKey)) await chooseAnalytics(false);
  // Stop synchronously before a withdrawal request, including other tabs.
  localStorage.setItem(choiceKey,JSON.stringify({allowed,policy:ANALYTICS_POLICY,time:new Date().toISOString()}));
  window.dispatchEvent(new Event('choioi-analytics-choice'));
  if(!allowed){
    const visitorId=localStorage.getItem(visitorKey);
    localStorage.removeItem(sessionKey);sessionStorage.removeItem('choioi.analytics.session.v1');
    if(visitorId){
      const r=await fetch('/api/experience/analytics/withdraw',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify({visitorId})});
      if(!r.ok)throw Error('Đã dừng thống kê. Chưa xác nhận xóa mã trên máy chủ; hãy thử rút lại khi có mạng.');
      localStorage.removeItem(visitorKey);
    }
  }
}
export async function trackOptionalExperience(event:ExperienceEvent,{map='none',mode='none',once,shared}:{map?:'hoi_an'|'binh_dinh'|'none';mode?:'single'|'multiplayer'|'none';once?:string;shared?:string}={}){
  if(navigator.doNotTrack==='1'||(navigator as any).globalPrivacyControl===true||!analyticsChoice()||/bot|crawler|spider|headless|lighthouse|pagespeed/i.test(navigator.userAgent)||navigator.webdriver)return;
  await analyticsConfigured();if(!enabled||!analyticsChoice())return;
  try{
    const send=async()=>{
      if(!analyticsChoice())return;
      let visitorId=localStorage.getItem(visitorKey);
      if(!visitorId){visitorId=crypto.randomUUID();localStorage.setItem(visitorKey,visitorId);}
      const now=Date.now();let session=JSON.parse(localStorage.getItem(sessionKey)||'null');
      if(!session||now-session.lastSeen>30*60000)session={id:crypto.randomUUID(),lastSeen:now};
      session.lastSeen=now;localStorage.setItem(sessionKey,JSON.stringify(session));
      // No URL, room code, title, name or referrer is transmitted. Room routes form one page category.
      const page=location.pathname.startsWith('/room/')?'room':'home';
      const unique=shared?event+':'+shared:[visitorId,session.id,event,map,mode,event==='page_view'?page:once||Math.floor(now/10000)].join(':');
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(unique));
      const hex=Array.from(new Uint8Array(digest)).slice(0,16).map(b=>b.toString(16).padStart(2,'0')).join('');
      const eventId=[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
      if(!analyticsChoice())return;
      await fetch('/api/experience/analytics',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify({event,eventId,visitorId,sessionId:session.id,map,mode,consent:true,policy:ANALYTICS_POLICY})});
    };
    // Serialize session creation across tabs where Web Locks is supported.
    if(navigator.locks)await navigator.locks.request('choioi-analytics-send',send);else await send();
  }catch{/* Optional statistics cannot block gameplay. */}
}

// No persistent storage, cookie, URL, identifier or per-person history in this channel.
let pending:Record<string,number>={},timer:ReturnType<typeof setTimeout>|undefined;
const seen=new Set<string>();
export async function flushAggregate(){
 if(timer){clearTimeout(timer);timer=undefined;}
 if(!Object.keys(pending).length)return;
 const counts=pending;pending={};
 try{await fetch('/api/experience/aggregate',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify({counts})});}catch{/* Best effort: do not retry an ambiguously delivered batch or block UI. */}
}
export async function trackExperience(event:ExperienceEvent,options:{map?:'hoi_an'|'binh_dinh'|'none';mode?:'single'|'multiplayer'|'none';once?:string;shared?:string}={}){
 // Identified optional collection is retired; prior consent never reactivates it.
 if(navigator.webdriver||/bot|crawler|spider|headless|lighthouse|pagespeed/i.test(navigator.userAgent)||navigator.doNotTrack==='1'||(navigator as any).globalPrivacyControl===true)return;
 await analyticsConfigured();if(!aggregateEnabled)return;
 const map=options.map||'none',mode=options.mode||'none';
 const once=event==='page_view'?'page:'+location.pathname:options.shared||options.once;
 const key=[event,map,mode].join('|'),dedup=once?key+':'+once:'';
 if(dedup&&seen.has(dedup))return;
 if(dedup){if(seen.size>=1000)seen.clear();seen.add(dedup);}
 if(Object.keys(pending).length>=32||pending[key]>=20||Object.values(pending).reduce((n,v)=>n+v,0)>=100)void flushAggregate();
 pending[key]=(pending[key]||0)+1;
 if(!timer)timer=setTimeout(()=>void flushAggregate(),2000);
}
