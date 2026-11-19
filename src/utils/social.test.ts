import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectPlatform,
  extractSocialId,
  validateSocialUrl,
  formatDateVietnamese,
  generateSocialEmbedUrl,
} from './social.ts';

test('detectPlatform correctly identifies Facebook URLs', () => {
  assert.equal(detectPlatform('https://www.facebook.com/ChoiOiDungBai/posts/102938475'), 'facebook');
  assert.equal(detectPlatform('https://fb.watch/x7K29s/'), 'facebook');
  assert.equal(detectPlatform('https://m.facebook.com/story.php?story_fbid=98765'), 'facebook');
});

test('detectPlatform correctly identifies TikTok URLs', () => {
  assert.equal(detectPlatform('https://www.tiktok.com/@choioidungbai_/video/73289182379128'), 'tiktok');
  assert.equal(detectPlatform('https://vt.tiktok.com/ZS2k98a/'), 'tiktok');
  assert.equal(detectPlatform('https://www.tiktok.com/@choioidungbai_'), 'tiktok');
});

test('detectPlatform returns null for other domains', () => {
  assert.equal(detectPlatform('https://google.com'), null);
  assert.equal(detectPlatform(''), null);
});

test('extractSocialId extracts correct video/post IDs', () => {
  assert.equal(
    extractSocialId('https://www.tiktok.com/@choioidungbai_/video/73289182379128', 'tiktok'),
    '73289182379128'
  );
  assert.equal(
    extractSocialId('https://www.facebook.com/ChoiOiDungBai/posts/123456789', 'facebook'),
    '123456789'
  );
});

test('validateSocialUrl validates supported URLs', () => {
  const fbResult = validateSocialUrl('https://www.facebook.com/ChoiOiDungBai');
  assert.equal(fbResult.valid, true);
  assert.equal(fbResult.platform, 'facebook');

  const ttResult = validateSocialUrl('https://www.tiktok.com/@choioidungbai_');
  assert.equal(ttResult.valid, true);
  assert.equal(ttResult.platform, 'tiktok');

  const invalidResult = validateSocialUrl('not-a-valid-url');
  assert.equal(invalidResult.valid, false);

  const unsupportedResult = validateSocialUrl('https://instagram.com/p/123');
  assert.equal(unsupportedResult.valid, false);
});

test('generateSocialEmbedUrl produces valid embed paths', () => {
  const ttEmbed = generateSocialEmbedUrl(
    'https://www.tiktok.com/@choioidungbai_/video/73289182379128',
    'tiktok'
  );
  assert.ok(ttEmbed.includes('embed/v2/73289182379128'));

  const fbEmbed = generateSocialEmbedUrl(
    'https://www.facebook.com/ChoiOiDungBai/posts/123456',
    'facebook'
  );
  assert.ok(fbEmbed.includes('plugins/post.php'));
});
