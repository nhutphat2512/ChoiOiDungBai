import {cloudCmsImages} from './cloudCmsImages.ts';
import {cloudResources} from './cloudResources.ts';
import express from 'express';
import crypto from 'node:crypto';
import {CloudStore} from './cloudStore.ts';
export function createCloudApp(db:CloudStore){
 const app=express();app.use((_q,r,n)=>{r.setHeader('Cache-Control','no-store');n();});app.use(express.json({limit:'1mb'}));
 const token=(req:express.Request)=>req.headers.cookie?.match(/(?:^|;\s*)choioi_session=([^;]+)/)?.[1];
 const hash=(s:string)=>crypto.createHash('sha256').update(s).digest('hex');
 const wrap=(fn:any)=>(req:any,res:any,next:any)=>Promise.resolve(fn(req,res,next)).catch(next);
 const auth=wrap(async(req:any,res:any,next:any)=>{const t=token(req),session=t&&await db.get('session:'+hash(t));const credentials=await db.get('credentials');if(!session||session.expires<Date.now()||(session.credentialVersion||'')!==(credentials?.hash||''))return res.status(401).json({message:'Vui lòng đăng nhập.'});if(!['GET','HEAD'].includes(req.method)&&req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return res.status(403).json({message:'Invalid origin'});next();});
 app.get('/api/health',(_q,r)=>r.json({success:true,storage:'supabase'}));
 app.post('/api/admin/login',wrap(async(q:any,r:any)=>{
 const {username,password}=q.body||{};if(typeof password!=='string'||password.length>256)return r.sendStatus(400);
 const attemptKey='attempt:'+hash(q.headers['x-forwarded-for']?.split(',')[0]||q.ip||'unknown');const attempts=await db.get(attemptKey);if(attempts?.until>Date.now()&&attempts.count>=10)return r.sendStatus(429);
 const saved=await db.get('credentials');const expected=saved?crypto.scryptSync(password,saved.salt,64).toString('hex'):password;
 const actual=saved?.hash||process.env.ADMIN_PASSWORD;
 const a=Buffer.from(expected),b=Buffer.from(actual||'');
 if(!actual||String(username||'').trim().toLowerCase()!==(process.env.ADMIN_USERNAME||'admin').trim().toLowerCase()||a.length!==b.length||!crypto.timingSafeEqual(a,b)){await db.put(attemptKey,{count:attempts?.until>Date.now()?attempts.count+1:1,until:Date.now()+900000});return r.status(401).json({message:'Sai tài khoản hoặc mật khẩu.'});}
 await db.remove(attemptKey);const t=crypto.randomBytes(32).toString('hex');await db.put('session:'+hash(t),{expires:Date.now()+28800000,credentialVersion:saved?.hash||''});r.cookie('choioi_session',t,{httpOnly:true,secure:true,sameSite:'strict',maxAge:28800000,path:'/'});r.json({success:true,token:'cookie-session'});}));
 app.get('/api/admin/session',auth,(_q,r)=>r.json({success:true}));
 app.post('/api/admin/logout',auth,wrap(async(q:any,r:any)=>{await db.remove('session:'+hash(token(q)!));r.clearCookie('choioi_session',{path:'/'});r.json({success:true});}));
 app.post('/api/admin/reset-password',auth,wrap(async(q:any,r:any)=>{const p=q.body.newPassword;if(typeof p!=='string'||p.length<8||p.length>256)return r.sendStatus(400);const salt=crypto.randomBytes(16).toString('hex');await db.put('credentials',{salt,hash:crypto.scryptSync(p,salt,64).toString('hex')});await db.remove('session:'+hash(token(q)!));r.clearCookie('choioi_session',{path:'/'});r.json({success:true});}));
 app.use('/api/cms-images',cloudCmsImages(db,auth));
 app.get('/api/site-content',wrap(async(_q:any,r:any)=>r.json({success:true,data:await db.get('site-content')})));
 app.put('/api/site-content',auth,wrap(async(q:any,r:any)=>{const patch=q.body?.content??q.body;if(!patch||typeof patch!=='object'||Array.isArray(patch))return r.status(400).json({message:'Nội dung không hợp lệ.'});const value={...await db.get('site-content'),...patch,updatedAt:new Date().toISOString()};await db.put('site-content',value);r.json({success:true,data:value});}));
 app.get('/uploads/:name',wrap(async(q:any,r:any)=>{const signed=await db.request('/storage/v1/object/sign/game/import/uploads/'+encodeURIComponent(q.params.name),{method:'POST',body:JSON.stringify({expiresIn:120})});r.redirect(db.url+'/storage/v1'+signed.signedURL);}));
 app.get('/api/posts',wrap(async(_q:any,r:any)=>{const data=await db.get('posts')||[];r.json({success:true,data,count:data.length});}));
 app.get('/api/sync/status',(_q,r)=>r.json({success:true,enabled:false,message:'Use platform webhooks or scheduled sync; no background interval.'}));
 app.get('/api/realtime',(_q,r)=>r.json({transport:'polling',intervalMs:15000}));
 app.get('/api/game-resources/public/:mode',wrap(async(q:any,r:any)=>{if(!['hoi_an','binh_dinh'].includes(q.params.mode))return r.sendStatus(400);const all=await db.get('game-resources')||[];r.json(all.filter((x:any)=>x.mode===q.params.mode&&x.status==='published'&&(x.kind!=='chant'||[x.cardId,x.audioId].every(id=>all.some((y:any)=>y.id===id&&y.mode===x.mode&&y.status==='published')))));}));
 app.use('/api/game-resources',cloudResources(db,auth));
 app.post('/api/storage/sign-upload',auth,wrap(async(q:any,r:any)=>{if(!/\.(png|webp|mp3|wav)$/i.test(q.body.name||''))return r.sendStatus(400);r.json(await db.signUpload(q.body.name));}));
 app.use('/api',(_q,r)=>r.status(501).json({message:'This route has not yet been migrated to cloud storage.'}));
 app.use((e:any,_q:any,r:any,_n:any)=>{console.error(e.message);r.status(503).json({message:'Cloud storage unavailable.'});});return app;
}
