import crypto from 'node:crypto';
import type {Express,RequestHandler} from 'express';
import type {SecurityStore} from './adminAccounts.ts';
import {CloudRequestError} from './cloudStore.ts';
import {can} from '../src/utils/permissions.ts';
import {validRequestOrigin} from './adminSecurity.ts';
import {orderUpdates,type WebsiteUpdate} from '../src/experience/updates.ts';
const key='website-updates-v1';
const fail=(status:number,message:string)=>Object.assign(Error(message),{status});
export function installWebsiteUpdates(app:Express,db:SecurityStore,auth:RequestHandler){
 async function read(){
  const value=await db.get(key);if(value===null||value===undefined)return null;
  if(!Number.isSafeInteger(value.revision)||value.revision<0||!Array.isArray(value.items)||value.items.some((item:any)=>!item||typeof item.id!=='string'||typeof item.title!=='string'||typeof item.date!=='string'||typeof item.updatedAt!=='string'||!['draft','published','hidden'].includes(item.status)))throw fail(503,'Kho dữ liệu cập nhật có cấu trúc không hợp lệ; chưa thể tải hoặc lưu.');
  return value;
 }
 const wrap=(fn:any):RequestHandler=>(q,r,n)=>{Promise.resolve(fn(q,r)).catch(e=>e instanceof CloudRequestError?r.status(503).json({code:'UPDATES_STORAGE_UNAVAILABLE',message:'Không kết nối được kho dữ liệu cập nhật. Thao tác chưa được xác nhận; hãy thử lại.'}):e.status?r.status(e.status).json({message:e.message}):n(e));};
 app.get('/api/updates',wrap(async(_q:any,r:any)=>{r.setHeader('Cache-Control','no-store');const data=await read();r.json({items:orderUpdates((data?.items||[]).filter((x:WebsiteUpdate)=>x.status==='published'))});}));
 app.use('/api/admin/updates',auth,(q:any,r,n)=>{r.setHeader('Cache-Control','no-store');if(!validRequestOrigin(q))return void r.status(403).json({message:'Nguồn yêu cầu không hợp lệ.'});if(!can(q.admin,'content','view'))return void r.status(403).json({message:'Tài khoản không có quyền quản lý cập nhật.'});n();});
 app.get('/api/admin/updates',wrap(async(_q:any,r:any)=>r.json({items:orderUpdates((await read())?.items||[])})));
 app.put('/api/admin/updates',wrap(async(q:any,r:any)=>{
  const b=q.body;if(!b||typeof b!=='object')throw fail(400,'Dữ liệu không hợp lệ.');
  for(let attempt=0;attempt<10;attempt++){
   const old=await read(),next=structuredClone(old||{revision:0,items:[]}),prior=next.items.find((x:any)=>x.id===b.id);
   if(b.id&&!prior)throw fail(404,'Không tìm thấy bản cập nhật.');
   if(!can(q.admin,'content',prior?'edit':'create'))throw fail(403,'Không có quyền lưu nội dung.');
   if(prior&&b.revision!==prior.revision)throw fail(409,'Nội dung đã thay đổi. Hãy tải lại trước khi lưu.');
   if(!['draft','published','hidden'].includes(b.status)||typeof b.pinned!=='boolean')throw fail(400,'Trạng thái không hợp lệ.');
   if((b.status!=='draft'||prior?.status==='published'||b.pinned)&&!can(q.admin,'content','publish'))throw fail(403,'Không có quyền công bố hoặc ẩn bản cập nhật.');
   const fields:any={};for(const [name,max] of Object.entries({title:160,version:40,date:10,summary:350,details:20000,features:8000,improvements:8000,fixes:8000,other:8000,image:2000})){
    if(typeof b[name]!=='string'||b[name].length>max)throw fail(400,'Trường '+name+' không hợp lệ.');fields[name]=b[name].trim();
   }
   if(!fields.title||!/^\d{4}-\d{2}-\d{2}$/.test(fields.date)||!Number.isFinite(Date.parse(fields.date))||new Date(fields.date).toISOString().slice(0,10)!==fields.date)throw fail(400,'Nhập tiêu đề và ngày hợp lệ.');
   if(fields.image&&!/^(https:\/\/|\/(?!\/))/.test(fields.image))throw fail(400,'Ảnh phải dùng HTTPS hoặc đường dẫn nội bộ.');
   const item:WebsiteUpdate={...fields,id:prior?.id||crypto.randomUUID(),revision:(prior?.revision||0)+1,status:b.status,pinned:b.pinned,updatedAt:new Date().toISOString()};
   next.items=prior?next.items.map((x:any)=>x.id===item.id?item:x):[...next.items,item];if(next.items.length>500)throw fail(400,'Tối đa 500 bản cập nhật.');next.revision++;
   if(await db.compareAndSet(key,old,next))return void r.json({item});
  }throw fail(409,'Có thay đổi đồng thời. Hãy thử lại.');
 }));
 app.delete('/api/admin/updates/:id',wrap(async(q:any,r:any)=>{
  if(!can(q.admin,'content','delete'))throw fail(403,'Không có quyền xóa.');
  for(let i=0;i<10;i++){
   const old=await read(),item=old?.items.find((x:any)=>x.id===q.params.id);if(!item)throw fail(404,'Không tìm thấy bản cập nhật.');
   if(item.revision!==q.body?.revision)throw fail(409,'Nội dung đã thay đổi. Hãy tải lại.');
   if(item.status==='published'&&!can(q.admin,'content','publish'))throw fail(403,'Không có quyền thay đổi nội dung công khai.');
   const next={...old,revision:old.revision+1,items:old.items.filter((x:any)=>x.id!==item.id)};
   if(await db.compareAndSet(key,old,next))return void r.json({success:true});
  }throw fail(409,'Có thay đổi đồng thời.');
 }));
}
