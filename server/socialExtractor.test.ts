import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeHtmlEntities,
  isUselessTitle,
  isUselessImage,
  normalizeSocialUrl,
  extractTikTokUniversalData,
  parseFacebookHtmlMetadata,
  parseJsonFromAiText,
} from './socialExtractor.ts';

test('decodeHtmlEntities decodes named, decimal, hex, and unicode escapes', () => {
  const input = 'B&agrave;i Ch&ograve;i &amp; H&#x1ED9;i An &quot;Di s&#7843;n&quot; \\u002Ftest&#39;s';
  assert.equal(decodeHtmlEntities(input), 'B&agrave;i Ch&ograve;i & Hội An "Di sản" /test\'s');
});

test('isUselessTitle filters login walls and short noise', () => {
  assert.equal(isUselessTitle(''), true);
  assert.equal(isUselessTitle('ab'), true);
  assert.equal(isUselessTitle('Log in or sign up to view'), true);
  assert.equal(isUselessTitle('Facebook'), true);
  assert.equal(isUselessTitle('TikTok - Make Your Day'), true);
  assert.equal(isUselessTitle('Đăng nhập Facebook'), true);
  assert.equal(isUselessTitle('Hội Bài Chòi Phố Cổ Hội An cuối tuần'), false);
});

test('isUselessImage rejects tracking pixels, icons, and invalid schemes', () => {
  assert.equal(isUselessImage(''), true);
  assert.equal(isUselessImage('ftp://example.com/a.jpg'), true);
  assert.equal(isUselessImage('https://static.xx.fbcdn.net/rsrc.php/v3/yx/r/poster-square.png'), true);
  assert.equal(isUselessImage('https://www.facebook.com/images/fb_icon_325x325.png'), true);
  assert.equal(isUselessImage('https://scontent.fdad3-4.fna.fbcdn.net/v/photo.jpg'), false);
  assert.equal(isUselessImage('/assets/aistudio/1_e5ff9299.png'), false);
});

test('normalizeSocialUrl detects TikTok and Facebook URLs and extracts IDs', () => {
  const tt = normalizeSocialUrl('www.tiktok.com/@choioidungbai_/video/7399123456789012345');
  assert.equal(tt.platform, 'tiktok');
  assert.equal(tt.isVideoOrReel, true);
  assert.equal(tt.externalIdHint, 'tt_7399123456789012345');

  const fbReel = normalizeSocialUrl('https://www.facebook.com/reel/123456789012345');
  assert.equal(fbReel.platform, 'facebook');
  assert.equal(fbReel.isVideoOrReel, true);
  assert.equal(fbReel.externalIdHint, 'fb_123456789012345');

  const fbPost = normalizeSocialUrl('https://www.facebook.com/choioidungbai/posts/pfbid02XYZ');
  assert.equal(fbPost.platform, 'facebook');
  assert.equal(fbPost.isVideoOrReel, false);
  assert.equal(fbPost.externalIdHint, 'fb_pfbid02XYZ');

  assert.throws(() => normalizeSocialUrl('https://example.com/random'), /Facebook hoặc TikTok/);
});

test('extractTikTokUniversalData parses __UNIVERSAL_DATA_FOR_REHYDRATION__ payload', () => {
  const html = `
    <html>
      <script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">
        {
          "__DEFAULT_SCOPE__": {
            "webapp.video-detail": {
              "itemInfo": {
                "itemStruct": {
                  "desc": "Hô thai Bài Chòi tại sân khấu ven sông Hoài #baichoi",
                  "author": { "uniqueId": "choioidungbai_" },
                  "video": { "originCover": "https://p16-sign-sg.tiktokcdn.com/obj/cover123.jpg" }
                }
              }
            }
          }
        }
      </script>
    </html>
  `;
  const parsed = extractTikTokUniversalData(html);
  assert.equal(parsed.title, 'Hô thai Bài Chòi tại sân khấu ven sông Hoài #baichoi');
  assert.equal(parsed.author, '@choioidungbai_');
  assert.equal(parsed.thumbnailUrl, 'https://p16-sign-sg.tiktokcdn.com/obj/cover123.jpg');
  assert.equal(parsed.mediaType, 'video');
});

test('parseFacebookHtmlMetadata extracts informative caption, author, and scontent thumbnail', () => {
  const html = `
    <html>
      <head>
        <meta property="og:title" content="Chòi Oi Đúng Bài - Bài viết sự kiện" />
        <meta property="og:description" content="Giới thiệu trò chơi dân gian Bài Chòi kết hợp ấn phẩm truyền thông tương tác tại đại học." />
        <meta property="og:image" content="https://scontent.fdad3-1.fna.fbcdn.net/v/t39.30808-6/sample.jpg" />
        <meta property="og:type" content="article" />
      </head>
    </html>
  `;
  const meta = parseFacebookHtmlMetadata(html);
  assert.equal(meta.title, 'Giới thiệu trò chơi dân gian Bài Chòi kết hợp ấn phẩm truyền thông tương tác tại đại học.');
  assert.equal(meta.author, 'Chòi Oi Đúng Bài');
  assert.equal(meta.thumbnailUrl, 'https://scontent.fdad3-1.fna.fbcdn.net/v/t39.30808-6/sample.jpg');
});

test('parseJsonFromAiText parses fenced and inline JSON cleanly', () => {
  const fenced = '```json\n{"title":"Tin mới","caption":"Nội dung bài đăng","mediaType":"video"}\n```';
  const parsed = parseJsonFromAiText(fenced);
  assert.deepEqual(parsed, { title: 'Tin mới', caption: 'Nội dung bài đăng', mediaType: 'video' });
  assert.equal(parseJsonFromAiText('not json at all'), null);
});

test('rejects deceptive domains and credentials in social links', () => {
  for(const url of ['https://facebook.com.evil.test/a','https://evil.test/?url=tiktok.com','https://u:p@facebook.com/a']) assert.throws(()=>normalizeSocialUrl(url));
});

test('extracts Vietnamese hashtags and uses measured landscape dimensions', async () => {
  const {extractHashtags,detectFrameRatio}=await import('./socialExtractor.ts');
  assert.deepEqual(extractHashtags('Hội #BàiChòi #HoiAn #BàiChòi'), ['#BàiChòi','#HoiAn']);
  assert.equal(detectFrameRatio(1920,1080,true),'16:9');
  assert.equal(detectFrameRatio(1080,1920),'9:16');
  assert.equal(detectFrameRatio(1000,1000),'1:1');
  const data=parseFacebookHtmlMetadata('<meta property="og:video:width" content="1920"><meta property="og:video:height" content="1080">');
  assert.equal(data.width,1920);assert.equal(data.height,1080);
});
