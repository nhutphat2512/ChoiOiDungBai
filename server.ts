import {installWebsiteUpdates} from './server/websiteUpdates.ts';
import {installExperienceApi} from './server/experienceApi.ts';
import {installMultiplayer} from './server/multiplayer.ts';
import {jsonDocuments} from './server/jsonDocuments.ts';
import {installSiteOperations} from './server/siteOperations.ts';
import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import { installAdminAuth } from './server/adminAuth.ts';
import { GameResourceStore, gameResourcesRouter } from './server/gameResources.ts';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { socialDb, siteContentDb } from './server/db.ts';
import { facebookClient } from './server/facebookClient.ts';
import { tiktokClient } from './server/tiktokClient.ts';
import { syncScheduler } from './server/syncScheduler.ts';
import { realtimeHub } from './server/realtime.ts';
import { cacheRemoteImageLocally, extractSocialMetadataSmart, extractHashtags } from './server/socialExtractor.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const persistentRoot = process.env.PERSISTENT_DATA_DIR;
const UPLOADS_DIR = persistentRoot ? path.join(persistentRoot, 'uploads') : path.resolve(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const app = express();
app.set('trust proxy', 1);
app.get('/api/health', (_req, res) => res.json({success:true, version:'ChoiOiDungBai_V3'}));
app.use('/uploads', express.static(UPLOADS_DIR));
const PORT = Number(process.env.PORT || 3000);

// Binary game uploads must reach their parser before the legacy JSON parser.
const gameStore = new GameResourceStore();
app.use('/api/admin', express.json({ limit: '1mb' }));
const adminAuth = installAdminAuth(app);
const operationsFile=path.resolve(persistentRoot||'data','site-operations.json');
const operationsStore={get:async(_key:string)=>fs.existsSync(operationsFile)?JSON.parse(fs.readFileSync(operationsFile,'utf8')):null,compareAndSet:async(_key:string,old:any,next:any)=>{const current=fs.existsSync(operationsFile)?JSON.parse(fs.readFileSync(operationsFile,'utf8')):null;if(JSON.stringify(old)!==JSON.stringify(current))return false;fs.writeFileSync(operationsFile+'.tmp',JSON.stringify(next));fs.renameSync(operationsFile+'.tmp',operationsFile);return true;}};
app.use('/api/admin/site-operations',express.json({limit:'1mb'}));
installSiteOperations(app,operationsStore,adminAuth.requireAdmin,adminAuth.authenticated);

app.use('/api/game-resources', gameResourcesRouter(gameStore, adminAuth.requireAdmin, adminAuth.authenticated));


// Capture raw body for webhook HMAC signature verification & support 20mb image uploads
app.use(
  express.json({
    limit: '20mb',
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '20mb' }));
const multiplayerStore=jsonDocuments(path.resolve(persistentRoot||'data','multiplayer'),()=>[...gameStore.list('hoi_an'),...gameStore.list('binh_dinh')]);
installWebsiteUpdates(app,multiplayerStore,adminAuth.requireAdmin);
installExperienceApi(app,multiplayerStore,adminAuth.requireAdmin,{cleanup:multiplayerStore.cleanup});
installMultiplayer(app,multiplayerStore,{adminAuth:adminAuth.requireAdmin,secure:process.env.NODE_ENV==='production',enabled:process.env.MULTIPLAYER_ENABLED==='true',cleanup:multiplayerStore.cleanup});
app.use('/api', (req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !req.path.startsWith('/webhooks/') && !req.path.startsWith('/multiplayer/') && !req.path.startsWith('/experience/')) return adminAuth.requireAdmin(req, res, next);
  next();
});
app.use('/uploads', express.static(UPLOADS_DIR));

// ==========================================
// 1. META / FACEBOOK WEBHOOK ENDPOINTS
// ==========================================

/**
 * Meta Webhook Verification endpoint
 * Meta sends GET request with hub.mode, hub.verify_token, hub.challenge
 */
app.get('/api/webhooks/facebook', (req: Request, res: Response) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const expectedToken = facebookClient.getVerifyToken();

  if (mode === 'subscribe' && token === expectedToken) {
    console.log('[Meta Webhook] Verification successful for Facebook Page feed.');
    return res.status(200).send(challenge);
  }

  console.warn('[Meta Webhook] Verification failed. Token mismatch.');
  return res.status(403).send('Verification token mismatch');
});

