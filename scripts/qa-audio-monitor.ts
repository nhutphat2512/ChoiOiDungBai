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
