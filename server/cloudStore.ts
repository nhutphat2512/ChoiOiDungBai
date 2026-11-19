import crypto from 'node:crypto';
export class CloudStore {
 constructor(readonly url=process.env.SUPABASE_URL!,readonly key=process.env.SUPABASE_SERVICE_ROLE_KEY!){if(!url||!key)throw new Error('Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');}
 async request(route:string,init:RequestInit={}){const r=await fetch(this.url+route,{...init,signal:init.signal||AbortSignal.timeout(30000),headers:{apikey:this.key,Authorization:`Bearer ${this.key}`,'Content-Type':'application/json',...init.headers}});if(!r.ok)throw new Error(`Storage request failed (${r.status})`);const text=await r.text();return text?JSON.parse(text):null;}
 async get(key:string){const rows=await this.request('/rest/v1/app_documents?key=eq.'+encodeURIComponent(key)+'&select=value');return rows[0]?.value??null;}
 async put(key:string,value:unknown){await this.request('/rest/v1/app_documents?on_conflict=key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:JSON.stringify({key,value})});}
 async remove(key:string){await this.request('/rest/v1/app_documents?key=eq.'+encodeURIComponent(key),{method:'DELETE'});}
 async signUpload(name:string){const object=crypto.randomUUID()+'/'+name.replace(/[^a-zA-Z0-9._-]/g,'_');const result=await this.request('/storage/v1/object/upload/sign/game/'+object,{method:'POST',body:'{}'});return {object,url:this.url.replace('.supabase.co','.storage.supabase.co')+'/storage/v1'+result.url};}
}