/**
 * Meta Webhook Receiver endpoint
 * Meta calls POST whenever a new post/video/photo is published on the Fanpage
 */
app.post('/api/webhooks/facebook', async (req: Request, res: Response) => {
  const signature = req.headers['x-hub-signature-256'] as string | undefined;
  const rawBody = (req as any).rawBody;

  // Validate signature if configured
  if (rawBody && signature && !facebookClient.verifyWebhookSignature(rawBody, signature)) {
    console.warn('[Meta Webhook] Invalid HMAC signature!');
    return res.status(401).send('Invalid signature');
  }

  const body = req.body;
  if (body?.object === 'page') {
    let totalAdded = 0;
    for (const entry of body.entry || []) {
      const added = await facebookClient.handleWebhookChange(entry);
      totalAdded += added;
    }

    if (totalAdded > 0) {
      // Broadcast instant update to all connected web clients!
      const allPosts = socialDb.getAllPosts();
      realtimeHub.broadcast('NEW_POSTS', {
        platform: 'facebook',
        added: totalAdded,
        posts: allPosts,
      });
    }

    return res.status(200).send('EVENT_RECEIVED');
  }

  return res.status(404).send('Not a page event');
});

// ==========================================
// 2. TIKTOK WEBHOOK ENDPOINTS
// ==========================================

/**
 * TikTok Webhook Challenge
 */
app.get('/api/webhooks/tiktok', (req: Request, res: Response) => {
  const challenge = req.query['challenge'];
  const token = req.query['token'];

  if (token === tiktokClient.getVerifyToken()) {
    console.log('[TikTok Webhook] Verification successful.');
    return res.status(200).send(challenge);
  }
  return res.status(200).send(challenge || 'ok');
});

/**
 * TikTok Webhook Receiver endpoint (video.publish)
 */
app.post('/api/webhooks/tiktok', async (req: Request, res: Response) => {
  const body = req.body;
  const added = await tiktokClient.handleWebhookEvent(body);

  if (added > 0) {
    const allPosts = socialDb.getAllPosts();
    realtimeHub.broadcast('NEW_POSTS', {
      platform: 'tiktok',
      added,
      posts: allPosts,
    });
  }

  return res.status(200).json({ code: 0, message: 'success' });
});

// ==========================================
// 3. SERVER-SENT EVENTS (SSE) REALTIME STREAM
// ==========================================

