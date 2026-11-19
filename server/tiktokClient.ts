import { socialDb } from './db.ts';

export interface TikTokSyncResult {
  success: boolean;
  message: string;
  itemsFetched: number;
  itemsAdded: number;
  error?: string;
}

export class TikTokClient {
  private username: string;
  private clientKey: string;
  private clientSecret: string;
  private accessToken: string;
  private verifyToken: string;

  constructor() {
    this.username = process.env.TIKTOK_ACCOUNT_USERNAME || 'choioidungbai_';
    this.clientKey = process.env.TIKTOK_CLIENT_KEY || '';
    this.clientSecret = process.env.TIKTOK_CLIENT_SECRET || '';
    this.accessToken = process.env.TIKTOK_ACCESS_TOKEN || '';
    this.verifyToken = process.env.TIKTOK_WEBHOOK_VERIFY_TOKEN || 'choioi_tiktok_webhook_secret_2026';
  }

  public isConfigured(): boolean {
    return Boolean(this.accessToken && this.accessToken.trim().length > 10);
  }

  public getVerifyToken(): string {
    return this.verifyToken;
  }

  /**
   * Fetch video list from TikTok Display API or official oEmbed
   */
  public async fetchLatestVideos(): Promise<TikTokSyncResult> {
    if (!this.isConfigured()) {
      return {
        success: true,
        message:
          'Chưa cấu hình TIKTOK_ACCESS_TOKEN. Endpoint Webhook TikTok đang lắng nghe tại /api/webhooks/tiktok.',
        itemsFetched: 0,
        itemsAdded: 0,
      };
    }

    try {
      // Official TikTok Display API endpoint for video list
      const url = `https://open.tiktokapis.com/v2/video/list/?fields=id,title,video_description,duration,cover_image_url,embed_html,embed_link,create_time`;

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
          'User-Agent': 'ChoiOiDungBai-Sync-Engine/1.0',
        },
        body: JSON.stringify({ max_count: 20 }),
      });

      const data = await res.json();

      if (!res.ok || data.error?.code !== 'ok') {
        const errorMsg = data.error?.message || `Lỗi HTTP ${res.status}`;
        socialDb.addLog({
          platform: 'tiktok',
          trigger: 'scheduler',
          status: 'error',
          message: `Lỗi TikTok API: ${errorMsg}`,
          items_fetched: 0,
          items_added: 0,
        });
        return {
          success: false,
          message: `Lỗi TikTok API: ${errorMsg}`,
          itemsFetched: 0,
          itemsAdded: 0,
          error: errorMsg,
        };
      }

      const videos = data.data?.videos || [];
      let addedCount = 0;

      for (const vid of videos) {
        const permalink = vid.embed_link || `https://www.tiktok.com/@${this.username}/video/${vid.id}`;

        const { isNew } = socialDb.upsertPost({
          platform: 'tiktok',
          external_post_id: vid.id,
          permalink: permalink,
          content_text: vid.video_description || vid.title || 'Video mới từ kênh TikTok CHÒI OI ĐÚNG BÀI',
          media_type: 'video',
          thumbnail_url: vid.cover_image_url || '/assets/aistudio/8_96865823.png',
          media_metadata: {
            duration: vid.duration,
            embed_html: vid.embed_html,
          },
          published_at: new Date((vid.create_time || Date.now() / 1000) * 1000).toISOString(),
          sync_status: 'synced',
          is_featured: false,
          author: `@${this.username}`,
        });

        if (isNew) addedCount++;
      }

      socialDb.addLog({
        platform: 'tiktok',
        trigger: 'scheduler',
        status: 'success',
        message: `Đồng bộ TikTok thành công: ${videos.length} video (${addedCount} video mới).`,
        items_fetched: videos.length,
        items_added: addedCount,
      });

      return {
        success: true,
        message: `Đồng bộ TikTok hoàn tất: ${videos.length} video (${addedCount} video mới)`,
        itemsFetched: videos.length,
        itemsAdded: addedCount,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối TikTok Display API';
      socialDb.addLog({
        platform: 'tiktok',
        trigger: 'scheduler',
        status: 'error',
        message: msg,
        items_fetched: 0,
        items_added: 0,
      });
      return {
        success: false,
        message: msg,
        itemsFetched: 0,
        itemsAdded: 0,
        error: msg,
      };
    }
  }

  /**
   * Process incoming Webhook event from TikTok
   */
  public async handleWebhookEvent(eventPayload: any): Promise<number> {
    let addedCount = 0;
    try {
      if (eventPayload.event === 'video.publish' && eventPayload.content) {
        const item = eventPayload.content;
        const videoId = item.share_id || item.video_id || `tt_${Date.now()}`;
        const permalink = `https://www.tiktok.com/@${this.username}/video/${videoId}`;

        const { isNew } = socialDb.upsertPost({
          platform: 'tiktok',
          external_post_id: videoId,
          permalink: permalink,
          content_text: item.desc || item.title || 'Video mới vừa được đăng tải trên kênh TikTok @choioidungbai_',
          media_type: 'video',
          thumbnail_url: item.cover || '/assets/aistudio/8_96865823.png',
          published_at: new Date(item.create_time * 1000 || Date.now()).toISOString(),
          sync_status: 'synced',
          is_featured: true,
          author: `@${this.username}`,
        });

        if (isNew) addedCount++;

        socialDb.addLog({
          platform: 'tiktok',
          trigger: 'webhook',
          status: 'success',
          message: `Nhận Webhook TikTok: video ${videoId} đã được đồng bộ tự động.`,
          items_fetched: 1,
          items_added: addedCount,
        });
      }
    } catch (e) {
      console.error('Error handling TikTok webhook', e);
    }
    return addedCount;
  }
}

export const tiktokClient = new TikTokClient();
