import { facebookClient } from './facebookClient.ts';
import { tiktokClient } from './tiktokClient.ts';
import { realtimeHub } from './realtime.ts';
import { socialDb } from './db.ts';

export interface SyncEngineStatus {
  isPolling: boolean;
  intervalMinutes: number;
  lastRunAt: string | null;
  nextRunAt: string | null;
  facebook: {
    configured: boolean;
    pageId: string;
    webhookEndpoint: string;
  };
  tiktok: {
    configured: boolean;
    username: string;
    webhookEndpoint: string;
  };
  totalPosts: number;
  activeClientCount: number;
}

class SyncScheduler {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private lastRunAt: string | null = null;
  private intervalMinutes: number;

  constructor() {
    this.intervalMinutes = parseInt(process.env.AUTO_SYNC_INTERVAL_MINUTES || '3', 10);
    if (isNaN(this.intervalMinutes) || this.intervalMinutes < 1) {
      this.intervalMinutes = 3;
    }
  }

  public start() {
    if (this.timer) return;
    this.isRunning = true;

    // Run first sync shortly after startup
    setTimeout(() => {
      this.runSync('scheduler');
    }, 5000);

    // Set recurring timer
    this.timer = setInterval(() => {
      this.runSync('scheduler');
    }, this.intervalMinutes * 60 * 1000);

    console.log(`[Auto-Sync Engine] Started background scheduler: runs every ${this.intervalMinutes}m`);
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.isRunning = false;
  }

  public async runSync(trigger: 'scheduler' | 'manual' | 'webhook'): Promise<{
    facebook: any;
    tiktok: any;
    totalAdded: number;
  }> {
    this.lastRunAt = new Date().toISOString();

    console.log(`[Auto-Sync Engine] Running sync task (trigger: ${trigger})...`);

    const fbResult = await facebookClient.fetchLatestPosts();
    const ttResult = await tiktokClient.fetchLatestVideos();

    const totalAdded = fbResult.itemsAdded + ttResult.itemsAdded;

    if (totalAdded > 0) {
      // Broadcast new posts event to all connected website clients!
      const allPosts = socialDb.getAllPosts();
      realtimeHub.broadcast('SYNC_UPDATED', {
        added: totalAdded,
        total: allPosts.length,
        trigger,
        posts: allPosts,
      });
      console.log(`[Auto-Sync Engine] Realtime broadcast sent: ${totalAdded} new posts.`);
    }

    return {
      facebook: fbResult,
      tiktok: ttResult,
      totalAdded,
    };
  }

  public getStatus(): SyncEngineStatus {
    const nextRun = this.lastRunAt
      ? new Date(new Date(this.lastRunAt).getTime() + this.intervalMinutes * 60 * 1000).toISOString()
      : null;

    return {
      isPolling: this.isRunning,
      intervalMinutes: this.intervalMinutes,
      lastRunAt: this.lastRunAt,
      nextRunAt: nextRun,
      facebook: {
        configured: facebookClient.isConfigured(),
        pageId: process.env.FB_PAGE_ID || 'ChoiOiDungBai',
        webhookEndpoint: '/api/webhooks/facebook',
      },
      tiktok: {
        configured: tiktokClient.isConfigured(),
        username: process.env.TIKTOK_ACCOUNT_USERNAME || 'choioidungbai_',
        webhookEndpoint: '/api/webhooks/tiktok',
      },
      totalPosts: socialDb.getAllPosts().length,
      activeClientCount: realtimeHub.getActiveCount(),
    };
  }
}

export const syncScheduler = new SyncScheduler();
