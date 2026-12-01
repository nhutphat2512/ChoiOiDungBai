import generatedCaptions from "../resources/subtitle-drafts/asr-drafts.json" with { type: "json" };
import crypto from "node:crypto";
import type { Express, RequestHandler } from "express";
import type { SecurityStore } from "./adminAccounts.ts";
import { can } from "../src/utils/permissions.ts";
import { validRequestOrigin, clientAddress } from "./adminSecurity.ts";
import {
  ANALYTICS_POLICY,
  eventNames,
  type CaptionRecord,
} from "../src/experience/types.ts";
const fail = (status: number, message: string) =>
  Object.assign(Error(message), { status });
const day = (time = Date.now()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(
    new Date(time),
  );
const uuid = (s: any) =>
  typeof s === "string" &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);
export function installExperienceApi(
  app: Express,
  db: SecurityStore,
  auth: RequestHandler,
  {
    analyticsEnabled = process.env.ANALYTICS_ENABLED === "true",
    salt = process.env.ANALYTICS_SALT || "",
    privacyReviewed = process.env.ANALYTICS_PRIVACY_REVIEWED === "true",
    clock = Date.now,
    cleanup,
    aggregateEnabled = process.env.AGGREGATE_ANALYTICS_ENABLED !== "false",
  }: {
    analyticsEnabled?: boolean;
    privacyReviewed?: boolean;
    salt?: string;
    clock?: () => number;
    cleanup?: () => Promise<unknown>;
    aggregateEnabled?: boolean;
  } = {},
) {
  const wrap =
    (fn: any): RequestHandler =>
    (q, r, n) => {
      Promise.resolve(fn(q, r)).catch((e) => {
        if (e.status) r.status(e.status).json({ message: e.message });
        else n(e);
      });
    };
  const hash = (s: string) =>
    crypto.createHmac("sha256", salt).update(s).digest("hex");
  async function cas(key: string, fn: (v: any) => void, initial: any) {
    for (let i = 0; i < 12; i++) {
      const old = await db.get(key),
        next = structuredClone(old || initial);
      fn(next);
      next.revision = (old?.revision || 0) + 1;
      if (await db.compareAndSet(key, old, next)) return next;
    }
    throw fail(409, "Có thay đổi đồng thời. Hãy tải lại.");
  }
  async function limit(q: any, id: string, maximum = 240, bucket = "events") {
    const key = "analytics-limit:" + bucket + ":" + hash(clientAddress(q)),
      now = clock();
    await cas(
      key,
      (v) => {
        if (v.until <= now) {
          v.count = 0;
          v.until = now + 60000;
        }
        if (v.count >= maximum) throw fail(429, "Quá nhiều sự kiện.");
        v.count++;
      },
      { count: 0, until: now + 60000, revision: 0 },
    );
  }
  const configured = () => {
    if (!analyticsEnabled || !privacyReviewed || salt.length < 32)
      throw fail(503, "Thống kê chưa được bật/cấu hình trên máy chủ.");
  };
  const dateRange = (from: any, to: any) => {
    const end = typeof to === "string" ? to : day(clock()),
      start = typeof from === "string" ? from : day(clock() - 6 * 86400000);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(end) ||
      start > end ||
      end > day(clock())
    )
      throw fail(400, "Khoảng ngày không hợp lệ.");
    if (
      !Number.isFinite(Date.parse(start)) ||
      !Number.isFinite(Date.parse(end))
    )
      throw fail(400, "Ngày không hợp lệ.");
    if (
      new Date(start).toISOString().slice(0, 10) !== start ||
      new Date(end).toISOString().slice(0, 10) !== end ||
      start < day(clock() - 89 * 86400000)
    )
      throw fail(400, "Chỉ xem dữ liệu trong 90 ngày lưu gần nhất.");
    const distance = (Date.parse(end) - Date.parse(start)) / 86400000;
    if (
      !Number.isInteger(distance) ||
      distance > 89 ||
      !Number.isFinite(distance)
    )
      throw fail(400, "Chọn tối đa 90 ngày.");
    return Array.from({ length: distance + 1 }, (_, i) =>
      new Date(Date.parse(start) + i * 86400000).toISOString().slice(0, 10),
    );
  };
  const bulk = async (keys: string[]) => {
    const result: any[] = [];
    for (let i = 0; i < keys.length; i += 30) {
      const slice = keys.slice(i, i + 30);
      result.push(
        ...((db as any).getMany
          ? await (db as any).getMany(slice)
          : await Promise.all(slice.map((k) => db.get(k)))),
      );
    }
    return result;
  };
  app.use("/api/experience", (q, r, n) => {
    r.setHeader("Cache-Control", "no-store");
    if (!validRequestOrigin(q))
      return void r
        .status(403)
        .json({ message: "Nguồn yêu cầu không hợp lệ." });
    n();
  });
  // Daily counters only: never read cookies/address or store user/session/event IDs here.
  app.post('/api/experience/aggregate',wrap(async(q:any,r:any)=>{
    if(!aggregateEnabled)throw fail(503,'Bộ đếm tổng hợp đang tạm dừng.');
    if(/bot|crawler|spider|headless|lighthouse|pagespeed/i.test(q.get('user-agent')||''))return void r.status(202).json({success:true,ignored:true});
    const body=q.body,counts=body?.counts;
    if(!body||Object.keys(body).length!==1||!counts||typeof counts!=='object'||Array.isArray(counts))throw fail(400,'Dữ liệu đếm không hợp lệ.');
    const entries=Object.entries(counts);let amount=0;
    if(!entries.length||entries.length>32)throw fail(400,'Số nhóm không hợp lệ.');
    for(const [key,value]of entries){const[e,m,p,...extra]=key.split('|');if(extra.length||!eventNames.includes(e as any)||!['none','hoi_an','binh_dinh'].includes(m)||!['none','single','multiplayer'].includes(p)||!Number.isSafeInteger(value)||(value as number)<1||(value as number)>20)throw fail(400,'Nhóm đếm không hợp lệ.');amount+=value as number;}
    if(amount>100)throw fail(400,'Gói đếm quá lớn.');
    const date=day(clock());await cas('analytics-day:aggregate:'+date,v=>{
      const total=Object.values(v.counts).reduce((n:number,x:any)=>n+Number(x),0);
      if(Number(total)+amount>200000)throw fail(429,'Đã đạt giới hạn ghi nhận trong ngày.');
      for(const[k,n]of entries)v.counts[k]=(v.counts[k]||0)+(n as number);
    },{revision:0,date,counts:{},expiresAt:Date.parse(date+'T00:00:00+07:00')+90*86400000});
    r.status(202).json({success:true});
  }));
  app.get("/api/experience/config", (_q, r) =>
    r.json({
      analyticsEnabled: analyticsEnabled && privacyReviewed && salt.length >= 32,
      aggregateEnabled,
      policy: ANALYTICS_POLICY,
    }),
  );
  app.post(
    "/api/experience/analytics",
    wrap(async (q: any, r: any) => {
      configured();
      const b = q.body || {};
      if (
        Object.keys(b).some(
          (k) =>
            ![
              "event",
              "eventId",
              "visitorId",
              "sessionId",
              "map",
              "mode",
              "consent",
              "policy",
            ].includes(k),
        ) ||
        b.consent !== true ||
        b.policy !== ANALYTICS_POLICY ||
        !uuid(b.eventId) ||
        !uuid(b.visitorId) ||
        !uuid(b.sessionId) ||
        !eventNames.includes(b.event) ||
        !["hoi_an", "binh_dinh", "none"].includes(b.map) ||
        !["single", "multiplayer", "none"].includes(b.mode)
      )
        throw fail(400, "Sự kiện hoặc lựa chọn đồng ý không hợp lệ.");
      if (/bot|crawler|spider|headless|lighthouse|pagespeed/i.test(q.get('user-agent') || '')) return void r.status(202).json({success:true, ignored:true});
      await limit(q, b.visitorId);
      const date = day(clock()),
        visitor = hash("visitor:" + b.visitorId),
        session = hash("session:" + b.sessionId),
        event = hash("event:" + b.eventId);
      const revokedKey = "analytics-limit:withdrawn:" + visitor;
      if (await db.get(revokedKey)) throw fail(403, "Mã thống kê đã rút đồng ý.");
      await cas(
        "analytics-day:" + date,
        (v) => {
          if (v.seen[event]) return;
          if (Object.keys(v.seen).length >= 20000)
            throw fail(429, "Đã đạt giới hạn sự kiện trong ngày.");
          v.seen[event] = 1;
          const dimension = [b.event, b.map, b.mode].join("|");
          v.counts[dimension] = (v.counts[dimension] || 0) + 1;
          const person = v.visitors[visitor] || {
            sessions: [],
            policy: ANALYTICS_POLICY,
            consentedAt: new Date(clock()).toISOString(),
          };
          if (person.policy !== ANALYTICS_POLICY) {
            person.policy = ANALYTICS_POLICY;
            person.consentedAt = new Date(clock()).toISOString();
          }
          if (!person.sessions.includes(session)) person.sessions.push(session);
          v.visitors[visitor] = person;
        },
        {
          revision: 0,
          date,
          counts: {},
          seen: {},
          visitors: {},
          expiresAt: Date.parse(date + "T00:00:00+07:00") + 90 * 86400000,
        },
      );
      // Withdrawal wins even if it raced a daily write.
      if (await db.get(revokedKey)) await cas("analytics-day:" + date, v => { delete v.visitors[visitor]; }, {});
      r.status(202).json({ success: true });
    }),
  );
  app.post(
    "/api/experience/analytics/withdraw",
    wrap(async (q: any, r: any) => {
      if (salt.length < 32)
        throw fail(503, "Chưa có khóa định danh thống kê để xử lý yêu cầu.");
      if (!uuid(q.body?.visitorId)) throw fail(400, "Định danh không hợp lệ.");
      await limit(q, q.body.visitorId, 12, "withdraw");
      const id = hash("visitor:" + q.body.visitorId),
        dates = dateRange(day(clock() - 89 * 86400000), day(clock()));
      await db.put("analytics-limit:withdrawn:" + id, {until: clock() + 90 * 86400000});
      const records = await bulk(dates.map((d) => "analytics-day:" + d));
      for (let i = 0; i < records.length; i++)
        if (records[i]?.visitors?.[id])
          await cas(
            "analytics-day:" + dates[i],
            (v) => {
              delete v.visitors[id];
            },
            records[i],
          );
      r.json({
        success: true,
        message:
          "Đã xóa định danh thống kê trong thời hạn lưu. Bộ đếm tổng hợp không gắn người dùng được giữ lại.",
      });
    }),
  );
  app.get(
    "/api/admin/analytics",
    auth,
    wrap(async (q: any, r: any) => {
      const dates = dateRange(q.query.from, q.query.to);
      if(q.query.scope==='aggregate'){
        const values=await bulk(dates.map(d=>'analytics-day:aggregate:'+d));
        return void r.json({enabled:aggregateEnabled,method:'aggregate-counters-v1',timezone:'Asia/Ho_Chi_Minh',days:values.flatMap((v,i)=>v?[{date:dates[i],counts:v.counts}]:[]),sessions:null,uniqueBrowsers:null,retentionDays:90});
      }
      const records = await bulk(dates.map((d) => "analytics-day:" + d)),
        visitors = new Set<string>(),
        sessions = new Set<string>();
      const days = records.flatMap((v, i) => {
        if (!v) return [];
        for (const [id, p] of Object.entries(v.visitors || {})) {
          visitors.add(id);
          for (const session of (p as any).sessions || [])
            sessions.add(session);
        }
        return [{ date: dates[i], counts: v.counts }];
      });
      r.json({
        enabled: analyticsEnabled && privacyReviewed && salt.length >= 32,
        method: "consented-pseudonymous-v2",
        timezone: "Asia/Ho_Chi_Minh",
        days,
        uniqueBrowsers: visitors.size,
        sessions: sessions.size,
        policy: ANALYTICS_POLICY,
        retentionDays: 90,
      });
    }),
  );
  app.post(
    "/api/experience/cleanup",
    wrap(async (q: any, r: any) => {
      if (
        !process.env.CRON_SECRET ||
        q.headers.authorization !== "Bearer " + process.env.CRON_SECRET
      )
        throw fail(403, "Không có quyền dọn dữ liệu.");
      if (!cleanup) throw fail(503, "Chưa cấu hình housekeeping.");
      r.json({ success: true, result: await cleanup() });
    }),
  );
  const readCaptions = async () =>
    (await db.get("experience-subtitles")) || { revision: 0, items: [] };
  const links = async () => (await db.get("game-resources")) || [];
  app.get(
    "/api/admin/subtitles",
    auth,
    wrap(async (_q: any, r: any) => {
      const all = await links();
      const registry = await readCaptions();
      r.json({
        revision: registry.revision,
        items: registry.items,
        generatedDrafts: (generatedCaptions.drafts as any[])
          .filter(
            (d) =>
              all.some(
                (a: any) =>
                  a.kind === "audio" &&
                  a.id === d.audioId &&
                  a.revision === d.audioRevision,
              ) &&
              all.some(
                (c: any) =>
                  c.kind === "chant" &&
                  c.audioId === d.audioId &&
                  c.cardId === d.cardId,
              ) &&
              d.cues.length > 0,
          )
          .map(({ asr, ...d }: any) => ({
            ...d,
            revision: 0,
            status: "review",
            published: false,
            verifier: "",
          })),
        inventory: all
          .filter((v: any) => v.kind === "chant")
          .map((chant: any) => {
            const audio = all.find(
                (x: any) => x.id === chant.audioId && x.kind === "audio",
              ),
              card = all.find(
                (x: any) => x.id === chant.cardId && x.kind === "card",
              );
            const caption = registry.items.find(
              (x: any) =>
                x.audioId === chant.audioId && x.cardId === chant.cardId,
            );
            return {
              chantId: chant.id,
              mode: chant.mode,
              cardId: chant.cardId,
              audioId: chant.audioId,
              audioRevision: audio?.revision || 0,
              cardTitle: card?.title || "Thiếu quân bài",
              audioTitle: audio?.title || "Thiếu audio",
              audioUrl: audio?.file
                ? "/api/game-resources/files/" + audio.id
                : null,
              resourceText: chant.text || "",
              resourceSource: chant.source || "",
              resourceVerification: chant.verification || "",
              resourceStatus: chant.status,
              captionStatus: caption?.status || "review",
              needsVerification:
                !caption || caption.audioRevision !== (audio?.revision || 0),
            };
          }),
      });
    }),
  );
  app.post(
    "/api/admin/subtitles",
    auth,
    wrap(async (q: any, r: any) => {
      const b = q.body || {},
        all = await links(),
        audio = all.find((a: any) => a.id === b.audioId && a.kind === "audio"),
        card = all.find((a: any) => a.id === b.cardId && a.kind === "card");
      if (
        !audio?.file ||
        !card ||
        card.mode !== audio.mode ||
        !all.some(
          (c: any) =>
            c.kind === "chant" &&
            c.audioId === audio.id &&
            c.cardId === card.id,
        )
      )
        throw fail(400, "Audio/quân bài không có liên kết câu thai phù hợp.");
      if (
        !["draft", "review", "confirmed"].includes(b.status) ||
        typeof b.published !== "boolean" ||
        !Number.isFinite(b.duration) ||
        b.duration <= 0 ||
        b.duration > 3600 ||
        !Array.isArray(b.cues) ||
        b.cues.length > 300
      )
        throw fail(400, "Metadata hoặc thời lượng phụ đề không hợp lệ.");
      let last = 0;
      const cues = b.cues.map((c: any, i: number) => {
        if (
          !Number.isFinite(c.start) ||
          !Number.isFinite(c.end) ||
          c.start < last ||
          c.end <= c.start ||
          c.end > b.duration ||
          typeof c.text !== "string" ||
          !c.text.trim() ||
          c.text.length > 1000
        )
          throw fail(
            400,
            "Cue phải đúng thứ tự, không chồng nhau và nằm trong audio.",
          );
        last = c.end;
        return {
          id: String(i),
          start: c.start,
          end: c.end,
          text: c.text.trim(),
        };
      });
      for (const field of ["source", "verifier", "verification"])
        if (typeof b[field] !== "string" || b[field].length > 3000)
          throw fail(400, "Nguồn/kiểm chứng không hợp lệ.");
      const approving = b.status === "confirmed" || b.published;
      if (approving && !can(q.admin, "resources", "publish"))
        throw fail(403, "Cần quyền duyệt/công bố phụ đề.");
      if (
        approving &&
        (!cues.length ||
          !b.source.trim() ||
          !b.verifier.trim() ||
          !b.verification.trim() ||
          b.verifiedAgainstAudio !== true ||
          b.audioRevision !== audio.revision)
      )
        throw fail(
          400,
          "Cần xác nhận đã đối chiếu đúng phiên bản audio, nguồn và người kiểm chứng.",
        );
      if (
        b.published &&
        (b.status !== "confirmed" ||
          audio.status !== "published" ||
          card.status !== "published")
      )
        throw fail(
          400,
          "Chỉ công bố phụ đề đã xác nhận với audio/quân bài đã xuất bản.",
        );
      let result: any;
      await cas(
        "experience-subtitles",
        (v) => {
          const old = v.items.find(
            (x: any) => x.audioId === audio.id && x.cardId === card.id,
          );
          if ((old?.revision || 0) !== b.revision)
            throw fail(409, "Phụ đề đã thay đổi. Hãy tải lại.");
          if (old?.published && !can(q.admin, "resources", "publish"))
            throw fail(
              403,
              "Cần quyền công bố để thay đổi phụ đề đang phát hành.",
            );
          result = {
            id: old?.id || crypto.randomUUID(),
            revision: (old?.revision || 0) + 1,
            mode: audio.mode,
            cardId: card.id,
            audioId: audio.id,
            audioRevision: audio.revision,
            duration: b.duration,
            cues,
            source: b.source.trim(),
            verifier: b.verifier.trim(),
            verification: b.verification.trim(),
            status: b.status,
            published: b.published,
            updatedAt: new Date(clock()).toISOString(),
            ...(approving ? { confirmedBy: q.admin.id } : {}),
          };
          v.items = [...v.items.filter((x: any) => x.id !== result.id), result];
        },
        { revision: 0, items: [] },
      );
      r.json(result);
    }),
  );
  app.get(
    "/api/experience/subtitles/:audioId",
    wrap(async (q: any, r: any) => {
      if (!/^[a-zA-Z0-9_-]{1,120}$/.test(q.params.audioId))
        throw fail(400, "Audio không hợp lệ.");
      const all = await links(),
        audio = all.find(
          (a: any) =>
            a.id === q.params.audioId &&
            a.kind === "audio" &&
            a.status === "published",
        ),
        items = (await readCaptions()).items;
      const item = items.find(
        (s: CaptionRecord) =>
          s.audioId === audio?.id &&
          s.audioRevision === audio.revision &&
          s.published &&
          s.status === "confirmed" &&
          all.some(
            (c: any) =>
              c.kind === "chant" &&
              c.status === "published" &&
              c.cardId === s.cardId &&
              c.audioId === s.audioId,
          ) &&
          all.some((c: any) => c.id === s.cardId && c.status === "published"),
      );
      r.json(
        item
          ? {
              audioId: item.audioId,
              cues: item.cues,
              duration: item.duration,
              source: item.source,
            }
          : null,
      );
    }),
  );
}
