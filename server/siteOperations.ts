import type { Express, RequestHandler, Request } from "express";
export const defaultOperations = {
  revision: 0,
  photoboothFrameUrl: "/assets/photobooth/frame.png",
  maintenance: {
    enabled: false,
    title: "Website đang được bảo trì",
    message: "Chòi Oi Đúng Bài đang cập nhật. Hẹn bạn quay lại sau.",
    accent: "#0A3C2E",
  },
  notifications: [] as any[],
};
export function installSiteOperations(
  app: Express,
  store: {
    get: (key: string) => Promise<any>;
    compareAndSet: (key: string, old: any, value: any) => Promise<boolean>;
  },
  auth: RequestHandler,
  authenticated: (q: Request) => boolean | Promise<boolean>,
) {
  const read = async () =>
    (await store.get("site-operations")) || structuredClone(defaultOperations);
  const wrap =
    (f: any): RequestHandler =>
    (q, r, n) => {
      Promise.resolve(f(q, r, n)).catch(n);
    };
  app.get(
    "/api/site-operations",
    wrap(async (_q: any, r: any) => {
      const s = await read();
      r.json({
        ...s,
        notifications: s.notifications.filter((n: any) => n.published),
      });
    }),
  );
  app.get(
    "/api/admin/site-operations",
    auth,
    wrap(async (_q: any, r: any) => r.json(await read())),
  );
  app.put(
    "/api/admin/site-operations",
    auth,
    wrap(async (q: any, r: any) => {
      const {
        maintenance: m,
        notifications: notes,
        revision,
        photoboothFrameUrl,
      } = q.body || {};
      if (
        !m ||
        typeof m.enabled !== "boolean" ||
        typeof m.title !== "string" ||
        m.title.length > 180 ||
        typeof m.message !== "string" ||
        m.message.length > 5000 ||
        !/^#[0-9a-f]{6}$/i.test(m.accent) ||
        !Array.isArray(notes) ||
        notes.length > 100
      )
        return r.status(400).json({ message: "Cấu hình không hợp lệ." });
      const ids = new Set();
      const clean = [];
      for (const n of notes) {
        if (
          typeof n.id !== "string" ||
          n.id.length > 100 ||
          ids.has(n.id) ||
          typeof n.title !== "string" ||
          !n.title.trim() ||
          n.title.length > 180 ||
          typeof n.message !== "string" ||
          n.message.length > 5000 ||
          typeof n.version !== "string" ||
          n.version.length > 80 ||
          typeof n.published !== "boolean" ||
          !Number.isFinite(Date.parse(n.time))
        )
          return r.status(400).json({ message: "Thông báo không hợp lệ." });
        ids.add(n.id);
        clean.push({
          id: n.id,
          title: n.title,
          message: n.message,
          version: n.version,
          time: n.time,
          published: n.published,
        });
      }
      if (
        photoboothFrameUrl !== undefined &&
        (typeof photoboothFrameUrl !== "string" ||
          !/^\/(?:assets\/photobooth\/frame\.png|api\/cms-images\/[a-zA-Z0-9-]+|uploads\/[a-zA-Z0-9._-]+\.png)$/.test(
            photoboothFrameUrl,
          ))
      )
        return r
          .status(400)
          .json({ message: "Khung ảnh phải được upload qua CMS." });
      const old = await store.get("site-operations");
      if ((old?.revision || 0) !== revision)
        return r
          .status(409)
          .json({
            message: "Cấu hình đã đổi ở phiên khác. Hãy tải lại trước khi lưu.",
          });
      const next = {
        revision: revision + 1,
        photoboothFrameUrl:
          photoboothFrameUrl || "/assets/photobooth/frame.png",
        maintenance: {
          enabled: m.enabled,
          title: m.title,
          message: m.message,
          accent: m.accent,
        },
        notifications: clean,
      };
      if (!(await store.compareAndSet("site-operations", old, next)))
        return r
          .status(409)
          .json({ message: "Có cập nhật đồng thời. Hãy tải lại." });
      r.json(next);
    }),
  );
  app.use(
    "/api",
    wrap(async (q: any, r: any, n: any) => {
      // Login/session/recovery and all authenticated CMS routes remain reachable.
      if (
        q.path.startsWith("/admin") ||
        q.path === "/health" ||
        q.path === "/site-operations"
      )
        return n();
      if (await authenticated(q)) return n();
      const state = await read();
      if (!state.maintenance.enabled) return n();
      r.status(503)
        .set("Retry-After", "120")
        .json({ maintenance: true, message: state.maintenance.message });
    }),
  );
}
