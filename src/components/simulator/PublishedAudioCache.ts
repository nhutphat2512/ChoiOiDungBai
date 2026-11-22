/** Bounded, in-memory, byte-preserving preload. No playback or persistent storage. */
export class PublishedAudioCache {
 private entries=new Map<string,{controller:AbortController;ready?:string;task:Promise<boolean>}>();private active='';private disposed=false;
 source(url:string){return this.entries.get(url)?.ready||url;}
 setActive(source:string){this.active=source;}
 prepare(url?:string):Promise<boolean>{if(!url||this.disposed)return Promise.resolve(false);const found=this.entries.get(url);if(found)return found.task;const entry:{controller:AbortController;ready?:string;task:Promise<boolean>}={controller:new AbortController(),task:Promise.resolve(false)};this.entries.set(url,entry);
 const timeout=setTimeout(()=>entry.controller.abort(),15000);
 entry.task=(async()=>{try{const r=await fetch(url,{signal:entry.controller.signal});if(!r.ok)throw Error('Audio preload failed');const blob=await r.blob();if(!blob.size||blob.size>32*1024*1024||(!blob.type.startsWith('audio/')&&blob.type!=='application/octet-stream'))throw Error('Invalid audio');if(this.disposed||entry.controller.signal.aborted)return false;entry.ready=URL.createObjectURL(blob);this.trim();return true;}catch{if(this.entries.get(url)===entry)this.entries.delete(url);return false;}finally{clearTimeout(timeout);}})();this.trim();return entry.task;}
 private trim(){for(const [url,entry] of this.entries){if(this.entries.size<=3)break;if(entry.ready&&entry.ready===this.active)continue;this.invalidate(url);}}
 invalidate(url:string){const entry=this.entries.get(url);if(!entry)return;entry.controller.abort();if(entry.ready)URL.revokeObjectURL(entry.ready);this.entries.delete(url);}
 dispose(){this.disposed=true;for(const url of [...this.entries.keys()])this.invalidate(url);}
}
