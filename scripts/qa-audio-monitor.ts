/** Isolated preview only. Observe real HTML media, without replacing clocks or playback methods. */
const NativeAudio=window.Audio;
const monitor=document.createElement('section');monitor.setAttribute('aria-label','QA actual audio measurements');monitor.style.cssText='color:#eee;font:12px monospace;margin-top:8px';
document.body.append(monitor);
window.Audio=class extends NativeAudio {
 constructor(src?:string){super(src);this.controls=true;this.style.width='220px';monitor.append(this);
  const report=document.createElement('output');report.style.display='block';monitor.append(report);
  const write=(event:string)=>{if(event==='playing'&&(this.muted||this.paused))return;report.textContent=JSON.stringify({event,observedAt:performance.timeOrigin+performance.now(),mediaTime:this.currentTime,duration:Number.isFinite(this.duration)?this.duration:null,muted:this.muted,paused:this.paused});report.dataset.event=event;if(event==='playing'&&!this.muted){report.dataset.actualStart=String(performance.timeOrigin+performance.now()-this.currentTime*1000);void fetch('/api/qa/audio-observation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({origin:location.hostname,room:location.pathname,start:Number(report.dataset.actualStart),mediaTime:this.currentTime,duration:this.duration})}).catch(()=>{});}};
  for(const event of ['playing','ended','waiting','error'])this.addEventListener(event,()=>write(event));
 }
} as typeof Audio;
// Real rAF observations, deliberately labelled by visibility; no game state or timing substitution.
let lastFrame=performance.now(),started=lastFrame,frameTimes:number[]=[];
function frame(now:number){if(!document.hidden)frameTimes.push(now-lastFrame);lastFrame=now;if(now-started>=20000){const sorted=frameTimes.filter(x=>x>0&&x<1000).sort((a,b)=>a-b);const sample={origin:location.hostname,visible:!document.hidden,frames:sorted.length,p50:sorted[Math.floor(sorted.length*.5)]||0,p95:sorted[Math.floor(sorted.length*.95)]||0,average:sorted.reduce((a,b)=>a+b,0)/Math.max(1,sorted.length),assets:performance.getEntriesByType('resource').filter(x=>/\.(?:mp3|png|webp|json)(?:\?|$)|game-resources\/files\//.test(x.name)).map(x=>({duration:x.duration})).slice(-30)};void fetch('/api/qa/frame-observation',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(sample)}).catch(()=>{});frameTimes=[];started=now;}requestAnimationFrame(frame);}requestAnimationFrame(frame);
