import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'node:url';
function atomicWrite(file:string,value:unknown){fs.writeFileSync(file+'.tmp',JSON.stringify(value,null,2));fs.renameSync(file+'.tmp',file);}

export interface SocialPostRecord {
  id: string;
  platform: 'facebook' | 'tiktok';
  external_post_id: string;
  permalink: string;
  content_text: string;
  media_type: 'image' | 'video' | 'album' | 'status' | 'reel';
  thumbnail_url: string;
  media_metadata?: {
    frame_ratio?: '9:16' | '1:1' | '16:9';
    hashtags?: string[];
    width?: number;
    height?: number;
    duration?: number;
    sub_attachments?: string[];
    embed_html?: string;
  };
  published_at: string;
  last_synced_at: string;
  sync_status: 'synced' | 'pending' | 'error';
  is_featured: boolean;
  author: string;
  likes_count?: number;
  comments_count?: number;
  shares_count?: number;
  admin_overrides?:Partial<SocialPostRecord>;
}

export interface SyncLogRecord {
  id: string;
  timestamp: string;
  platform: 'facebook' | 'tiktok' | 'all';
  trigger: 'webhook' | 'scheduler' | 'manual';
  status: 'success' | 'warning' | 'error';
  message: string;
  items_fetched: number;
  items_added: number;
}

const DATA_DIR = process.env.PERSISTENT_DATA_DIR ? path.join(process.env.PERSISTENT_DATA_DIR, 'cms') : fileURLToPath(new URL('../data',import.meta.url));
const POSTS_FILE = path.join(DATA_DIR, 'social_posts.json');
const LOGS_FILE = path.join(DATA_DIR, 'sync_logs.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Empty initial seeds: only genuine user-added posts are stored
const INITIAL_SEEDS: SocialPostRecord[] = [];

class SocialRepository {
  private posts: SocialPostRecord[] = [];
  private logs: SyncLogRecord[] = [];

  constructor() {
    this.loadPosts();
    this.loadLogs();
  }

  private loadPosts() {
    try {
      if (fs.existsSync(POSTS_FILE)) {
        const raw = fs.readFileSync(POSTS_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        this.posts = Array.isArray(parsed) ? parsed : [];
      } else {
        this.posts = [];
        this.savePosts();
      }
    } catch {
      this.posts = [];
    }
  }

  private savePosts() {
    try {
      atomicWrite(POSTS_FILE,this.posts);
    } catch (e) {
      this.loadPosts();throw e;
    }
  }

  private loadLogs() {
    try {
      if (fs.existsSync(LOGS_FILE)) {
        const raw = fs.readFileSync(LOGS_FILE, 'utf-8');
        this.logs = JSON.parse(raw);
      } else {
        this.logs = [
          {
            id: `log-${Date.now()}`,
            timestamp: new Date().toISOString(),
            platform: 'all',
            trigger: 'scheduler',
            status: 'success',
            message: 'Khởi tạo hệ thống đồng bộ tự động CHÒI OI ĐÚNG BÀI thành công.',
            items_fetched: INITIAL_SEEDS.length,
            items_added: INITIAL_SEEDS.length,
          },
        ];
        this.saveLogs();
      }
    } catch {
      this.logs = [];
    }
  }

  private saveLogs() {
    try {
      fs.writeFileSync(LOGS_FILE, JSON.stringify(this.logs.slice(-100), null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to write sync_logs.json', e);
    }
  }

  public getAllPosts(filter?: { platform?: string; media_type?: string }): SocialPostRecord[] {
    let result = [...this.posts];
    if (filter?.platform && filter.platform !== 'all') {
      result = result.filter(p => p.platform === filter.platform);
    }
    if (filter?.media_type && filter.media_type !== 'all') {
      result = result.filter(p => p.media_type === filter.media_type);
    }
    return result.sort(
      (a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
    );
  }

  public getPostById(id: string): SocialPostRecord | undefined {
    return this.posts.find(p => p.id === id);
  }

  public findByExternalId(platform: 'facebook' | 'tiktok', externalId: string): SocialPostRecord | undefined {
    return this.posts.find(p => p.platform === platform && p.external_post_id === externalId);
  }

  /**
   * Upsert post with de-duplication: (platform + external_post_id)
   */
  public upsertPost(post: Omit<SocialPostRecord, 'id' | 'last_synced_at'> & { id?: string }): {
    record: SocialPostRecord;
    isNew: boolean;
  } {
    const existingIndex = this.posts.findIndex(
      p => p.platform === post.platform && p.external_post_id === post.external_post_id
    );

    const now = new Date().toISOString();

    if (existingIndex >= 0) {
      const updated: SocialPostRecord = {
        ...this.posts[existingIndex],
        ...post,
        ...this.posts[existingIndex].admin_overrides,
        id: this.posts[existingIndex].id,
        last_synced_at: now,
      };
      this.posts[existingIndex] = updated;
      this.savePosts();
      return { record: updated, isNew: false };
    } else {
      const created: SocialPostRecord = {
        ...post,
        id: post.id || `post-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        last_synced_at: now,
      };
      this.posts.unshift(created);
      this.savePosts();
      return { record: created, isNew: true };
    }
  }

  public updatePost(id: string, updates: Partial<SocialPostRecord>): SocialPostRecord | undefined {
    const idx = this.posts.findIndex(p => p.id === id || p.external_post_id === id);
    if (idx >= 0) {
      this.posts[idx] = {
        ...this.posts[idx],
        ...updates,
        admin_overrides:{...this.posts[idx].admin_overrides,...updates},
        last_synced_at: new Date().toISOString(),
      };
      this.savePosts();
      return this.posts[idx];
    }
    return undefined;
  }

  public deletePost(id: string): boolean {
    const prevLen = this.posts.length;
    this.posts = this.posts.filter(p => p.id !== id && p.external_post_id !== id);
    if (this.posts.length !== prevLen) {
      this.savePosts();
      return true;
    }
    return false;
  }

  public clearAllPosts(): void {
    this.posts = [];
    this.savePosts();
  }

  public toggleFeatured(id: string): SocialPostRecord | undefined {
    const post = this.posts.find(p => p.id === id);
    if (post) {
      post.is_featured = !post.is_featured;
      post.admin_overrides={...post.admin_overrides,is_featured:post.is_featured};
      this.savePosts();
      return post;
    }
    return undefined;
  }

  public addLog(log: Omit<SyncLogRecord, 'id' | 'timestamp'>) {
    const newLog: SyncLogRecord = {
      ...log,
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    this.logs.unshift(newLog);
    this.saveLogs();
    return newLog;
  }

  public getRecentLogs(limit = 20): SyncLogRecord[] {
    return this.logs.slice(0, limit);
  }
}

export const socialDb = new SocialRepository();

const SITE_CONTENT_FILE = path.join(DATA_DIR, 'site_content.json');

export class SiteContentRepository {
 private content:Record<string,unknown>|null=null;
 constructor(private file=SITE_CONTENT_FILE){if(fs.existsSync(file)){this.content=JSON.parse(fs.readFileSync(file,'utf8'));}}
 getSiteContent(){return this.content;}
 updateSiteContent(patch:Record<string,unknown>){return this.replaceSiteContent({...this.content,...patch});}
 replaceSiteContent(content:Record<string,unknown>){const next={...content,updatedAt:new Date().toISOString()};atomicWrite(this.file,next);this.content=next;return next;}
 clearSiteContent(){this.replaceSiteContent({});}
}
export const siteContentDb=new SiteContentRepository();
