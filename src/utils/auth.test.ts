import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateAdminCredentials,
  validatePasswordReset,
  sanitizeTheme,
  sanitizeLanguage,
} from './auth.ts';

test('validateAdminCredentials accepts correct admin username and password', () => {
  const result = validateAdminCredentials({
    username: 'admin2512',
    password: 'admin2512',
  });
  assert.equal(result.valid, true);

  const result2 = validateAdminCredentials({
    username: 'ADMIN2512',
    password: 'admin2512',
  });
  assert.equal(result2.valid, true);
});

test('validateAdminCredentials rejects empty or whitespace username', () => {
  const result = validateAdminCredentials({
    username: '   ',
    password: 'choioidungbai',
  });
  assert.equal(result.valid, false);
  assert.match(result.message || '', /tài khoản/i);
});

test('validateAdminCredentials rejects empty password', () => {
  const result = validateAdminCredentials({
    username: 'admin',
    password: '  ',
  });
  assert.equal(result.valid, false);
  assert.match(result.message || '', /mật khẩu/i);
});

test('validateAdminCredentials rejects invalid username and defers password verification to server', () => {
  const resultUnknownUser = validateAdminCredentials({
    username: 'unknown_hacker',
    password: 'choioidungbai',
  });
  assert.equal(resultUnknownUser.valid, false);

  const resultWrongPass = validateAdminCredentials({
    username: 'admin',
    password: 'wrong_password_999',
  });
  assert.equal(resultWrongPass.valid, true, 'Client only validates shape; backend verifies passwords');
});

test('sanitizeTheme returns valid themes or defaults to light', () => {
  assert.equal(sanitizeTheme('dark'), 'dark');
  assert.equal(sanitizeTheme('light'), 'light');
  assert.equal(sanitizeTheme('unknown'), 'light');
  assert.equal(sanitizeTheme(null), 'light');
});

test('sanitizeLanguage returns valid language or defaults to vi', () => {
  assert.equal(sanitizeLanguage('en'), 'en');
  assert.equal(sanitizeLanguage('vi'), 'vi');
  assert.equal(sanitizeLanguage('fr'), 'vi');
  assert.equal(sanitizeLanguage(undefined), 'vi');
});

test('validatePasswordReset validates admin accounts and minimum length', () => {
  assert.equal(validatePasswordReset('admin2512').valid, true);
  assert.equal(validatePasswordReset('admin', 'newSecret123').valid, true);
  assert.equal(validatePasswordReset('').valid, false);
  assert.equal(validatePasswordReset('nonexistent_user').valid, false);
  assert.equal(validatePasswordReset('admin2512', '12').valid, false);
});