app.get('/api/realtime', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const clientId = `client-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  realtimeHub.addClient(clientId, res);

  console.log(`[SSE Realtime] Client connected: ${clientId}. Total active: ${realtimeHub.getActiveCount()}`);
});

// ==========================================
// 4. DATA API & CONTROL ENDPOINTS
// ==========================================

/**
 * GET /api/posts: Retrieve all synced social posts
 */
app.get('/api/posts', (req: Request, res: Response) => {
  const platform = req.query.platform as string | undefined;
  const media_type = req.query.media_type as string | undefined;

  const posts = socialDb.getAllPosts({ platform, media_type });
  res.json({
    success: true,
    count: posts.length,
    data: posts,
  });
});

/**
 * GET /api/sync/status: Get engine & channel connection status
 */
app.get('/api/sync/status', (_req: Request, res: Response) => {
  const status = syncScheduler.getStatus();
  const logs = socialDb.getRecentLogs(15);
  res.json({
    success: true,
    status,
    recentLogs: logs,
  });
});

/**
 * POST /api/sync/trigger: Trigger on-demand sync run
 */
app.post('/api/sync/trigger', async (_req: Request, res: Response) => {
  try {
    const result = await syncScheduler.runSync('manual');
    res.json({
      success: true,
      result,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Lỗi đồng bộ';
    res.status(500).json({ success: false, error: msg });
  }
});

/**
 * GET /api/site-content: Retrieve persisted CMS content for all sections
 */
app.get('/api/site-content', (_req: Request, res: Response) => {
  const data = siteContentDb.getSiteContent();
  return res.json({ success: true, data });
});

/**
 * PUT /api/site-content: Persist partial or full CMS section content permanently
 */
app.put('/api/site-content', (req: Request, res: Response) => {
  const body = req.body;
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ success: false, message: 'Dữ liệu nội dung không hợp lệ.' });
  }
  const updated = body.replace === true && body.content && typeof body.content === 'object'
    ? siteContentDb.replaceSiteContent(body.content)
    : siteContentDb.updateSiteContent(body.content && typeof body.content === 'object' ? body.content : body);

  realtimeHub.broadcast('CONTENT_UPDATED', { content: updated });
  return res.json({ success: true, data: updated });
});

/**
 * DELETE /api/site-content: Clear persisted custom CMS overrides (reset to initial defaults)
 */
app.delete('/api/site-content', (_req: Request, res: Response) => {
  siteContentDb.clearSiteContent();
  realtimeHub.broadcast('CONTENT_UPDATED', { content: null });
  return res.json({ success: true });
});

/**
 * POST /api/upload-image: Save uploaded image (base64 data URI) permanently in /public/uploads
 */
app.post('/api/upload-image', (req: Request, res: Response) => {
  const { dataUrl, fileName } = req.body;
  if (!dataUrl || typeof dataUrl !== 'string') {
    return res.status(400).json({ success: false, message: 'Thiếu dữ liệu hình ảnh.' });
  }

  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([\s\S]+)$/i);
  if (!match) {
    return res.status(400).json({ success: false, message: 'Định dạng ảnh phải là PNG, JPG, WEBP hoặc GIF.' });
  }

  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const baseName = typeof fileName === 'string'
    ? fileName.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24)
    : 'img';
  const outName = `cms-${baseName || 'img'}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
  const outPath = path.join(UPLOADS_DIR, outName);

  try {
    const buffer = Buffer.from(match[2], 'base64');
    fs.writeFileSync(outPath, buffer);
    return res.json({ success: true, url: `/uploads/${outName}` });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Không thể lưu tệp ảnh lên máy chủ.' });
  }
});

/**
 * POST /api/posts: Ingest new post manually as backup
 */
app.post('/api/posts', async (req: Request, res: Response) => {
  const { platform, external_post_id, permalink, content_text, media_type, thumbnail_url, is_featured, author } = req.body;

  if (!permalink || !platform) {
    return res.status(400).json({ success: false, message: 'Thiếu thông tin permalink hoặc platform.' });
  }

  const cachedThumb = thumbnail_url ? await cacheRemoteImageLocally(String(thumbnail_url), String(platform)) : '/Logo.png';
  const extId = external_post_id || `manual_${Date.now()}`;
  const { record, isNew } = socialDb.upsertPost({
    platform,
    external_post_id: extId,
    permalink,
    content_text: content_text || 'Bài đăng mới từ mạng xã hội',
    media_type: media_type || 'image',
    thumbnail_url: cachedThumb || '/Logo.png',
    published_at: new Date().toISOString(),
    sync_status: 'synced',
    is_featured: Boolean(is_featured),
    author: author || (platform === 'facebook' ? 'Chòi Ôi Đúng Bài Fanpage' : '@choioidungbai_'),
  });

  if (isNew) {
    const allPosts = socialDb.getAllPosts();
    realtimeHub.broadcast('NEW_POSTS', {
      platform,
      added: 1,
      posts: allPosts,
    });
  }

  return res.json({ success: true, post: record, isNew });
});

/**
 * GET /api/proxy-image: Server-side image streaming proxy
 * Bypasses CORS and CDN hotlink protection from TikTok / Facebook CDNs
 */
