export class CmsSaveQueue {
 private pending:Record<string,unknown>={};private running=false;
 constructor(private write:(patch:Record<string,unknown>)=>Promise<void>,private status:(s:string)=>void=()=>{}){}
 hasPending(){return Object.keys(this.pending).length>0;}
 enqueue(patch:Record<string,unknown>){Object.assign(this.pending,patch);void this.flush();}
 async flush(){if(this.running||!this.hasPending())return;this.running=true;this.status('Đang lưu…');
  try{while(this.hasPending()){const snapshot={...this.pending};await this.write(snapshot);for(const k of Object.keys(snapshot))if(this.pending[k]===snapshot[k])delete this.pending[k];}this.status('Đã lưu trên máy chủ');}
  catch{this.status('Lưu thất bại. Đăng nhập lại nếu hết phiên, rồi bấm Thử lại.');}finally{this.running=false;}
 }
}
export const cmsQueue=new CmsSaveQueue(async patch=>{const r=await fetch('/api/site-content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:{...patch,updatedAt:new Date().toISOString()}})});if(!r.ok)throw new Error('Save failed');},message=>{if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('cms-save-status',{detail:message}));});
