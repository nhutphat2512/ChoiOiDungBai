import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import crypto from "node:crypto";
import { installAccountAuth } from "./adminAccounts.ts";
import { installExperienceApi } from "./experienceApi.ts";
import { roleGrants } from "../src/utils/permissions.ts";
import { ANALYTICS_POLICY } from "../src/experience/types.ts";
function fixture() {
  const password = crypto.randomBytes(24).toString("hex"),
    salt = crypto.randomBytes(16).toString("hex"),
    credential = {
      username: "owner",
      salt,
      hash: crypto.scryptSync(password, salt, 64).toString("hex"),
    };
  const users = ["editor", "reviewer", "viewer"].map((role) => ({
    id: role,
    username: role,
    password: credential,
    role,
    grants: roleGrants[role as keyof typeof roleGrants],
    version: 0,
    status: "active",
  }));
  const data = new Map<string, any>([
    ["credentials", credential],
    ["admin-access-v1", { schema: 1, revision: 0, users, audit: [] }],
    [
      "game-resources",
      [
        {
          id: "audio-1",
          kind: "audio",
          mode: "hoi_an",
          status: "published",
          revision: 3,
          title: "Audio tư liệu",
          file: { storedName: "original.mp3" },
        },
        {
          id: "card-1",
          kind: "card",
          mode: "hoi_an",
          status: "published",
          revision: 1,
          title: "Quân tư liệu",
        },
        {
          id: "chant-1",
          kind: "chant",
          mode: "hoi_an",
          status: "published",
          revision: 1,
          cardId: "card-1",
          audioId: "audio-1",
          text: "Văn bản tham khảo, chưa đối chiếu transcript.",
          source: "Metadata nguồn",
          verification: "Chờ nghe đối chiếu",
        },
      ],
    ],
  ]);
  const db: any = {
    get: async (k: string) => structuredClone(data.get(k) ?? null),
    put: async (k: string, v: any) => {
      data.set(k, structuredClone(v));
    },
    remove: async (k: string) => {
      data.delete(k);
    },
    compareAndSet: async (k: string, old: any, next: any) => {
      if (JSON.stringify(data.get(k) ?? null) !== JSON.stringify(old))
        return false;
      data.set(k, structuredClone(next));
      return true;
    },
  };
  return { data, db, password };
}
async function serve(enabled = true, privacyReviewed = true) {
  const f = fixture(),
    app = express();
  app.use(express.json());
  const auth = installAccountAuth(app, f.db, { secure: false });
  installExperienceApi(app, f.db, auth.requireAdmin, {
    analyticsEnabled: enabled,
    privacyReviewed,
    salt: "s".repeat(64),
    clock: () => Date.parse("2026-11-29T10:00:00Z"),
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((r) =>
    server.listening ? r() : server.once("listening", r),
  );
  const base = "http://127.0.0.1:" + (server.address() as any).port;
  const call = (
    path: string,
    method = "GET",
    body?: any,
    cookie = "",
    origin?: string,
  ) =>
    fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        cookie,
        ...(origin ? { origin } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  const login = async (username: string) => {
    const r = await call("/api/admin/login", "POST", {
      username,
      password: f.password,
    });
    assert.equal(r.status, 200);
    return r.headers.get("set-cookie")!.split(";")[0];
  };
  return { ...f, server, call, login };
}
test("subtitle inventory is pending by default; editor cannot approve; verified cues publish only for the exact audio revision", async () => {
  const a = await serve();
  try {
    assert.equal((await a.call("/api/admin/subtitles")).status, 401);
    const editor = await a.login("editor"),
      reviewer = await a.login("reviewer");
    const inventory = await (
      await a.call("/api/admin/subtitles", "GET", undefined, editor)
    ).json();
    assert.equal(inventory.inventory[0].needsVerification, true);
    assert.equal(inventory.inventory[0].captionStatus, "review");
    assert.equal(
      await (await a.call("/api/experience/subtitles/audio-1")).json(),
      null,
    );
    const original = structuredClone(a.data.get("game-resources"));
    const draft = {
      revision: 0,
      audioId: "audio-1",
      cardId: "card-1",
      audioRevision: 3,
      duration: 10,
      cues: [
        {
          start: 1,
          end: 4,
          text: "Nội dung fixture kiểm thử, không phải câu thai thật.",
        },
      ],
      source: "Nguồn fixture đã đối chiếu",
      verifier: "Người kiểm chứng fixture",
      verification: "Đối chiếu audio fixture",
      status: "review",
      published: false,
    };
    assert.equal(
      (await a.call("/api/admin/subtitles", "POST", draft, editor)).status,
      200,
    );
    assert.equal(
      (
        await a.call(
          "/api/admin/subtitles",
          "POST",
          {
            ...draft,
            revision: 1,
            status: "confirmed",
            published: true,
            verifiedAgainstAudio: true,
          },
          editor,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await a.call(
          "/api/admin/subtitles",
          "POST",
          { ...draft, revision: 1, status: "confirmed", published: true },
          reviewer,
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await a.call(
          "/api/admin/subtitles",
          "POST",
          {
            ...draft,
            revision: 1,
            status: "confirmed",
            published: true,
            verifiedAgainstAudio: true,
          },
          reviewer,
        )
      ).status,
      200,
    );
    const published = await (
      await a.call("/api/experience/subtitles/audio-1")
    ).json();
    assert.equal(published.cues[0].start, 1);
    assert.equal(published.confirmedBy, undefined);
    assert.deepEqual(a.data.get("game-resources"), original);
    assert.equal(
      (
        await a.call(
          "/api/admin/subtitles",
          "POST",
          { ...draft, revision: 1 },
          editor,
        )
      ).status,
      409,
    );
    const resources = a.data.get("game-resources");
    resources[0].revision = 4;
    assert.equal(
      await (await a.call("/api/experience/subtitles/audio-1")).json(),
      null,
    );
    const audit = a.data.get("admin-access-v1").audit;
    assert.ok(
      audit.some(
        (e: any) =>
          e.target === "/api/admin/subtitles" && e.result === "success",
      ),
    );
  } finally {
    a.server.close();
  }
});
test("overlapping cues, missing provenance, oversized times and cross-site writes are rejected", async () => {
  const a = await serve();
  try {
    const reviewer = await a.login("reviewer");
    const base = {
      revision: 0,
      audioId: "audio-1",
      cardId: "card-1",
      audioRevision: 3,
      duration: 10,
      cues: [{ start: 0, end: 3, text: "Fixture" }],
      source: "Fixture",
      verifier: "Reviewer fixture",
      verification: "Fixture only",
      status: "confirmed",
      published: true,
      verifiedAgainstAudio: true,
    };
    for (const patch of [
      { source: "" },
      { audioRevision: 2 },
      { cues: [{ start: 0, end: 12, text: "Fixture" }] },
      {
        cues: [
          { start: 0, end: 3, text: "A" },
          { start: 2, end: 4, text: "B" },
        ],
      },
    ])
      assert.equal(
        (
          await a.call(
            "/api/admin/subtitles",
            "POST",
            { ...base, ...patch },
            reviewer,
          )
        ).status,
        400,
      );
    assert.equal(
      (
        await a.call(
          "/api/admin/subtitles",
          "POST",
          base,
          reviewer,
          "https://evil.invalid",
        )
      ).status,
      403,
    );
    assert.equal(a.data.has("experience-subtitles"), false);
  } finally {
    a.server.close();
  }
});
test("analytics requires consent, deduplicates events, reports real aggregates and excludes raw identifiers", async () => {
  const a = await serve();
  try {
    const visitorId = crypto.randomUUID(),
      sessionId = crypto.randomUUID(),
      eventId = crypto.randomUUID(),
      event = {
        event: "page_view",
        visitorId,
        sessionId,
        eventId,
        map: "none",
        mode: "none",
        consent: true,
        policy: ANALYTICS_POLICY,
      };
    assert.equal(
      (
        await a.call("/api/experience/analytics", "POST", {
          ...event,
          consent: false,
        })
      ).status,
      400,
    );
    assert.equal(a.data.has("analytics-day:2026-11-29"), false);
    assert.equal(
      (
        await a.call("/api/experience/analytics", "POST", {
          ...event,
          password: "must-not-store",
        })
      ).status,
      400,
    );
    for (let i = 0; i < 2; i++)
      assert.equal(
        (await a.call("/api/experience/analytics", "POST", event)).status,
        202,
      );
    await a.call("/api/experience/analytics", "POST", {
      ...event,
      event: "game_start",
      map: "hoi_an",
      mode: "single",
      eventId: crypto.randomUUID(),
    });
    await a.call("/api/experience/analytics", "POST", {
      ...event,
      eventId: crypto.randomUUID(),
      sessionId: crypto.randomUUID(),
    });
    const owner = await a.login("owner"),
      viewer = await a.login("viewer");
    assert.equal((await a.call("/api/admin/analytics")).status, 401);
    assert.equal(
      (await a.call("/api/admin/analytics", "GET", undefined, viewer)).status,
      403,
    );
    const stats = await (
      await a.call(
        "/api/admin/analytics?from=2026-11-29&to=2026-11-29",
        "GET",
        undefined,
        owner,
      )
    ).json();
    assert.equal(stats.days.length, 1);
    assert.equal(stats.days[0].counts["page_view|none|none"], 2);
    assert.equal(stats.days[0].counts["game_start|hoi_an|single"], 1);
    assert.equal(stats.uniqueBrowsers, 1);
    assert.equal(stats.sessions, 2);
    const serialized = JSON.stringify(a.data.get("analytics-day:2026-11-29"));
    assert.ok(!serialized.includes(visitorId));
    assert.ok(!serialized.includes(sessionId));
    assert.ok(!serialized.includes(eventId));
    assert.ok(!serialized.includes(a.password));
    assert.equal(
      (
        await a.call(
          "/api/admin/analytics?from=2020-01-01&to=2020-01-02",
          "GET",
          undefined,
          owner,
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await a.call("/api/experience/analytics/withdraw", "POST", {
          visitorId,
        })
      ).status,
      200,
    );
    const withdrawn = await (
      await a.call(
        "/api/admin/analytics?from=2026-11-29&to=2026-11-29",
        "GET",
        undefined,
        owner,
      )
    ).json();
    assert.equal(withdrawn.uniqueBrowsers, 0);
    assert.equal(withdrawn.sessions, 0);
    assert.equal(withdrawn.days[0].counts["page_view|none|none"], 2);
  } finally {
    a.server.close();
  }
});
test("disabled analytics creates no history and does not block games", async () => {
  const a = await serve(false);
  try {
    assert.equal(
      (await (await a.call("/api/experience/config")).json()).analyticsEnabled,
      false,
    );
    assert.equal(
      (await a.call("/api/experience/analytics", "POST", {})).status,
      503,
    );
    assert.ok(![...a.data.keys()].some((k) => k.startsWith("analytics-day:")));
    const owner = await a.login("owner");
    const stats = await (
      await a.call("/api/admin/analytics", "GET", undefined, owner)
    ).json();
    assert.equal(stats.enabled, false);
    assert.deepEqual(stats.days, []);
  } finally {
    a.server.close();
  }
});

test("subtitle and audit registries use atomic revision filters without putting content in request URLs", async () => {
  const { CloudStore } = await import("./cloudStore.ts");
  const db = new CloudStore("https://fixture.invalid", "fixture-only");
  let revision = 7;
  db.request = async (route: string, init?: RequestInit) => {
    assert.ok(route.length < 250);
    const query = new URL(route, db.url).searchParams;
    assert.equal(query.get("value"), null);
    if (query.get("value->>revision") !== "eq." + revision) return [];
    revision = JSON.parse(init!.body as string).value.revision;
    return [{ key: "registry" }];
  };
  for (const key of ["experience-subtitles", "admin-access-v1"]) {
    revision = 7;
    const old = { revision: 7, items: "x".repeat(40000) },
      next = { ...old, revision: 8 };
    assert.equal(await db.compareAndSet(key, old, next), true);
    assert.equal(await db.compareAndSet(key, old, next), false);
  }
});

test("generated ASR is visible only to CMS, import creates review drafts and never overwrites a saved caption", async () => {
  const a = await serve();
  try {
    const generated = JSON.parse(
      (await import("node:fs")).readFileSync(
        new URL(
          "../resources/subtitle-drafts/asr-drafts.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const draft = generated.drafts.find((d: any) => d.cues.length > 0);
    assert.ok(draft);
    a.data.set("game-resources", [
      {
        id: draft.audioId,
        kind: "audio",
        mode: draft.mode,
        status: "published",
        revision: draft.audioRevision,
        file: { storedName: "original.mp3" },
      },
      {
        id: draft.cardId,
        kind: "card",
        mode: draft.mode,
        status: "published",
        title: "Fixture card",
      },
      {
        id: "chant-asr",
        kind: "chant",
        mode: draft.mode,
        status: "published",
        cardId: draft.cardId,
        audioId: draft.audioId,
      },
    ]);
    assert.equal((await a.call("/api/admin/subtitles")).status, 401);
    const cookie = await a.login("editor");
    const inventory = await (
      await a.call("/api/admin/subtitles", "GET", undefined, cookie)
    ).json();
    assert.equal(inventory.generatedDrafts.length, 1);
    assert.equal(inventory.generatedDrafts[0].published, false);
    assert.equal(inventory.generatedDrafts[0].status, "review");
    assert.equal(
      await (await a.call("/api/experience/subtitles/" + draft.audioId)).json(),
      null,
    );
    const response = await a.call(
      "/api/admin/subtitles",
      "POST",
      { ...inventory.generatedDrafts[0], verifiedAgainstAudio: false },
      cookie,
    );
    assert.equal(response.status, 200);
    const stored = await response.json();
    assert.equal(stored.published, false);
    assert.equal(stored.status, "review");
    assert.equal(
      await (await a.call("/api/experience/subtitles/" + draft.audioId)).json(),
      null,
    );
    const before = structuredClone(a.data.get("experience-subtitles"));
    const duplicate = await a.call(
      "/api/admin/subtitles",
      "POST",
      { ...inventory.generatedDrafts[0], verifiedAgainstAudio: false },
      cookie,
    );
    assert.equal(duplicate.status, 409);
    assert.deepEqual(a.data.get("experience-subtitles"), before);
    const all = a.data.get("game-resources");
    all[0].revision++;
    const changed = await (
      await a.call("/api/admin/subtitles", "GET", undefined, cookie)
    ).json();
    assert.equal(changed.generatedDrafts.length, 0);
  } finally {
    a.server.close();
  }
});


test("analytics privacy review gate stays closed, crawler ignored and withdrawn visitor cannot resume", async()=>{
 const closed=await serve(true,false);
 try{assert.equal((await (await closed.call('/api/experience/config')).json()).analyticsEnabled,false);assert.equal((await closed.call('/api/experience/analytics','POST',{})).status,503);}finally{closed.server.closeAllConnections(); await new Promise<void>(r=>closed.server.close(()=>r()));}
 const a=await serve();
 try{
  const body={event:'page_view',eventId:crypto.randomUUID(),visitorId:crypto.randomUUID(),sessionId:crypto.randomUUID(),map:'none',mode:'none',consent:true,policy:ANALYTICS_POLICY};
  assert.equal((await a.call('/api/experience/analytics','POST',body)).status,202);
  assert.equal((await a.call('/api/experience/analytics/withdraw','POST',{visitorId:body.visitorId})).status,200);
  assert.equal((await a.call('/api/experience/analytics','POST',{...body,eventId:crypto.randomUUID()})).status,403);
 }finally{a.server.closeAllConnections(); await new Promise<void>(r=>a.server.close(()=>r()));}
});

test('automatic aggregate counters persist only daily counts; optional consent gate remains closed',async()=>{
 const a=await serve(false,false);
 try{
  const config=await(await a.call('/api/experience/config')).json();assert.equal(config.analyticsEnabled,false);assert.equal(config.aggregateEnabled,true);
  const post=await a.call('/api/experience/aggregate','POST',{counts:{'page_view|none|none':2,'game_start|hoi_an|single':1}});assert.equal(post.status,202);
  const stored=a.data.get('analytics-day:aggregate:2026-11-29');assert.deepEqual(Object.keys(stored).sort(),['counts','date','expiresAt','revision']);assert.equal(stored.counts['page_view|none|none'],2);
  // Use the fixture's authenticated account (same helper as other report tests).
  const owner=await a.login("owner");
  const response=await a.call('/api/admin/analytics?scope=aggregate&from=2026-11-29&to=2026-11-29','GET',undefined,owner);assert.equal(response.status,200);const report=await response.json();assert.equal(report.days[0].counts['game_start|hoi_an|single'],1);assert.equal(report.sessions,null);assert.equal(report.uniqueBrowsers,null);assert.equal(report.method,'aggregate-counters-v1');
  const parallel=await Promise.all(Array.from({length:10},()=>a.call('/api/experience/aggregate','POST',{counts:{'page_view|none|none':1}})));assert.ok(parallel.every(r=>r.status===202));assert.equal(a.data.get('analytics-day:aggregate:2026-11-29').counts['page_view|none|none'],12);
  assert.equal((await a.call('/api/admin/analytics?scope=aggregate')).status,401);
  assert.equal((await a.call('/api/experience/aggregate','POST',{counts:{'page_view|none|none':1},visitorId:crypto.randomUUID()})).status,400);
  assert.equal((await a.call('/api/experience/aggregate','POST',{counts:{'page_view|none|none':999}})).status,400);
  assert.equal((await a.call('/api/experience/aggregate','POST',{counts:{'name|private-room|person':1}})).status,400);
  assert.equal((await a.call('/api/experience/aggregate','POST',{counts:{'page_view|none|none':1}},'','https://evil.invalid')).status,403);
  assert.equal((await a.call('/api/experience/analytics','POST',{})).status,503);
  assert.equal([...a.data.keys()].filter(k=>k.startsWith('analytics-limit:')).length,0);
 }finally{a.server.closeAllConnections();await new Promise<void>(r=>a.server.close(()=>r()));}
});
