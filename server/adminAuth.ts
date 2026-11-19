import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Express, RequestHandler, Request } from 'express';

export function installAdminAuth(app: Express, directory = path.resolve('data')) {
  fs.mkdirSync(directory, { recursive: true });
  const file = path.join(directory, 'admin_credentials.json');
  const sessions = new Map<string, number>();
  const attempts = new Map<string, { count: number; until: number }>();
  const digest = (value: string, salt: string) => crypto.scryptSync(value, salt, 64).toString('hex');
  const credential = () => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  const authenticated = (req: Request) => {
    const token = req.headers.cookie?.split(';').map(v => v.trim()).find(v => v.startsWith('choioi_session='))?.slice(15);
    if (!token) return false;
    const expiry = sessions.get(token) || 0;
    if (expiry <= Date.now()) { sessions.delete(token); return false; }
    return true;
  };
  const requireAdmin: RequestHandler = (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!authenticated(req)) return void res.status(401).json({ message: 'Phiên Admin hết hạn. Vui lòng đăng nhập lại.' });
    if (req.method !== 'GET' && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
      return void res.status(403).json({ message: 'Nguồn yêu cầu không hợp lệ.' });
    next();
  };
  app.post('/api/admin/login', (req, res) => {
    const key = req.ip || 'local';
    const entry = attempts.get(key);
    if (entry && entry.until > Date.now() && entry.count >= 10) return void res.status(429).json({ message: 'Thử lại sau 15 phút.' });
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string' || password.length > 256)
      return void res.status(400).json({ message: 'Thông tin đăng nhập không hợp lệ.' });
    const saved = credential();
    const fallback = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV !== 'production' ? 'admin2512' : '');
    const valid = saved ? crypto.timingSafeEqual(Buffer.from(digest(password, saved.salt), 'hex'), Buffer.from(saved.hash, 'hex')) : Boolean(fallback) && password === fallback;
    if (!['admin', 'admin2512'].includes(username.trim().toLowerCase()) || !valid) {
      attempts.set(key, { count: entry && entry.until > Date.now() ? entry.count + 1 : 1, until: Date.now() + 900000 });
      return void res.status(401).json({ message: 'Tài khoản hoặc mật khẩu không chính xác.' });
    }
    attempts.delete(key);
    for (const [token, expiry] of sessions) if (expiry < Date.now()) sessions.delete(token);
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, Date.now() + 8 * 3600000);
    res.cookie('choioi_session', token, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', maxAge: 8 * 3600000, path: '/' });
    res.json({ success: true, username: username.trim(), token: 'cookie-session' });
  });
  app.get('/api/admin/session', requireAdmin, (_req, res) => { res.json({ success: true }); });
  app.post('/api/admin/logout', requireAdmin, (req, res) => {
    const token = req.headers.cookie?.split(';').map(v => v.trim()).find(v => v.startsWith('choioi_session='))?.slice(15);
    if (token) sessions.delete(token);
    res.clearCookie('choioi_session', { path: '/' });
    res.json({ success: true });
  });
  app.post('/api/admin/reset-password', requireAdmin, (req, res) => {
    const password = req.body?.newPassword;
    if (typeof password !== 'string' || password.length < 8 || password.length > 256)
      return void res.status(400).json({ message: 'Mật khẩu cần từ 8 đến 256 ký tự.' });
    const salt = crypto.randomBytes(16).toString('hex');
    try {
      fs.writeFileSync(file + '.tmp', JSON.stringify({ salt, hash: digest(password, salt) }), { mode: 0o600 });
      fs.renameSync(file + '.tmp', file);
      sessions.clear();
      res.clearCookie('choioi_session', { path: '/' });
      res.json({ success: true, message: 'Đã đổi mật khẩu. Vui lòng đăng nhập lại.' });
    } catch { res.status(500).json({ message: 'Không lưu được mật khẩu.' }); }
  });
  return { requireAdmin, authenticated };
}
