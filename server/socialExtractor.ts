import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';

export type SocialPlatform = 'facebook' | 'tiktok';
export type SocialMediaType = 'image' | 'video' | 'album' | 'reel';
export type ExtractionQuality = 'complete' | 'partial' | 'fallback';

export interface ExtractedSocialMetadata {
  platform: SocialPlatform;
  permalink: string;
  title: string;
  caption: string;
  author: string;
  thumbnailUrl: string;
  mediaType: SocialMediaType;
  embedHtml: string;
  externalId: string;
  frameRatio: '9:16' | '1:1' | '16:9';
  width?: number;
  height?: number;
  hashtags: string[];
  extractionQuality: ExtractionQuality;
  extractionMethod: 'oembed' | 'direct-scrape' | 'facebook-plugin' | 'gemini-ai' | 'fallback';
}

const USELESS_TITLE_PATTERNS = [
  /^facebook$/i,
  /^log\s*in/i,
  /^đăng\s*nhập/i,
  /^sign\s*up/i,
  /^create\s+new\s+account/i,
  /^you\s+must\s+log\s*in/i,
  /^bạn\s+phải\s+đăng\s*nhập/i,
  /^content\s+not\s+found/i,
  /^this\s+content\s+isn'?t\s+available/i,
  /^tiktok$/i,
  /^tiktok\s*[-–—]\s*make\s*your\s*day/i,
  /^make\s*your\s*day/i,
  /^watch\s+more\s+trending/i,
  /^explore\s+more\s+on\s+facebook/i,
  /^error$/i,
  /^just\s+a\s+moment/i,
];

const USELESS_IMAGE_PATTERNS = [
  /poster-square\.png/i,
  /tiktok-logo/i,
  /fb_icon/i,
  /rsrc\.php\/v\d+\/.*\.(?:png|gif|ico)/i,
  /static\.xx\.fbcdn\.net\/rsrc/i,
  /facebook\.com\/images\/fb_icon/i,
  /1x1\.(?:png|gif)/i,
  /safe_image\.php\?.*w=1&h=1/i,
];

export function decodeHtmlEntities(str: string): string {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, '/')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

export function isUselessTitle(title: string | undefined | null): boolean {
  if (!title) return true;
  const cleaned = title.replace(/\s+/g, ' ').trim();
  if (cleaned.length < 4) return true;
  if (USELESS_TITLE_PATTERNS.some((re) => re.test(cleaned))) return true;
  if (/^(?:facebook|tiktok)\s*[\|\-·•]\s*(?:đăng nhập|log in)/i.test(cleaned)) return true;
  return false;
}

export function isUselessImage(url: string | undefined | null): boolean {
  if (!url) return true;
  const cleaned = url.trim();
  if (!cleaned || (!cleaned.startsWith('http://') && !cleaned.startsWith('https://') && !cleaned.startsWith('/'))) {
    return true;
  }
  return USELESS_IMAGE_PATTERNS.some((re) => re.test(cleaned));
}