app.get('/api/proxy-image', async (req: Request, res: Response) => {
  // Capture full upstream image URL even if it has internal query parameters like ?x-expires=...&x-signature=...
  let imageUrl = (req.query.url as string) || '';
  const urlParamIdx = req.originalUrl.indexOf('url=');
  if (urlParamIdx !== -1) {
    const rawRest = req.originalUrl.substring(urlParamIdx + 4);
    try {
      imageUrl = decodeURIComponent(rawRest);
    } catch {
      imageUrl = rawRest;
    }
  }

  if (!imageUrl || (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://'))) {
    return res.status(400).send('Invalid image URL');
  }

  try {
    const isTikTok = imageUrl.includes('tiktok') || imageUrl.includes('ibytedtos.com') || imageUrl.includes('tiktokcdn');
    const isFacebook = imageUrl.includes('fbcdn.net') || imageUrl.includes('facebook') || imageUrl.includes('fb.com');

    const imageRes = await fetch(imageUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
        'Sec-Fetch-Dest': 'image',
        'Sec-Fetch-Mode': 'no-cors',
        'Sec-Fetch-Site': 'cross-site',
        ...(isTikTok ? { Referer: 'https://www.tiktok.com/' } : {}),
        ...(isFacebook ? { Referer: 'https://www.facebook.com/' } : {}),
      },
    });

    if (!imageRes.ok) {
      console.warn(`Upstream image proxy returned status ${imageRes.status} for ${imageUrl.substring(0, 80)}...`);
      return res.status(imageRes.status).send('Failed to fetch upstream image');
    }

    const contentType = imageRes.headers.get('content-type') || 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');

    const arrayBuffer = await imageRes.arrayBuffer();
    return res.send(Buffer.from(arrayBuffer));
  } catch (err) {
    return res.status(500).send('Proxy error');
  }
});

/**
 * POST /api/posts/sync-all: Synchronize batch posts from client to ensure zero data loss
 */
app.post('/api/posts/sync-all', (req: Request, res: Response) => {
  const { posts } = req.body;
  if (!Array.isArray(posts)) {
    return res.status(400).json({ success: false, message: 'Danh sách bài viết không hợp lệ.' });
  }

  for (const p of posts) {
    if ((p.permalink || p.url) && p.platform) {
      socialDb.upsertPost({
        id: p.id,
        platform: p.platform,
        external_post_id: p.external_post_id || p.externalId || p.id,
        permalink: p.permalink || p.url,
        content_text: p.content_text || p.title || p.description || 'Bài viết',
        media_type: p.media_type || p.mediaType || 'image',
        thumbnail_url: p.thumbnail_url || p.thumbnailUrl || '',
        media_metadata: p.media_metadata || (p.embedHtml ? { embed_html: p.embedHtml } : undefined),
        published_at: p.published_at || p.publishedAt || new Date().toISOString(),
        sync_status: 'synced',
        is_featured: p.is_featured !== undefined ? Boolean(p.is_featured) : Boolean(p.isFeatured),
        author: p.author || (p.platform === 'facebook' ? 'Chòi Ôi Đúng Bài Fanpage' : '@choioidungbai_'),
      });
    }
  }

  const allPosts = socialDb.getAllPosts();
  return res.json({ success: true, count: allPosts.length, posts: allPosts });
});

/**
 * POST /api/posts/clear-all: Clear all demo/seed posts
 */
app.post('/api/posts/clear-all', (_req: Request, res: Response) => {
  socialDb.clearAllPosts();
  const allPosts = socialDb.getAllPosts();
  realtimeHub.broadcast('POST_DELETED', {
    deletedId: 'all',
    posts: allPosts,
  });
  return res.json({ success: true, message: 'Đã xóa toàn bộ bài mẫu.' });
});

/**
 * POST /api/posts/preview-metadata: Instant smart preview of TikTok/Facebook link
 */
app.post('/api/posts/preview-metadata', async (req: Request, res: Response) => {
  const { url } = req.body;
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp link Facebook hoặc TikTok.' });
  }

  try {
    const metadata = await extractSocialMetadataSmart(url);
    return res.json({ success: true, metadata });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Lỗi trích xuất thông tin link';
    return res.status(400).json({ success: false, message: msg });
  }
});

/**
 * POST /api/posts/analyze-and-save: Auto-fetch, preview-confirmed and save real TikTok/Facebook link
 */
