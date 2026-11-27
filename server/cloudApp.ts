import {installSiteOperations} from './siteOperations.ts';
import {cookieToken,digestToken} from './adminSecurity.ts';
import {supportedPasswordRecord} from './passwordHash.ts';
import {cloudSocial} from './cloudSocial.ts';
import {installCloudAdminAuth} from './cloudAdminAuth.ts';
import {cloudCmsImages} from './cloudCmsImages.ts';
import {cloudResources} from './cloudResources.ts';
import express from 'express';
import {CloudStore} from './cloudStore.ts';
export function createCloudApp(db:CloudStore){
 const app=express();app.use((_q,r,n)=>{r.setHeader('Cache-Control','no-store');n();});app.use(express.json({limit:'1mb'}));
 const wrap=(fn:any)=>(req:any,res:any,next:any)=>Promise.resolve(fn(req,res,next)).catch(next);
 const auth=installCloudAdminAuth(app,db);
 installSiteOperations(app,db,auth,async q=>{const token=cookieToken(q);if(!token)return false;const [s,c]=await Promise.all([db.get('session:'+digestToken(token)),db.get('credentials')]);return supportedPasswordRecord(c)&&!!s&&s.expires>Date.now()&&s.credentialVersion===c.hash;});
 app.get('/api/health',(_q,r)=>r.json({success:true,storage:'supabase'}));
 app.use('/api/cms-images',cloudCmsImages(db,auth));
 app.get('/api/site-content',wrap(async(_q:any,r:any)=>r.json({success:true,data:await db.get('site-content')})));
 app.put('/api/site-content',auth,wrap(async(q:any,r:any)=>{const patch=q.body?.content??q.body;if(!patch||typeof patch!=='object'||Array.isArray(patch))return r.status(400).json({message:'Nội dung không hợp lệ.'});const value={...await db.get('site-content'),...patch,updatedAt:new Date().toISOString()};await db.put('site-content',value);r.json({success:true,data:value});}));
 app.get('/uploads/:name',wrap(async(q:any,r:any)=>{const signed=await db.request('/storage/v1/object/sign/game/import/uploads/'+encodeURIComponent(q.params.name),{method:'POST',body:JSON.stringify({expiresIn:120})});r.redirect(db.url+'/storage/v1'+signed.signedURL);}));
 app.use('/api/posts',cloudSocial(db,auth));
 app.get('/api/posts',wrap(async(_q:any,r:any)=>{const data=await db.get('posts')||[];r.json({success:true,data,count:data.length});}));
 app.get('/api/sync/status',(_q,r)=>r.json({success:true,enabled:false,message:'Use platform webhooks or scheduled sync; no background interval.'}));
 app.get('/api/realtime',(_q,r)=>r.json({transport:'polling',intervalMs:15000}));
 app.get('/api/game-resources/public/:mode',wrap(async(q:any,r:any)=>{if(!['hoi_an','binh_dinh'].includes(q.params.mode))return r.sendStatus(400);const all=await db.get('game-resources')||[];r.json(all.filter((x:any)=>x.mode===q.params.mode&&x.status==='published'&&(x.kind!=='chant'||[x.cardId,x.audioId].every(id=>all.some((y:any)=>y.id===id&&y.mode===x.mode&&y.status==='published')))));}));
 app.use('/api/game-resources',cloudResources(db,auth));
 app.post('/api/storage/sign-upload',auth,wrap(async(q:any,r:any)=>{if(!/\.(png|webp|mp3|wav)$/i.test(q.body.name||''))return r.sendStatus(400);r.json(await db.signUpload(q.body.name));}));
 app.use('/api',(_q,r)=>r.status(501).json({message:'This route has not yet been migrated to cloud storage.'}));
 app.use((e:any,_q:any,r:any,_n:any)=>{console.error('[cloud_api] request failed');r.status(e.status===400?400:503).json({message:'Không kết nối được kho dữ liệu. Thay đổi chưa được xác nhận; vui lòng thử lại.'});});return app;
}