export function normalizeSocialUrl(raw: string): {
  platform: SocialPlatform;
  normalizedUrl: string;
  isVideoOrReel: boolean;
  externalIdHint?: string;
} {
  let clean = raw.trim();
  if (!/^https?:\/\//i.test(clean)) {
    clean = `https://${clean}`;
  }
  const lower = clean.toLowerCase();
  const parsedUrl = new URL(clean);
  const host = parsedUrl.hostname.toLowerCase();
  const matches = (domain: string) => host === domain || host.endsWith('.' + domain);
  if (parsedUrl.username || parsedUrl.password || (parsedUrl.port && parsedUrl.port !== '443')) throw new Error('Đường dẫn không hợp lệ.');
  const isTikTok = matches('tiktok.com');
  const isFacebook = matches('facebook.com') || matches('fb.watch') || matches('fb.com');

  if (!isTikTok && !isFacebook) {
    throw new Error('Đường dẫn phải thuộc Facebook hoặc TikTok.');
  }

  let externalIdHint: string | undefined;
  if (isTikTok) {
    const vidMatch = clean.match(/\/(?:video|photo)\/(\d+)/);
    if (vidMatch) externalIdHint = `tt_${vidMatch[1]}`;
  } else {
    const fbIdMatch =
      clean.match(/\/reel\/(\d+)/) ||
      clean.match(/\/videos\/(\d+)/) ||
      clean.match(/\/posts\/([^/?#]+)/) ||
      clean.match(/[?&]v=(\d+)/) ||
      clean.match(/[?&]story_fbid=([^&]+)/) ||
      clean.match(/\/share\/(?:r|p|v)\/([^/?#]+)/);
    if (fbIdMatch) externalIdHint = `fb_${fbIdMatch[1]}`;
  }

  const isVideoOrReel =
    isTikTok ||
    lower.includes('/reel/') ||
    lower.includes('/videos/') ||
    lower.includes('/watch') ||
    lower.includes('fb.watch') ||
    lower.includes('/share/r/') ||
    lower.includes('/share/v/');

  return {
    platform: isTikTok ? 'tiktok' : 'facebook',
    normalizedUrl: clean,
    isVideoOrReel,
    externalIdHint,
  };
}

export function extractTikTokUniversalData(html: string): {
  title?: string;
  author?: string;
  thumbnailUrl?: string;
  mediaType?: SocialMediaType;
  width?: number; height?: number;
} {
  const result: {
    title?: string;
    author?: string;
    thumbnailUrl?: string;
    mediaType?: SocialMediaType;
    width?: number; height?: number;
  } = {};

  const scriptMatch =
    html.match(/<script[^>]*id=["']__UNIVERSAL_DATA_FOR_REHYDRATION__["'][^>]*>([\s\S]*?)<\/script>/i) ||
    html.match(/<script[^>]*id=["']SIGI_STATE["'][^>]*>([\s\S]*?)<\/script>/i);

  if (scriptMatch?.[1]) {
    try {
      const json = JSON.parse(scriptMatch[1]);
      const defaultScope = json?.__DEFAULT_SCOPE__ || json;
      const videoDetail =
        defaultScope?.['webapp.video-detail']?.itemInfo?.itemStruct ||
        defaultScope?.['webapp.reflow.video.detail']?.itemInfo?.itemStruct;

      if (videoDetail) {
        if (typeof videoDetail.desc === 'string' && !isUselessTitle(videoDetail.desc)) {
          result.title = decodeHtmlEntities(videoDetail.desc.trim());
        }
        const uniqueId = videoDetail.author?.uniqueId || videoDetail.author?.nickname;
        if (uniqueId) {
          result.author = `@${String(uniqueId).replace(/^@/, '')}`;
        }
        const cover =
          videoDetail.video?.originCover ||
          videoDetail.video?.cover ||
          videoDetail.video?.dynamicCover ||
          videoDetail.imagePost?.images?.[0]?.imageURL?.urlList?.[0];
        if (typeof cover === 'string' && !isUselessImage(cover)) {
          result.thumbnailUrl = cover;
        }
        result.mediaType = videoDetail.imagePost ? 'album' : 'video';
        result.width = Number(videoDetail.video?.width) || undefined;
        result.height = Number(videoDetail.video?.height) || undefined;
      }
    } catch {
      // Fall back to regex matches below
    }
  }

  if (!result.title) {
    const descMatch = html.match(/"desc"\s*:\s*"([^"]{5,1500})"/);
    if (descMatch?.[1]) {
      try {
        const parsed = JSON.parse(`"${descMatch[1]}"`);
        if (!isUselessTitle(parsed)) result.title = parsed.trim();
      } catch {
        const dec = decodeHtmlEntities(descMatch[1]);
        if (!isUselessTitle(dec)) result.title = dec.trim();
      }
    }
  }

  if (!result.thumbnailUrl) {
    const imgMatch = html.match(/"(?:originCover|cover|dynamicCover|avatarLarger)"\s*:\s*"([^"]+)"/);
    if (imgMatch?.[1]) {
      try {
        const parsed = JSON.parse(`"${imgMatch[1]}"`);
        if (!isUselessImage(parsed)) result.thumbnailUrl = parsed;
      } catch {
        const cleaned = imgMatch[1].replace(/\\u002F/g, '/');
        if (!isUselessImage(cleaned)) result.thumbnailUrl = cleaned;
      }
    }
  }

  return result;
}

function getMetaTagContent(html: string, attrNames: string[]): string | undefined {
  for (const attr of attrNames) {
    const escaped = attr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, 'i');
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, 'i');
    const m = html.match(re1) || html.match(re2);
    if (m?.[1]) return decodeHtmlEntities(m[1].trim());
  }
  return undefined;
}

export function parseFacebookHtmlMetadata(html: string): {
  title?: string;
  author?: string;
  thumbnailUrl?: string;
  mediaType?: SocialMediaType;
  width?: number; height?: number;
} {
  const out: {
    title?: string;
    author?: string;
    thumbnailUrl?: string;
    mediaType?: SocialMediaType;
    width?: number; height?: number;
  } = {};

  const ogTitle = getMetaTagContent(html, ['og:title', 'twitter:title']);
  const ogDesc = getMetaTagContent(html, ['og:description', 'twitter:description', 'description']);
  const titleTagMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const docTitle = titleTagMatch?.[1] ? decodeHtmlEntities(titleTagMatch[1].trim()) : undefined;

  const candidates = [ogDesc, ogTitle, docTitle].filter((c): c is string => Boolean(c && !isUselessTitle(c)));
  if (candidates.length > 0) {
    // Prefer longer informative caption over short page name
    candidates.sort((a, b) => b.length - a.length);
    out.title = candidates[0];
  }

  // Try extracting caption from Facebook GraphQL / inline JSON blocks
  if (!out.title) {
    const msgMatch =
      html.match(/"message"\s*:\s*\{\s*"text"\s*:\s*"([^"]{8,3000})"/) ||
      html.match(/"text"\s*:\s*"([^"]{12,2000})"\s*,\s*"ranges"/) ||
      html.match(/<div[^>]*data-ft[^>]*>[\s\S]*?<p[^>]*>([\s\S]{10,1200}?)<\/p>/i);
    if (msgMatch?.[1]) {
      const stripTags = msgMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      try {
        const parsed = JSON.parse(`"${stripTags}"`);
        if (!isUselessTitle(parsed)) out.title = decodeHtmlEntities(parsed);
      } catch {
        const dec = decodeHtmlEntities(stripTags);
        if (!isUselessTitle(dec)) out.title = dec;
      }
    }
  }

  // Extract Facebook author/page name
  if (ogTitle && !isUselessTitle(ogTitle) && ogTitle.length <= 80 && !ogTitle.includes('...')) {
    const byParts = ogTitle.split(/\s+[-|•]\s+/);
    if (byParts.length > 1) {
      out.author = byParts[0].trim();
    }
  }

  // Extract thumbnail
  const ogImg = getMetaTagContent(html, ['og:image:secure_url', 'og:image:url', 'og:image', 'twitter:image', 'twitter:image:src']);
  if (ogImg && !isUselessImage(ogImg)) {
    out.thumbnailUrl = ogImg;
  }

  if (!out.thumbnailUrl) {
    const linkImg = html.match(/<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i);
    if (linkImg?.[1]) {
      const dec = decodeHtmlEntities(linkImg[1].trim());
      if (!isUselessImage(dec)) out.thumbnailUrl = dec;
    }
  }

  if (!out.thumbnailUrl) {
    const jsonImgMatch =
      html.match(/"preferred_thumbnail"\s*:\s*\{\s*"image"\s*:\s*\{\s*"uri"\s*:\s*"([^"]+)"/) ||
      html.match(/"full_picture"\s*:\s*"([^"]+)"/) ||
      html.match(/"image"\s*:\s*\{\s*"uri"\s*:\s*"([^"]+)"/) ||
      html.match(/"thumbnailImage"\s*:\s*\{\s*"uri"\s*:\s*"([^"]+)"/) ||
      html.match(/src=["'](https:\/\/scontent[^"']+)["']/i);
    if (jsonImgMatch?.[1]) {
      const rawUri = jsonImgMatch[1].replace(/\\u002F/g, '/').replace(/\\\//g, '/');
      const dec = decodeHtmlEntities(rawUri);
      if (!isUselessImage(dec)) out.thumbnailUrl = dec;
    }
  }

  const ogType = getMetaTagContent(html, ['og:type']);
  if (ogType?.includes('video') || html.includes('og:video')) {
    out.mediaType = 'video';
  }

  out.width = Number(getMetaTagContent(html, ['og:video:width', 'og:image:width'])) || undefined;
  out.height = Number(getMetaTagContent(html, ['og:video:height', 'og:image:height'])) || undefined;
  return out;
}

export function parseJsonFromAiText(text: string | undefined): Record<string, unknown> | null {
  if (!text) return null;
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    const parsed = JSON.parse(candidate);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    const objMatch = candidate.match(/\{[\s\S]*\}/);
    if (objMatch) {
      try {
        const parsed = JSON.parse(objMatch[0]);
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 8000): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function enrichWithGeminiAi(
  targetUrl: string,
  platform: SocialPlatform,
  partialTitle: string,
  partialThumb: string
): Promise<{ title?: string; caption?: string; author?: string; thumbnailUrl?: string; mediaType?: SocialMediaType } | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = [
      `Analyze this ${platform === 'tiktok' ? 'TikTok' : 'Facebook'} post or video URL: ${targetUrl}`,
      `Current scraped title/caption (may be missing or blocked): "${partialTitle || 'NONE'}"`,
      `Current scraped thumbnail: "${partialThumb || 'NONE'}"`,
      `Use URL context and Google Search grounding if needed to find the real post caption/summary, author name, and public thumbnail/cover image URL.`,
      `Do NOT invent fake URLs. Return ONLY valid JSON with keys:`,
      `{"title": "short headline in Vietnamese or original language", "caption": "full post caption/description", "author": "page or creator name", "thumbnailUrl": "valid https image url or empty string", "mediaType": "video|image|album|reel"}`,
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'You extract factual social post metadata (title, caption, author, thumbnailUrl, mediaType) from public web pages. Output strictly one JSON object and never fabricate non-existent image URLs.',
        tools: [{ urlContext: {} }, { googleSearch: {} }],
      },
    });

    const parsed = parseJsonFromAiText(response.text);
    if (!parsed) return null;

    const cleanStr = (val: unknown) => (typeof val === 'string' ? val.trim() : '');
    const title = cleanStr(parsed.title);
    const caption = cleanStr(parsed.caption);
    const author = cleanStr(parsed.author);
    const thumbnailUrl = cleanStr(parsed.thumbnailUrl);
    const rawMedia = cleanStr(parsed.mediaType);

    return {
      title: !isUselessTitle(title) ? title : undefined,
      caption: !isUselessTitle(caption) ? caption : undefined,
      author: author && !isUselessTitle(author) ? author : undefined,
      thumbnailUrl: thumbnailUrl && !isUselessImage(thumbnailUrl) ? thumbnailUrl : undefined,
      mediaType:
        rawMedia === 'video' || rawMedia === 'image' || rawMedia === 'album' || rawMedia === 'reel'
          ? rawMedia
          : undefined,
    };
  } catch (err) {
    console.warn('[socialExtractor] Gemini enrichment notice:', err instanceof Error ? err.message : err);
    return null;
  }
}

export async function cacheRemoteImageLocally(imageUrl: string, prefix = 'thumb'): Promise<string> {
  if (!imageUrl || imageUrl.startsWith('/') || imageUrl.startsWith('data:')) {
    return imageUrl;
  }
  if (!/^https?:\/\//i.test(imageUrl)) {
    return imageUrl;
  }

  try {
    const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads', 'thumbs');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const isTikTok = imageUrl.includes('tiktok') || imageUrl.includes('ibytedtos.com') || imageUrl.includes('tiktokcdn');
    const isFacebook = imageUrl.includes('fbcdn.net') || imageUrl.includes('facebook') || imageUrl.includes('fb.com');

    const res = await fetchWithTimeout(
      imageUrl,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
          ...(isTikTok ? { Referer: 'https://www.tiktok.com/' } : {}),
          ...(isFacebook ? { Referer: 'https://www.facebook.com/' } : {}),
        },
      },
      7000
    );

    if (!res.ok) return imageUrl;

    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.startsWith('image/')) return imageUrl;

    const ext = ct.includes('png') ? 'png' : ct.includes('webp') ? 'webp' : 'jpg';
    const hash = crypto.createHash('sha1').update(imageUrl).digest('hex').slice(0, 14);
    const fileName = `${prefix}-${hash}.${ext}`;
    const filePath = path.join(uploadsDir, fileName);

    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 400) return imageUrl; // Skip blank 1x1 pixels
    fs.writeFileSync(filePath, buf);

    return `/uploads/thumbs/${fileName}`;
  } catch {
    return imageUrl;
  }
}