app.post('/api/posts/analyze-and-save', async (req: Request, res: Response) => {
  const { url, content_text, thumbnail_url, is_featured, media_type, frame_ratio } = req.body;
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp link Facebook hoặc TikTok.' });
  }

  try {
    const meta = await extractSocialMetadataSmart(url);

    // Apply any client-confirmed overrides and ensure remote custom thumbnail is cached locally
    const finalTitle = (typeof content_text === 'string' && content_text.trim()) ? content_text.trim() : meta.caption || meta.title;
    const rawThumb = (typeof thumbnail_url === 'string' && thumbnail_url.trim()) ? thumbnail_url.trim() : meta.thumbnailUrl;
    const finalThumbnail = await cacheRemoteImageLocally(rawThumb, meta.platform);
    const finalMediaType = (media_type as 'video' | 'image' | 'album' | 'reel') || meta.mediaType;

    const { record, isNew } = socialDb.upsertPost({
      platform: meta.platform,
      external_post_id: meta.externalId,
      permalink: meta.permalink,
      content_text: finalTitle,
      media_type: finalMediaType,
      thumbnail_url: finalThumbnail,
      media_metadata: { embed_html: meta.embedHtml, width: meta.width, height: meta.height, hashtags: extractHashtags(finalTitle), frame_ratio: ['9:16', '1:1', '16:9'].includes(frame_ratio) ? frame_ratio : meta.frameRatio },
      published_at: new Date().toISOString(),
      sync_status: 'synced',
      is_featured: is_featured !== undefined ? Boolean(is_featured) : true,
      author: meta.author,
    });

    const allPosts = socialDb.getAllPosts();
    realtimeHub.broadcast('NEW_POSTS', {
      platform: meta.platform,
      added: 1,
      posts: allPosts,
    });

    return res.json({ success: true, post: record, isNew, metadata: meta });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Lỗi xử lý link';
    return res.status(500).json({ success: false, error: msg });
  }
});

/**
 * PATCH /api/posts/:id: Update existing post fields (e.g. custom thumbnail, title)
 */
app.patch('/api/posts/:id', (req: Request, res: Response) => {
  const updated = socialDb.updatePost(req.params.id, req.body);
  if (updated) {
    const allPosts = socialDb.getAllPosts();
    realtimeHub.broadcast('POST_UPDATED', { post: updated, posts: allPosts });
    return res.json({ success: true, post: updated });
  }
  return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
});

/**
 * DELETE /api/posts/:id
 */
app.delete('/api/posts/:id', (req: Request, res: Response) => {
  const success = socialDb.deletePost(req.params.id);
  if (success) {
    const allPosts = socialDb.getAllPosts();
    realtimeHub.broadcast('POST_DELETED', {
      deletedId: req.params.id,
      posts: allPosts,
    });
    return res.json({ success: true });
  }
  return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
});

/**
 * POST /api/posts/:id/feature
 */
app.post('/api/posts/:id/feature', (req: Request, res: Response) => {
  const existing=socialDb.getAllPosts().find((p:any)=>p.id===req.params.id);
  const post=typeof req.body?.is_featured==='boolean'&&existing?socialDb.updatePost(req.params.id,{is_featured:req.body.is_featured}):socialDb.toggleFeatured(req.params.id);
  if (post) {
    const allPosts = socialDb.getAllPosts();
    realtimeHub.broadcast('POST_UPDATED', { post, posts: allPosts });
    return res.json({ success: true, post });
  }
  return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
});

// ==========================================
// 5. VITE INTEGRATION & SERVER STARTUP
// ==========================================

app.use((error:any,_req:Request,res:Response,_next:any)=>{console.error('[api] request failed');res.status(error.status===400?400:500).json({message:'Yêu cầu không hợp lệ hoặc máy chủ không xử lý được.'});});
app.use('/api', (_req, res) => res.status(404).json({ message: 'API không tồn tại.' }));

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    // Development mode: Mount Vite middleware
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/data/**', gameStore.directory + '/**'] },
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production mode: Serve dist files
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Start background periodic sync engine
  syncScheduler.start();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(`  CHÒI OI ĐÚNG BÀI — MEDIA WEB & AUTO-SYNC BACKEND   `);
    console.log(`  Dev Server running at: http://localhost:${PORT}     `);
    console.log(`  Meta Webhook URL: /api/webhooks/facebook            `);
    console.log(`  TikTok Webhook URL: /api/webhooks/tiktok            `);
    console.log(`  Realtime SSE Stream: /api/realtime                  `);
    console.log(`====================================================`);
  });
}

startServer();
