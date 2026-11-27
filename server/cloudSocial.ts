import express from 'express';
import crypto from 'node:crypto';
import {CloudStore} from './cloudStore.ts';
import {normalizeSocialUrl,parseFacebookHtmlMetadata,extractTikTokUniversalData,isUselessTitle,isUselessImage,extractHashtags,detectFrameRatio} from './socialExtractor.ts';

const LIMIT=2*1024*1024;
export async function publicResponse(url:string,validate:(url:string)=>void,fetcher:typeof fetch=fetch):Promise<{url:string;body:string}>{
 const signal=AbortSignal.timeout(8000);
 for(let i=0;i<5;i++){
  validate(url);const response=await fetcher(url,{redirect:'manual',signal,headers:{Accept:'text/html,application/json','User-Agent':'Mozilla/5.0'}});
  if(response.status>=300&&response.status<400){const location=response.headers.get('location');await response.body?.cancel();if(!location)throw Error('redirect');url=new URL(location,url).href;continue;}
  if(!response.ok)throw Error('blocked');
  const reader=response.body?.getReader();if(!reader)throw Error('empty');let body='',size=0;const decoder=new TextDecoder();
  try{while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>LIMIT)throw Error('too large');body+=decoder.decode(part.value,{stream:true});}body+=decoder.decode();}finally{await reader.cancel();}
  return {url,body};
 }
 throw Error('redirect limit');
}
export async function analyzePublicLink(input:string,fetcher:typeof fetch=fetch){
 const normalized=normalizeSocialUrl(input);const platform=normalized.platform;
 let url=normalized.normalizedUrl;let parsed:ReturnType<typeof parseFacebookHtmlMetadata>={};let method='fallback';
 try{
  if(platform==='tiktok'){
   const result=await publicResponse('https://www.tiktok.com/oembed?url='+encodeURIComponent(url),u=>{const p=new URL(u);if(p.protocol!=='https:'||p.hostname!=='www.tiktok.com')throw Error('host');},fetcher);
   const data=JSON.parse(result.body);parsed={title:data.title,author:data.author_name,thumbnailUrl:data.thumbnail_url,width:Number(data.thumbnail_width)||undefined,height:Number(data.thumbnail_height)||undefined,mediaType:'video'};method='oembed';
  }else{
   const result=await publicResponse(url,u=>{if(normalizeSocialUrl(u).platform!==platform)throw Error('platform');},fetcher);
   url=result.url;parsed=parseFacebookHtmlMetadata(result.body);method='direct-scrape';
  }
 }catch{/* Access restrictions are reported below; never invent content. */}
 if(platform==='tiktok'&&isUselessTitle(parsed.title||''))try{const result=await publicResponse(url,u=>{if(normalizeSocialUrl(u).platform!==platform)throw Error('platform');},fetcher);url=result.url;parsed=extractTikTokUniversalData(result.body);method='direct-scrape';}catch{}
 const caption=isUselessTitle(parsed.title||'')?'':parsed.title!;
 const thumbnailUrl=isUselessImage(parsed.thumbnailUrl||'')?'':parsed.thumbnailUrl!;
 const quality=caption&&thumbnailUrl&&!/(?:\.\.\.|…)\s*$/.test(caption)?'complete':caption||thumbnailUrl?'partial':'fallback';
 return {platform,permalink:url,title:caption,caption,author:parsed.author||'',thumbnailUrl,mediaType:parsed.mediaType||(platform==='tiktok'?'video':'image'),embedHtml:'',externalId:normalizeSocialUrl(url).externalIdHint||normalized.externalIdHint||'link_'+crypto.createHash('sha256').update(normalized.normalizedUrl).digest('hex').slice(0,20),width:parsed.width,height:parsed.height,frameRatio:detectFrameRatio(parsed.width,parsed.height,platform==='tiktok'),hashtags:extractHashtags(caption),extractionQuality:quality,extractionMethod:method,message:quality==='complete'?'': 'Facebook/TikTok chưa cung cấp đủ dữ liệu công khai hoặc đang chặn truy cập. Bạn có thể nhập caption và ảnh thủ công bên dưới.'};
}
/** Preserve platform thumbnails in existing Storage, never write serverless local disk. */
export async function storePlatformThumbnail(db:CloudStore,url:string):Promise<string>{
 if(!url||url.startsWith('/api/cms-images/'))return url;
 const valid=(value:string)=>{const u=new URL(value);const hosts=['fbcdn.net','fbsbx.com','tiktokcdn.com','tiktokcdn-us.com','tiktokcdn-eu.com','ibytedtos.com','byteoversea.com','ibyteimg.com','tiktok.com'];if(u.protocol!=='https:'||u.username||u.password||u.port||!hosts.some(h=>u.hostname===h||u.hostname.endsWith('.'+h)))throw Error('unsupported thumbnail host');};
 // Only platform-owned CDN images are fetched. User-supplied remote images remain URLs.
 try{valid(url);}catch{return url;}
 const signal=AbortSignal.timeout(8000);
 for(let i=0;i<4;i++){
  valid(url);const response=await fetch(url,{redirect:'manual',signal});
  if(response.status>=300&&response.status<400){const location=response.headers.get('location');await response.body?.cancel();if(!location)throw Error('thumbnail redirect');url=new URL(location,url).href;continue;}
  if(!response.ok)throw Error('thumbnail unavailable');
  const mime=response.headers.get('content-type')?.split(';')[0];const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'} as Record<string,string>)[mime||''];if(!ext)throw Error('unsupported thumbnail');
  const reader=response.body?.getReader();if(!reader)throw Error('empty thumbnail');const parts:Uint8Array[]=[];let size=0;
  try{while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>4*1024*1024)throw Error('thumbnail too large');parts.push(part.value);}}finally{await reader.cancel();}
  const bytes=Buffer.concat(parts);
  const validImage=ext==='jpg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:ext==='png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
  if(!validImage)throw Error('invalid image bytes');
  const id=crypto.randomUUID();const object='cms/social/'+id+'.'+ext;
  await db.request('/storage/v1/object/game/'+object,{method:'POST',headers:{'Content-Type':mime!,'x-upsert':'false'},body:bytes as any});
  await db.put('cms-image:'+id,{object,name:id+'.'+ext,verified:true});return '/api/cms-images/'+id;
 }
 throw Error('thumbnail redirect limit');
}
export function cloudSocial(db:CloudStore,auth:express.RequestHandler,analyze=analyzePublicLink){
 const router=express.Router();
 const route=(fn:any)=>(q:any,r:any,n:any)=>Promise.resolve(fn(q,r)).catch(n);
 const edit=(feature:boolean)=>route(async(q:any,r:any)=>{
  const id=q.params.id;if(!id||id.length>200)return r.status(400).json({success:false,message:'Mã bài không hợp lệ.'});
  for(let attempt=0;attempt<5;attempt++){
   const old=await db.get('posts');if(!Array.isArray(old))return r.status(404).json({message:'Không tìm thấy bài viết.'});
   const index=old.findIndex((p:any)=>p.id===id);if(index<0)return r.status(404).json({message:'Không tìm thấy bài viết.'});
   const patch:any={};
   if(feature)patch.is_featured=typeof q.body?.is_featured==='boolean'?q.body.is_featured:!old[index].is_featured;
   else{for(const key of ['content_text','thumbnail_url'])if(q.body?.[key]!==undefined){if(typeof q.body[key]!=='string'||q.body[key].length>20000)return r.status(400).json({message:'Nội dung không hợp lệ.'});patch[key]=q.body[key];}if(typeof q.body?.is_featured==='boolean')patch.is_featured=q.body.is_featured;}
   const next=old.map((p:any,i:number)=>i===index?{...p,...patch}:p);
   if(await db.compareAndSet('posts',old,next))return r.json({success:true,data:next[index]});
  }return r.status(409).json({message:'Có thay đổi đồng thời, vui lòng thử lại.'});
 });
 router.post('/:id/feature',auth,edit(true));router.patch('/:id',auth,edit(false));
 router.delete('/:id',auth,route(async(q:any,r:any)=>{
  const id=q.params.id;
  if(typeof id!=='string'||!id.trim()||id.length>200)return r.status(400).json({success:false,message:'Mã bài viết không hợp lệ.'});
  try{
   for(let attempt=0;attempt<5;attempt++){
    const old=await db.get('posts');
    if(old!==null&&!Array.isArray(old))throw Error('invalid posts document');
    const posts=old||[];const index=posts.findIndex((post:any)=>post.id===id);
    if(index<0)return r.status(404).json({success:false,message:'Không tìm thấy bài viết trên máy chủ. Hãy tải lại danh sách.'});
    const next=posts.filter((post:any)=>post.id!==id);
    if(await db.compareAndSet('posts',old,next))return r.json({success:true,deletedId:id});
   }
   return r.status(409).json({success:false,message:'Danh sách bài viết đang thay đổi. Bài chưa được xóa; vui lòng thử lại.'});
  }catch{return r.status(503).json({success:false,message:'Chưa xác nhận xóa bài do lỗi kết nối hoặc quyền lưu trữ máy chủ. Vui lòng tải lại danh sách rồi thử lại.'});}
 }));
 router.post('/preview-metadata',auth,route(async(q:any,r:any)=>{
  if(typeof q.body?.url!=='string'||q.body.url.length>2048)return r.status(400).json({success:false,message:'Vui lòng nhập link Facebook hoặc TikTok hợp lệ.'});
  try{const metadata=await analyze(q.body.url);r.json({success:true,metadata,message:metadata.message});}catch{r.status(400).json({success:false,message:'Link không hỗ trợ. Hãy dùng link bài viết Facebook hoặc TikTok và nhập nội dung thủ công nếu nền tảng chặn.'});}
 }));
 router.post('/analyze-and-save',auth,route(async(q:any,r:any)=>{
  if(typeof q.body?.url!=='string'||q.body.url.length>2048)return r.status(400).json({message:'Vui lòng nhập link hợp lệ.'});
  let meta;try{meta=await analyze(q.body.url);}catch{return r.status(400).json({success:false,message:'Vui lòng nhập link Facebook hoặc TikTok hợp lệ.'});}
  const caption=typeof q.body.content_text==='string'&&q.body.content_text.trim()?q.body.content_text.trim():meta.caption;
  let thumbnail=typeof q.body.thumbnail_url==='string'&&q.body.thumbnail_url.trim()?q.body.thumbnail_url.trim():meta.thumbnailUrl;
  if(!caption)return r.status(422).json({success:false,message:'Nền tảng chặn caption. Hãy nhập nội dung thủ công trong bản xem trước rồi lưu lại.'});
  if(thumbnail&&!thumbnail.startsWith('/api/cms-images/')){try{const u=new URL(thumbnail);if(u.protocol!=='https:'||u.username||u.password)throw Error();}catch{return r.status(400).json({message:'Ảnh phải dùng URL HTTPS hoặc ảnh CMS đã upload.'});}}
  try{thumbnail=await storePlatformThumbnail(db,thumbnail);}catch{return r.status(503).json({success:false,message:'Chưa lưu được ảnh thumbnail vào Storage. Bài chưa được lưu; vui lòng thử lại hoặc upload ảnh CMS thủ công.'});}
  for(let attempt=0;attempt<5;attempt++){
   const old=await db.get('posts');const posts=old||[];const index=posts.findIndex((p:any)=>p.platform===meta.platform&&(p.external_post_id===meta.externalId||p.permalink===meta.permalink));const existing=index>=0?posts[index]:null;
   const post={...existing,id:existing?.id||crypto.randomUUID(),platform:meta.platform,external_post_id:meta.externalId,content_text:caption,permalink:meta.permalink,published_at:existing?.published_at||new Date().toISOString(),thumbnail_url:thumbnail||existing?.thumbnail_url||'',author:meta.author||existing?.author||'',media_type:['video','image','album','reel'].includes(q.body.media_type)?q.body.media_type:meta.mediaType,media_metadata:{...existing?.media_metadata,embed_html:meta.embedHtml,width:meta.width,height:meta.height,frame_ratio:['9:16','1:1','16:9'].includes(q.body.frame_ratio)?q.body.frame_ratio:meta.frameRatio,hashtags:extractHashtags(caption)},is_featured:q.body.is_featured??existing?.is_featured??true,sync_status:'synced',last_synced_at:new Date().toISOString()};
   const next=[...posts];if(index>=0)next[index]=post;else next.unshift(post);
   if(await db.compareAndSet('posts',old,next))return r.json({success:true,post,isNew:!existing,metadata:meta});
  }
  r.status(409).json({success:false,message:'Có thay đổi đồng thời. Vui lòng thử lưu lại.'});
 }));return router;
}