const previewCache = new Map<string, {expires:number; value:ExtractedSocialMetadata}>();
export async function extractSocialMetadataSmart(inputUrl: string): Promise<ExtractedSocialMetadata> {
  const cached=previewCache.get(inputUrl.trim());
  if(cached && cached.expires>Date.now())return {...cached.value};
  const { platform, normalizedUrl, isVideoOrReel, externalIdHint } = normalizeSocialUrl(inputUrl);
  const isTikTok = platform === 'tiktok';

  let finalUrl = normalizedUrl;
  let title = '';
  let caption = '';
  let author = '';
  let width: number | undefined;
  let height: number | undefined;
  let thumbnailUrl = '';
  let mediaType: SocialMediaType = isVideoOrReel ? (normalizedUrl.includes('/reel/') ? 'reel' : 'video') : 'image';
  let embedHtml = '';
  let externalId = externalIdHint || `link_${crypto.createHash('sha256').update(normalizedUrl).digest('hex').slice(0, 20)}`;
  let extractionMethod: ExtractedSocialMetadata['extractionMethod'] = 'fallback';

  // Step 1: Resolve short links (vt.tiktok.com, vm.tiktok.com, fb.watch, /share/...)
  if (
    finalUrl.includes('vt.tiktok.com') ||
    finalUrl.includes('vm.tiktok.com') ||
    finalUrl.includes('/t/') ||
    finalUrl.includes('fb.watch') ||
    finalUrl.includes('/share/')
  ) {
    try {
      const r = await fetchWithTimeout(
        finalUrl,
        {
          method: 'GET',
          redirect: 'follow',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
          },
        },
        6000
      );
      if (r.url && !r.url.includes('/login')) {
        finalUrl = r.url;
        const reNorm = normalizeSocialUrl(finalUrl);
        if (reNorm.externalIdHint) externalId = reNorm.externalIdHint;
      }
    } catch {
      // Keep original URL if redirect timed out
    }
  }

  // Step 2: TikTok oEmbed + page scrape
  if (isTikTok) {
    try {
      const oembedRes = await fetchWithTimeout(
        `https://www.tiktok.com/oembed?url=${encodeURIComponent(finalUrl)}`,
        {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            Accept: 'application/json',
          },
        },
        6000
      );
      if (oembedRes.ok) {
        const data = (await oembedRes.json()) as Record<string, any>;
        width = Number(data.thumbnail_width) || undefined;
        height = Number(data.thumbnail_height) || undefined;
        if (typeof data.title === 'string' && !isUselessTitle(decodeHtmlEntities(data.title))) {
          title = decodeHtmlEntities(data.title.trim());
          caption = title;
          extractionMethod = 'oembed';
        }
        if (typeof data.author_name === 'string' && data.author_name.trim()) {
          author = `@${data.author_name.trim().replace(/^@/, '')}`;
        }
        if (typeof data.thumbnail_url === 'string' && !isUselessImage(data.thumbnail_url)) {
          thumbnailUrl = data.thumbnail_url;
          extractionMethod = 'oembed';
        }
        if (typeof data.html === 'string') {
          embedHtml = data.html;
        }
      }
    } catch {
      // Continue to HTML fallback
    }

    if (isUselessTitle(title) || !thumbnailUrl) {
      try {
        const res = await fetchWithTimeout(
          finalUrl,
          {
            redirect: 'follow',
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
              'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8',
            },
          },
          7000
        );
        if (res.ok) {
          const html = await res.text();
          const ttData = extractTikTokUniversalData(html);
          if (isUselessTitle(title) && ttData.title) {
            title = ttData.title;
            caption = ttData.title;
            extractionMethod = 'direct-scrape';
          }
          if (ttData.author) author = ttData.author;
          width = ttData.width || width; height = ttData.height || height;
          if (!thumbnailUrl && ttData.thumbnailUrl) {
            thumbnailUrl = ttData.thumbnailUrl;
            extractionMethod = 'direct-scrape';
          }
          if (ttData.mediaType) mediaType = ttData.mediaType;
        }
      } catch {
        // Proceed to AI step
      }
    }
  }

  // Step 3: Facebook Multi-Strategy Scrape (desktop, crawlers, mbasic, public embed plugin)
  if (!isTikTok) {
    const candidateUrls = [finalUrl];
    try {
      const parsed = new URL(finalUrl);
      if (parsed.hostname.includes('facebook.com')) {
        const mbasic = new URL(finalUrl);
        mbasic.hostname = 'mbasic.facebook.com';
        candidateUrls.push(mbasic.toString());

        const pluginEndpoint = isVideoOrReel ? 'https://www.facebook.com/plugins/video.php' : 'https://www.facebook.com/plugins/post.php';
        candidateUrls.push(`${pluginEndpoint}?href=${encodeURIComponent(finalUrl)}&show_text=true&width=500`);
      }
    } catch {
      // ignore invalid url parse
    }

    const userAgents = [
      'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
      'Twitterbot/1.0',
      'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
    ];

    const scrapeDeadline=Date.now()+12000;
    outer: for (const target of candidateUrls) {
      for (const ua of userAgents) {
        if(Date.now()>scrapeDeadline)break outer;
        if (!isUselessTitle(title) && thumbnailUrl) break outer;
        try {
          const res = await fetchWithTimeout(
            target,
            {
              redirect: 'follow',
              headers: {
                'User-Agent': ua,
                'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8',
                Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              },
            },
            5500
          );
          if (!res.ok) continue;
          const html = await res.text();
          const fbMeta = parseFacebookHtmlMetadata(html);
          if (isUselessTitle(title) && fbMeta.title) {
            title = fbMeta.title;
            caption = fbMeta.title;
            extractionMethod = target.includes('/plugins/') ? 'facebook-plugin' : 'direct-scrape';
          }
          if (fbMeta.author) author = fbMeta.author;
          width = fbMeta.width || width; height = fbMeta.height || height;
          if (!thumbnailUrl && fbMeta.thumbnailUrl) {
            thumbnailUrl = fbMeta.thumbnailUrl;
            extractionMethod = target.includes('/plugins/') ? 'facebook-plugin' : 'direct-scrape';
          }
          if (fbMeta.mediaType) mediaType = fbMeta.mediaType;
        } catch {
          // Try next endpoint / UA
        }
      }
    }
  }

  // Step 4: Smart AI Enrichment via @google/genai (URL Context + Search Grounding) whenever needed
  if ((isUselessTitle(title) || !thumbnailUrl) && process.env.GEMINI_API_KEY) {
    const aiMeta = await enrichWithGeminiAi(finalUrl, platform, title, thumbnailUrl);
    if (aiMeta) {
      if (isUselessTitle(title) && (aiMeta.caption || aiMeta.title)) {
        caption = aiMeta.caption || aiMeta.title || '';
        title = aiMeta.title || caption;
        extractionMethod = 'gemini-ai';
      }
      if (aiMeta.author) author = aiMeta.author;
      if (!thumbnailUrl && aiMeta.thumbnailUrl) {
        thumbnailUrl = aiMeta.thumbnailUrl;
        extractionMethod = 'gemini-ai';
      }
      if (aiMeta.mediaType) mediaType = aiMeta.mediaType;
    }
  }

  // Determine quality before applying local asset fallbacks
  const hasRealTitle = !isUselessTitle(title);
  const hasRealThumb = !isUselessImage(thumbnailUrl);
  const extractionQuality: ExtractionQuality =
    hasRealTitle && hasRealThumb ? 'complete' : hasRealTitle || hasRealThumb ? 'partial' : 'fallback';

  if (hasRealThumb) {
    thumbnailUrl = await cacheRemoteImageLocally(thumbnailUrl, platform);
  } else {
    thumbnailUrl = isTikTok ? '/assets/aistudio/8_96865823.png' : '/assets/aistudio/1_e5ff9299.png';
  }

  if (!hasRealTitle) {
    title = isTikTok
      ? 'Video TikTok — chưa lấy được caption'
      : 'Bài Facebook — chưa lấy được caption';
    caption = title;
  } else if (!caption) {
    caption = title;
  }

  const frameRatio = detectFrameRatio(width, height, isTikTok || mediaType === 'reel');

  const metadata: ExtractedSocialMetadata = {
    platform,
    permalink: finalUrl,
    title,
    caption,
    author,
    thumbnailUrl,
    mediaType,
    embedHtml,
    externalId,
    frameRatio, width, height, hashtags: extractHashtags(caption),
    extractionQuality,
    extractionMethod,
  };
  if(previewCache.size>=100)previewCache.delete(previewCache.keys().next().value!);
  previewCache.set(inputUrl.trim(),{expires:Date.now()+300000,value:metadata});
  return metadata;
}

export function extractHashtags(caption: string): string[] {
  return [...new Set((caption.match(/#[\p{L}\p{N}_]+/gu) || []).map(tag => tag.normalize('NFC')))];
}
export function detectFrameRatio(width?: number, height?: number, portraitFallback = false): '9:16' | '1:1' | '16:9' {
  if (width && height && width > 0 && height > 0) return width / height > 1.1 ? '16:9' : width / height < 0.9 ? '9:16' : '1:1';
  return portraitFallback ? '9:16' : '1:1';
}
