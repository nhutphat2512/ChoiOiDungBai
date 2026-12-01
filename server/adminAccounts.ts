import crypto from "node:crypto";
import {CloudRequestError} from "./cloudStore.ts";
import type { Express, Request, RequestHandler } from "express";
import {
  roles,
  modules,
  actions,
  roleGrants,
  can,
  type AdminIdentity,
  type Grants,
  type AdminModule,
  type AdminAction,
} from "../src/utils/permissions.ts";
import {
  hashPassword,
  supportedPasswordRecord,
  verifyPassword,
} from "./passwordHash.ts";
import {
  SESSION_MS,
  digestToken,
  cookieToken,
  validRequestOrigin,
  issueSessionCookie,
  clearSessionCookie,
  normalizedUsername,
  clientAddress,
} from "./adminSecurity.ts";
export interface SecurityStore {
  get(key: string): Promise<any>;
  put(key: string, value: any): Promise<void>;
  remove(key: string): Promise<void>;
  compareAndSet(key: string, old: any, next: any): Promise<boolean>;
}
const key = "admin-access-v1";
const empty = () => ({
  schema: 1,
  revision: 0,
  users: [] as any[],
  audit: [] as any[],
});
export function legacyIdentity(credential: any): AdminIdentity {
  return {
    id: "legacy-owner",
    username: normalizedUsername(
      credential?.username || process.env.ADMIN_USERNAME || "admin",
    ),
    role: "super_admin",
    grants: roleGrants.super_admin,
    version: 0,
    status: "active",
    legacy: true,
  };
}
export function resolveIdentity(
  session: any,
  credential: any,
  state: any,
): AdminIdentity | null {
  if (
    !session ||
    !Number.isFinite(session.expires) ||
    session.expires <= Date.now()
  )
    return null;
  const owner = !session.accountId || session.accountId === "legacy-owner";
  const user = owner
    ? {
        ...legacyIdentity(credential),
        ...(state?.users?.find((u: any) => u.id === "legacy-owner") || {}),
      }
    : state?.users?.find((u: any) => u.id === session.accountId);
  const password = owner ? credential : user?.password;
  if (
    !user ||
    user.status !== "active" ||
    !roles.includes(user.role) ||
    !supportedPasswordRecord(password) ||
    session.credentialVersion !== password.hash ||
    (session.version ?? 0) !== user.version
  )
    return null;
  return publicUser(user);
}
function publicUser(u: any): AdminIdentity {
  const { password, ...safe } = u;
  return {
    ...safe,
    grants:
      u.role === "super_admin"
        ? roleGrants.super_admin
        : (u.grants ?? roleGrants[u.role as keyof typeof roleGrants]),
  };
}
function fail(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}
/** Explicit allowlist, resolved from server route/method/body, never a client-provided role. */
export function requiredPermissions(
  q: Request,
): Array<[AdminModule, AdminAction]> | null {
  const p = q.originalUrl.split("?")[0],
    method = q.method;
  if (/^\/api\/admin\/updates\/?$/.test(p)) {
    if(method==='GET')return [['content','view']];
    if(method==='PUT')return [['content',q.body?.id?'edit':'create']];
    return null;
  }
  if (/^\/api\/admin\/updates\/[^/]+\/?$/.test(p))
    return method==='DELETE'?[['content','delete']]:null;
  if (p.startsWith("/api/admin/multiplayer-access")) return [["operations", "edit"]];
  if (p === "/api/admin/analytics")
    return q.method === "GET" ? [["backup", "view"]] : null;
  if (p === "/api/admin/subtitles")
    return [
      [
        "resources",
        q.method === "GET"
          ? "view"
          : q.body?.status === "confirmed" || q.body?.published === true
            ? "publish"
            : "edit",
      ],
    ];
  if (p === "/api/admin/session" || p === "/api/admin/logout") return [];
  if (p.startsWith("/api/admin/users")) return [["users", "manage"]];
  if (p === "/api/admin/audit")
    return method === "GET" ? [["audit", "view"]] : null;
  if (p === "/api/admin/export")
    return method === "GET" ? [["backup", "view"]] : null;
  if (p === "/api/admin/reset-password") return [["security", "manage"]];
  if (p === "/api/admin/site-operations")
    return [["operations", method === "GET" ? "view" : "edit"]];
  if (p === "/api/site-content") {
    if (method === "DELETE") return [["backup", "manage"]];
    if (method === "GET") return [["content", "view"]];
    const patch = q.body?.content ?? q.body;
    if (!patch || typeof patch !== "object" || Array.isArray(patch))
      return null;
    const media = ["teamGallery", "merchandise", "publications", "characters"];
    const allowed = [
      "hero",
      "heritage",
      "project",
      "gameSection",
      "contactInfo",
      "updatedAt",
      ...media,
    ];
    if (Object.keys(patch).some((k) => !allowed.includes(k))) return null;
    return [
      ...new Set(
        Object.keys(patch).map((k) =>
          media.includes(k) ? "media" : "content",
        ),
      ),
    ].map((m) => [m, "edit"] as [AdminModule, AdminAction]);
  }
  if (p === "/api/game-resources" || p.startsWith("/api/game-resources/")) {
    if (method === "GET") return [["resources", "view"]];
    const create =
      method === "POST" &&
      (p === "/api/game-resources" || p === "/api/game-resources/");
    const upload = /\/(?:upload|upload-complete|file)$/.test(p);
    const operation: AdminAction =
      method === "DELETE" ? "delete" : create ? "create" : "edit";
    if (q.body?.status === "published" || (q as any).resourcePublished) {
      return method === "PUT" && !upload
        ? [["resources", "publish"]]
        : [
            ["resources", operation],
            ["resources", "publish"],
          ];
    }
    return [["resources", operation]];
  }
  if (p.startsWith("/api/cms-images") || p === "/api/upload-image")
    return [["media", method === "GET" ? "view" : "create"]];
  if (p === "/api/storage/sign-upload") return [["resources", "edit"]];
  if (p === "/api/posts/sync-all" || p === "/api/posts/clear-all")
    return [["backup", "manage"]];
  if (p.startsWith("/api/posts"))
    return [
      [
        "social",
        method === "GET"
          ? "view"
          : method === "DELETE" || p.endsWith("/clear-all")
            ? "delete"
            : p.endsWith("/feature") || q.body?.is_featured !== undefined
              ? "publish"
              : method === "POST"
                ? "create"
                : "edit",
      ],
    ];
  if (p.startsWith("/api/sync/")) return [["backup", "manage"]];
  return null;
}
export function installAccountAuth(
  app: Express,
  db: SecurityStore,
  options: { secure?: boolean; localAliases?: boolean } = {},
) {
  const secure = options.secure ?? true;
  const wrap =
    (fn: any): RequestHandler =>
    (q, r, n) => {
      Promise.resolve(fn(q, r, n)).catch((e) => {
        if (e.status && e.status < 500 && !(e instanceof CloudRequestError))
          r.status(e.status).json({ message: e.message });
        else n(e);
      });
    };
  const state = async () => {
    const s = await db.get(key);
    if (
      s &&
      (s.schema !== 1 || !Array.isArray(s.users) || !Array.isArray(s.audit))
    )
      throw Error("Invalid access registry");
    return s || empty();
  };
  async function mutate(fn: (s: any) => void) {
    for (let i = 0; i < 12; i++) {
      const old = await db.get(key),
        next = structuredClone(old || empty());
      fn(next);
      next.revision++;
      if (await db.compareAndSet(key, old, next)) return next;
    }
    throw fail(409, "Có thay đổi đồng thời. Hãy tải lại.");
  }
  const auditEntry = (
    actor: AdminIdentity | null,
    action: string,
    target: string,
    result: string,
  ) => ({
    id: crypto.randomUUID(),
    time: new Date().toISOString(),
    actorId: actor?.id || null,
    actor: actor?.username || "Chưa xác thực",
    action,
    target: target.slice(0, 180),
    result,
  });
  const append = (s: any, event: any) => {
    s.audit.push(event);
    if (s.audit.length > 5000) s.audit.splice(0, s.audit.length - 5000);
  };
  const log = async (
    actor: AdminIdentity | null,
    action: string,
    target: string,
    result: string,
  ) => {
    await mutate((s) => append(s, auditEntry(actor, action, target, result)));
  };
  const identity = async (q: Request) => {
    const token = cookieToken(q);
    if (!token) return null;
    const [session, credential, s] = await Promise.all([
      db.get("session:" + digestToken(token)),
      db.get("credentials"),
      state(),
    ]);
    return resolveIdentity(session, credential, s);
  };
  const requireAdmin = wrap(async (q: any, r: any, n: any) => {
    r.setHeader("Cache-Control", "no-store");
    if (!validRequestOrigin(q))
      return r.status(403).json({ message: "Nguồn yêu cầu không hợp lệ." });
    const actor = await identity(q);
    if (!actor)
      return r.status(401).json({ message: "Phiên đăng nhập hết hạn." });
    q.admin = actor;
    if (
      q.originalUrl.startsWith("/api/game-resources/") &&
      !["GET", "HEAD"].includes(q.method)
    ) {
      const id = q.originalUrl.split("?")[0].split("/")[3];
      const records = await db.get("game-resources");
      q.resourcePublished =
        q.resourcePublished ||
        (Array.isArray(records) &&
          records.some(
            (x: any) =>
              x.id === id &&
              (x.status === "published" ||
                (x.status === "review" && actor.role === "reviewer")),
          ));
    }
    const needed = requiredPermissions(q);
    if (
      q.originalUrl.split("?")[0] === "/api/site-content" &&
      q.method === "PUT" &&
      needed
    ) {
      const old = (await db.get("site-content")) || {},
        patch = q.body?.content ?? q.body;
      for (const field of [
        "teamGallery",
        "merchandise",
        "publications",
        "characters",
      ]) {
        if (Array.isArray(patch?.[field])) {
          const previous = Array.isArray(old[field]) ? old[field] : [];
          if (
            patch[field].some(
              (v: any) => !previous.some((x: any) => x.id === v.id),
            )
          )
            needed.push(["media", "create"]);
          if (
            previous.some(
              (v: any) => !patch[field].some((x: any) => x.id === v.id),
            )
          )
            needed.push(["media", "delete"]);
        }
      }
    }
    if (!needed || needed.some(([m, a]) => !can(actor, m, a))) {
      await log(actor, "access.denied", q.originalUrl.split("?")[0], "denied");
      return r
        .status(403)
        .json({ message: "Bạn không có quyền thực hiện thao tác này." });
    }
    // Log once even when legacy routers invoke this middleware twice. No request body or query is stored.
    if (!q.auditInstalled && !["GET", "HEAD", "OPTIONS"].includes(q.method)) {
      q.auditInstalled = true;
      const json = r.json.bind(r);
      r.json = (body: any) => {
        r.json = json;
        if (
          q.originalUrl.startsWith("/api/admin/") &&
          !q.originalUrl.startsWith("/api/admin/site-operations") &&
          !q.originalUrl.startsWith("/api/admin/subtitles") &&
          r.statusCode < 400
        )
          return json(body);
        void log(
          actor,
          q.method,
          q.originalUrl.split("?")[0],
          r.statusCode < 400 ? "success" : "failed",
        )
          .then(() => json(body))
          .catch(() => {
            r.status(503);
            json({
              message:
                "Thao tác có thể đã lưu nhưng nhật ký chưa được xác nhận. Hãy tải lại trước khi thử lại.",
            });
          });
        return r;
      };
    }
    n();
  });
  app.use("/api", (q, r, n) => {
    if (
      !["GET", "HEAD", "OPTIONS"].includes(q.method) &&
      !validRequestOrigin(q)
    )
      return void r
        .status(403)
        .json({ message: "Nguồn yêu cầu không hợp lệ." });
    n();
  });
  app.post(
    "/api/admin/login",
    wrap(async (q: any, r: any) => {
      let { username, password } = q.body || {};
      if (q.body) delete q.body.password;
      username = normalizedUsername(username);
      if (
        typeof password !== "string" ||
        password.length > 256 ||
        !username ||
        username.length > 80
      )
        return r
          .status(400)
          .json({ message: "Thông tin đăng nhập không hợp lệ." });
      for (const attemptKey of [
        "auth-attempt:ip:" + digestToken(clientAddress(q)),
        "auth-attempt:account",
      ]) {
        const limit = attemptKey.endsWith("account") ? 100 : 10;
        let accepted = false;
        for (let i = 0; i < 12; i++) {
          const old = await db.get(attemptKey),
            now = Date.now(),
            v =
              old && old.until > now ? old : { count: 0, until: now + 900000 };
          if (v.count >= limit)
            return r
              .status(429)
              .set("Retry-After", "900")
              .json({ message: "Thử lại sau 15 phút." });
          if (
            await db.compareAndSet(attemptKey, old, {
              count: v.count + 1,
              until: v.until,
            })
          ) {
            accepted = true;
            break;
          }
        }
        if (!accepted) throw Error("Rate limit contention");
      }
      const credential = await db.get("credentials"),
        s = await state(),
        owner = legacyIdentity(credential);
      const aliases =
        options.localAliases &&
        !credential?.username &&
        !process.env.ADMIN_USERNAME
          ? ["admin", "admin2512"]
          : [owner.username];
      const isOwner = aliases.includes(username),
        u = isOwner
          ? { ...owner, ...s.users.find((u: any) => u.id === owner.id) }
          : s.users.find(
              (u: any) => u.username === username && u.id !== owner.id,
            );
      const record = isOwner ? credential : u?.password;
      if (!supportedPasswordRecord(credential))
        return r.status(503).json({
          message: "Chưa có password hash Admin. Không có mật khẩu mặc định.",
        });
      const valid = await verifyPassword(password, record || credential);
      password = "";
      if (!u || u.status !== "active" || !valid) {
        await log(null, "login", "admin", "failed");
        return r
          .status(401)
          .json({ message: "Tài khoản hoặc mật khẩu không chính xác." });
      }
      const token = crypto.randomBytes(32).toString("hex");
      const session = {
        expires: Date.now() + SESSION_MS,
        credentialVersion: record.hash,
        accountId: u.id,
        version: u.version,
      };
      if (!resolveIdentity(session, await db.get("credentials"), await state()))
        return r
          .status(401)
          .json({ message: "Tài khoản vừa thay đổi. Vui lòng đăng nhập lại." });
      await mutate((next) => {
        const existing = next.users.find((x: any) => x.id === u.id);
        if (existing) existing.lastLoginAt = new Date().toISOString();
        else
          next.users.push({ ...owner, lastLoginAt: new Date().toISOString() });
        append(next, auditEntry(publicUser(u), "login", "admin", "success"));
      });
      await db.put("session:" + digestToken(token), session);
      issueSessionCookie(r, token, secure);
      r.json({
        success: true,
        username: u.username,
        token: "cookie-session",
        user: publicUser(u),
      });
    }),
  );
  app.get("/api/admin/session", requireAdmin, (q: any, r) =>
    r.json({ success: true, user: q.admin }),
  );
  app.post(
    "/api/admin/logout",
    requireAdmin,
    wrap(async (q: any, r: any) => {
      await db.remove("session:" + digestToken(cookieToken(q)!));
      await log(q.admin, "logout", "admin", "success");
      clearSessionCookie(r, secure);
      r.json({ success: true });
    }),
  );
  app.post(
    "/api/admin/reset-password",
    requireAdmin,
    wrap(async (q: any, r: any) => {
      let password = q.body?.newPassword;
      if (q.body) delete q.body.newPassword;
      if (
        typeof password !== "string" ||
        password.length < 8 ||
        password.length > 256
      )
        return r
          .status(400)
          .json({ message: "Mật khẩu cần từ 8 đến 256 ký tự." });
      const old = await db.get("credentials"),
        next = {
          ...(await hashPassword(password)),
          ...(old?.username ? { username: old.username } : {}),
        };
      if (!(await verifyPassword(password, next)))
        throw Error("Hash self check");
      password = "";
      if (q.admin.id !== "legacy-owner")
        throw fail(403, "Chỉ chủ tài khoản gốc được đổi mật khẩu gốc tại đây.");
      if (!(await db.compareAndSet("credentials", old, next)))
        throw fail(409, "Mật khẩu đã đổi ở phiên khác.");
      await log(q.admin, "password.changed", "legacy-owner", "success");
      clearSessionCookie(r, secure);
      r.json({
        success: true,
        message: "Đã đổi mật khẩu và thu hồi phiên cũ. Vui lòng đăng nhập lại.",
      });
    }),
  );
  app.get(
    "/api/admin/users",
    requireAdmin,
    wrap(async (_q: any, r: any) => {
      const s = await state(),
        owner = legacyIdentity(await db.get("credentials"));
      r.json({
        users: [
          { ...owner, ...s.users.find((u: any) => u.id === owner.id) },
          ...s.users.filter((u: any) => u.id !== owner.id),
        ].map(publicUser),
        roles: roleGrants,
      });
    }),
  );
  const assertManager = (s: any, actor: AdminIdentity) => {
    const current =
      s.users.find((u: any) => u.id === actor.id) ||
      (actor.id === "legacy-owner" ? actor : null);
    if (
      !current ||
      current.status !== "active" ||
      current.version !== actor.version ||
      current.role !== "super_admin"
    )
      throw fail(403, "Quyền quản trị đã thay đổi.");
  };
  app.post(
    "/api/admin/users",
    requireAdmin,
    wrap(async (q: any, r: any) => {
      const username = normalizedUsername(q.body?.username),
        role = q.body?.role,
        password = q.body?.password;
      if (
        !/^[a-z0-9][a-z0-9._@+-]{2,79}$/.test(username) ||
        !roles.includes(role) ||
        typeof password !== "string" ||
        password.length < 12 ||
        password.length > 256
      )
        throw fail(
          400,
          "Tài khoản 3–80 ký tự; mật khẩu 12–256 ký tự; chọn vai trò hợp lệ.",
        );
      const credential = await db.get("credentials"),
        owner = legacyIdentity(credential);
      const u = {
        id: crypto.randomUUID(),
        username,
        role,
        grants: roleGrants[role as keyof typeof roleGrants],
        status: "active",
        version: 0,
        createdAt: new Date().toISOString(),
        password: await hashPassword(password),
      };
      if (q.body) delete q.body.password;
      await mutate((s) => {
        assertManager(s, q.admin);
        if (s.users.length >= 100)
          throw fail(409, "Tối đa 100 tài khoản quản trị.");
        if (
          [
            owner.username,
            ...(options.localAliases ? ["admin", "admin2512"] : []),
          ].includes(username) ||
          s.users.some((x: any) => x.username === username)
        )
          throw fail(409, "Tài khoản đã tồn tại.");
        s.users.push(u);
        append(s, auditEntry(q.admin, "user.created", u.id, "success"));
      });
      r.status(201).json({ user: publicUser(u) });
    }),
  );
  app.patch(
    "/api/admin/users/:id",
    requireAdmin,
    wrap(async (q: any, r: any) => {
      const id = q.params.id,
        body = q.body || {};
      if (
        Object.keys(body).some(
          (k) => !["role", "status", "grants", "revoke", "version"].includes(k),
        )
      )
        throw fail(400, "Trường cập nhật không hợp lệ.");
      let result: any;
      await mutate((s) => {
        assertManager(s, q.admin);
        const u = s.users.find((u: any) => u.id === id);
        if (!u) throw fail(404, "Không tìm thấy tài khoản.");
        if (body.version !== u.version)
          throw fail(409, "Tài khoản đã đổi. Hãy tải lại.");
        if (
          id === q.admin.id &&
          (body.role !== undefined ||
            body.status !== undefined ||
            body.grants !== undefined)
        )
          throw fail(
            403,
            "Không tự thay đổi vai trò, quyền hoặc khóa chính mình.",
          );
        if (
          (body.role !== undefined && !roles.includes(body.role)) ||
          (body.status !== undefined &&
            !["active", "locked"].includes(body.status)) ||
          (body.revoke !== undefined && body.revoke !== true)
        )
          throw fail(400, "Vai trò hoặc trạng thái không hợp lệ.");
        // Original owner remains the recovery anchor. No hash migration and no possibility of losing maintenance access.
        if (
          id === "legacy-owner" &&
          (body.role !== undefined ||
            body.status !== undefined ||
            body.grants !== undefined)
        )
          throw fail(
            409,
            "Tài khoản chủ gốc được bảo vệ; có thể thu hồi phiên nhưng không đổi vai trò hoặc khóa.",
          );
        if (body.grants !== undefined) {
          if (
            !body.grants ||
            typeof body.grants !== "object" ||
            Array.isArray(body.grants) ||
            Object.entries(body.grants).some(
              ([m, a]) =>
                !modules.includes(m as AdminModule) ||
                !Array.isArray(a) ||
                a.some((v) => !actions.includes(v)),
            ) ||
            body.grants.users ||
            body.grants.security ||
            body.grants.audit
          )
            throw fail(
              400,
              "Chỉ Super Admin có quyền tài khoản, bảo mật và nhật ký.",
            );
        }
        const next = {
          ...u,
          ...(body.role
            ? {
                role: body.role,
                grants: roleGrants[body.role as keyof typeof roleGrants],
              }
            : {}),
          ...(body.status ? { status: body.status } : {}),
          ...(body.grants ? { grants: body.grants } : {}),
          version: u.version + 1,
        };
        if (
          u.role === "super_admin" &&
          u.status === "active" &&
          (next.role !== "super_admin" || next.status !== "active") &&
          s.users.filter(
            (x: any) => x.role === "super_admin" && x.status === "active",
          ).length <= 1
        )
          throw fail(409, "Không thể vô hiệu Super Admin cuối cùng.");
        s.users = s.users.map((x: any) => (x.id === id ? next : x));
        result = publicUser(next);
        append(s, {
          ...auditEntry(
            q.admin,
            body.revoke ? "user.sessions.revoked" : "user.updated",
            id,
            "success",
          ),
          details: {
            roleBefore: u.role,
            roleAfter: next.role,
            statusBefore: u.status,
            statusAfter: next.status,
          },
        });
      });
      r.json({ user: result });
    }),
  );
  app.delete(
    "/api/admin/users/:id",
    requireAdmin,
    wrap(async (q: any, r: any) => {
      await mutate((s) => {
        assertManager(s, q.admin);
        const u = s.users.find((u: any) => u.id === q.params.id);
        if (!u) throw fail(404, "Không tìm thấy tài khoản.");
        if (u.id === "legacy-owner" || u.id === q.admin.id)
          throw fail(409, "Không thể xóa tài khoản chủ gốc hoặc chính mình.");
        if (u.version !== Number(q.query.version))
          throw fail(409, "Hãy tải lại tài khoản.");
        if (
          u.role === "super_admin" &&
          u.status === "active" &&
          s.users.filter(
            (x: any) => x.role === "super_admin" && x.status === "active",
          ).length <= 1
        )
          throw fail(409, "Không thể xóa Super Admin cuối cùng.");
        s.users = s.users.filter((x: any) => x.id !== u.id);
        append(s, auditEntry(q.admin, "user.deleted", u.id, "success"));
      });
      r.json({ success: true });
    }),
  );
  app.get(
    "/api/admin/audit",
    requireAdmin,
    wrap(async (q: any, r: any) => {
      const s = await state();
      const rows = s.audit.filter(
        (a: any) =>
          (!q.query.actor || a.actorId === q.query.actor) &&
          (!q.query.action || a.action.includes(String(q.query.action))) &&
          (!q.query.from || a.time >= q.query.from) &&
          (!q.query.to || a.time <= q.query.to),
      );
      r.json({
        events: rows.slice(-500).reverse(),
        retention: 5000,
        limit: 500,
      });
    }),
  );
  app.get(
    "/api/admin/export",
    requireAdmin,
    wrap(async (q: any, r: any) => {
      await log(q.admin, "backup.export", "cms-content", "success");
      r.json({
        content: await db.get("site-content"),
        posts: await db.get("posts"),
        "game-resources": await db.get("game-resources"),
        exportedAt: new Date().toISOString(),
      });
    }),
  );
  app.use("/api/admin", requireAdmin); // Unknown management routes fail closed, including future additions.
  return {
    requireAdmin,
    identity,
    authenticated: async (q: Request) => !!(await identity(q)),
  };
}
