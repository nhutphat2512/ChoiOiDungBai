import crypto from 'crypto';
import { socialDb, SocialPostRecord } from './db.ts';

export interface FacebookSyncResult {
  success: boolean;
  message: string;
  itemsFetched: number;
  itemsAdded: number;
  error?: string;
}

export class FacebookClient {
  private pageId: string;
  private accessToken: string;
  private appSecret: string;
  private verifyToken: string;

  constructor() {
    this.pageId = process.env.FB_PAGE_ID || 'ChoiOiDungBai';
    this.accessToken = process.env.FB_PAGE_ACCESS_TOKEN || '';
    this.appSecret = process.env.FB_APP_SECRET || '';
    this.verifyToken = process.env.FB_WEBHOOK_VERIFY_TOKEN || 'choioi_fb_webhook_secret_2026';
  }

  public isConfigured(): boolean {
    return Boolean(this.accessToken && this.accessToken.trim().length > 10);
  }

  public getVerifyToken(): string {
    return this.verifyToken;
  }

  /**
   * Verify signature sent by Meta Webhook (X-Hub-Signature-256)
   */
  public verifyWebhookSignature(rawBody: string | Buffer, signatureHeader?: string): boolean {
    if (!this.appSecret || !signatureHeader) {
      // If secret is not set, allow in development/testing mode
      return true;
    }

    try {
      const hmac = crypto.createHmac('sha256', this.appSecret);
      const digest = `sha256=${hmac.update(rawBody).digest('hex')}`;
      return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signatureHeader));
    } catch {
      return false;
    }
  }

  /**
   * Fetch latest feed items from Meta Graph API
   */
  public async fetchLatestPosts(): Promise<FacebookSyncResult> {
    if (!this.isConfigured()) {
      return {
        success: true,
        message:
          'Chưa cấu hình FB_PAGE_ACCESS_TOKEN. Endpoint Webhook Meta đang lắng nghe tại /api/webhooks/facebook.',
        itemsFetched: 0,
        itemsAdded: 0,
      };
    }

    try {
      const fields = [
        'id',
        'message',
        'created_time',
        'permalink_url',
        'attachments{media_type,type,media,subattachments,unshimmed_url}',
        'shares',
      ].join(',');

      const url = `https://graph.facebook.com/v20.0/${this.pageId}/feed?fields=${fields}&limit=20&access_token=${this.accessToken}`;

      const res = await fetch(url, { headers: { 'User-Agent': 'ChoiOiDungBai-Sync-Engine/1.0' } });
      const data = await res.json();

      if (!res.ok || data.error) {
        const errorMsg = data.error?.message || `Lỗi HTTP ${res.status}`;
        socialDb.addLog({
          platform: 'facebook',
          trigger: 'scheduler',
          status: 'error',
          message: `Lỗi Meta Graph API: ${errorMsg}`,
          items_fetched: 0,
          items_added: 0,
        });
        return {
          success: false,
          message: `Lỗi Meta Graph API: ${errorMsg}`,
          itemsFetched: 0,
          itemsAdded: 0,
          error: errorMsg,
        };
      }

      const items = data.data || [];
      let addedCount = 0;

      for (const item of items) {
        const attachment = item.attachments?.data?.[0];
        let mediaType: SocialPostRecord['media_type'] = 'status';
        let thumbUrl = '/assets/aistudio/7_7b9ca865.png';
        const subAttachments: string[] = [];

        if (attachment) {
          if (attachment.media_type === 'video' || attachment.type === 'video_inline') {
            mediaType = 'video';
            thumbUrl = attachment.media?.image?.src || thumbUrl;
          } else if (attachment.subattachments?.data?.length > 1) {
            mediaType = 'album';
            thumbUrl = attachment.media?.image?.src || thumbUrl;
            for (const sub of attachment.subattachments.data) {
              if (sub.media?.image?.src) {
                subAttachments.push(sub.media.image.src);
              }
            }
          } else if (attachment.media?.image?.src) {
            mediaType = 'image';
            thumbUrl = attachment.media.image.src;
          }
        }

        const { isNew } = socialDb.upsertPost({
          platform: 'facebook',
          external_post_id: item.id,
          permalink: item.permalink_url || `https://www.facebook.com/${item.id}`,
          content_text: item.message || 'Bài viết mới từ Facebook Fanpage CHÒI OI ĐÚNG BÀI',
          media_type: mediaType,
          thumbnail_url: thumbUrl,
          media_metadata: {
            sub_attachments: subAttachments.length > 0 ? subAttachments : undefined,
          },
          published_at: item.created_time || new Date().toISOString(),
          sync_status: 'synced',
          is_featured: false,
          author: 'Chòi Oi Đúng Bài Fanpage',
          shares_count: item.shares?.count || 0,
        });

        if (isNew) addedCount++;
      }

      socialDb.addLog({
        platform: 'facebook',
        trigger: 'scheduler',
        status: 'success',
        message: `Đồng bộ Facebook thành công. Đã lấy ${items.length} bài, phát hiện ${addedCount} bài mới.`,
        items_fetched: items.length,
        items_added: addedCount,
      });

      return {
        success: true,
        message: `Đồng bộ Facebook hoàn tất: ${items.length} bài đăng (${addedCount} bài mới)`,
        itemsFetched: items.length,
        itemsAdded: addedCount,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối Meta Graph API';
      socialDb.addLog({
        platform: 'facebook',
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
   * Process incoming Webhook change payload from Meta
   */
  public async handleWebhookChange(entry: any): Promise<number> {
    let newItemsCount = 0;
    try {
      const changes = entry.changes || [];
      for (const change of changes) {
        if (change.field === 'feed') {
          const val = change.value;
          const postId = val.post_id || `${this.pageId}_${val.item_id}`;
          const permalink = `https://www.facebook.com/${this.pageId}/posts/${val.item_id || postId}`;

          const { isNew } = socialDb.upsertPost({
            platform: 'facebook',
            external_post_id: postId,
            permalink: permalink,
            content_text: val.message || 'Bài đăng mới vừa được cập nhật trên Fanpage!',
            media_type: val.item === 'video' ? 'video' : val.item === 'photo' ? 'image' : 'status',
            thumbnail_url: val.photos?.[0] || '/assets/aistudio/7_7b9ca865.png',
            published_at: new Date(val.created_time * 1000 || Date.now()).toISOString(),
            sync_status: 'synced',
            is_featured: true,
            author: 'Chòi Oi Đúng Bài Fanpage',
          });

          if (isNew) newItemsCount++;
        }
      }

      socialDb.addLog({
        platform: 'facebook',
        trigger: 'webhook',
        status: 'success',
        message: `Nhận Webhook Meta: phát hiện ${newItemsCount} nội dung mới.`,
        items_fetched: 1,
        items_added: newItemsCount,
      });
    } catch (e) {
      console.error('Error handling Facebook webhook', e);
    }
    return newItemsCount;
  }
}

export const facebookClient = new FacebookClient();
