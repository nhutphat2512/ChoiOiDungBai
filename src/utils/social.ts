import { PlatformType } from '../types/index.ts';

/**
 * Detects whether a URL belongs to Facebook or TikTok
 */
export function detectPlatform(url: string): PlatformType | null {
  if (!url || typeof url !== 'string') return null;
  const clean = url.trim().toLowerCase();
  
  if (
    clean.includes('facebook.com') ||
    clean.includes('fb.watch') ||
    clean.includes('fb.com') ||
    clean.includes('m.facebook.com')
  ) {
    return 'facebook';
  }

  if (
    clean.includes('tiktok.com') ||
    clean.includes('vm.tiktok.com') ||
    clean.includes('vt.tiktok.com')
  ) {
    return 'tiktok';
  }

  return null;
}

/**
 * Extracts unique post or video ID from supported social platforms
 */
export function extractSocialId(url: string, platform: PlatformType): string | null {
  if (!url) return null;
  const trimmed = url.trim();

  if (platform === 'tiktok') {
    // Matches /video/734293849283492834 or ?is_from_webapp=...
    const match = trimmed.match(/\/video\/(\d+)/i);
    if (match && match[1]) return match[1];

    // Matches @user/video/(\d+)
    const userMatch = trimmed.match(/@[^/]+\/video\/(\d+)/i);
    if (userMatch && userMatch[1]) return userMatch[1];

    // Fallback: hash of url if specific id not extracted
    const simpleId = trimmed.split('?')[0].split('/').filter(Boolean).pop();
    return simpleId || null;
  }

  if (platform === 'facebook') {
    // Matches posts/12345 or /permalink/12345 or videos/12345 or story.php?story_fbid=12345
    const storyMatch = trimmed.match(/story_fbid=(\d+)/i);
    if (storyMatch && storyMatch[1]) return storyMatch[1];

    const postMatch = trimmed.match(/\/(?:posts|videos|reel|photos)\/([a-zA-Z0-9_\-.]+)/i);
    if (postMatch && postMatch[1]) return postMatch[1];

    const simpleId = trimmed.split('?')[0].split('/').filter(Boolean).pop();
    return simpleId || null;
  }

  return null;
}

/**
 * Validates social URL input for the manual ingestion system
 */
export function validateSocialUrl(url: string): {
  valid: boolean;
  platform?: PlatformType;
  message?: string;
} {
  if (!url || !url.trim()) {
    return { valid: false, message: 'Vui lòng nhập đường dẫn URL.' };
  }

  const trimmed = url.trim();
  try {
    new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return { valid: false, message: 'Đường dẫn URL không hợp lệ.' };
  }

  const platform = detectPlatform(trimmed);
  if (!platform) {
    return {
      valid: false,
      message: 'Hệ thống chỉ hỗ trợ liên kết từ Facebook hoặc TikTok.',
    };
  }

  return { valid: true, platform };
}

/**
 * Formats ISO date string into friendly Vietnamese date
 */
export function formatDateVietnamese(dateString: string): string {
  if (!dateString) return 'Gần đây';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return new Intl.DateTimeFormat('vi-VN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateString;
  }
}

/**
 * Builds standard embed URL for TikTok / Facebook iframe previews
 */
export function generateSocialEmbedUrl(url: string, platform: PlatformType): string {
  if (platform === 'tiktok') {
    const id = extractSocialId(url, 'tiktok');
    if (id && /^\d+$/.test(id)) {
      return `https://www.tiktok.com/embed/v2/${id}`;
    }
    return `https://www.tiktok.com/embed?url=${encodeURIComponent(url)}`;
  }

  if (platform === 'facebook') {
    return `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(
      url
    )}&width=500&show_text=true`;
  }

  return url;
}
