import { CloudStore } from "./cloudStore.ts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { jsonDocuments } from "./jsonDocuments.ts";
import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import crypto from "node:crypto";
import { TokenVerifier } from "livekit-server-sdk";
import { installMultiplayer } from "./multiplayer.ts";
import {
  defaultAvatar,
  cleanName,
  cleanAvatar,
} from "../src/multiplayer/protocol.ts";
function fixture() {
  const data = new Map<string, any>(),
    db: any = {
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
  const resources = [];
  for (let i = 0; i < 6; i++) {
    resources.push(
      {
        id: "card" + i,
        mode: "hoi_an",
        kind: "card",
        status: "published",
        title: "Tư liệu " + i,
        isDemo: true,
        file: { storedName: "x.png" },
      },
      {
        id: "audio" + i,
        mode: "hoi_an",
        kind: "audio",
        status: "published",
        isDemo: true,
        file: { storedName: "x.mp3" },
      },
      {
        id: "chant" + i,
        mode: "hoi_an",
        kind: "chant",
        status: "published",
        isDemo: true,
        cardId: "card" + i,
        audioId: "audio" + i,
        text: "DEMO kiểm thử, không phải lời hô.",
      },
    );
  }
  data.set("game-resources", resources);
  let now = Date.now();
  return {
    db,
    data,
    accessSecret:crypto.randomBytes(32).toString("hex"),
    pin:String(crypto.randomInt(1000000)).padStart(6,"0"),
    cookies: new Map<string,string>(),
    clock: () => now,
    advance: (ms: number) => {
      now += ms;
    },
  };
}
async function serve(f: ReturnType<typeof fixture>, options: any = {}) {
  const app = express();
  app.use(express.json());
  if(options.enabled!==false && !await f.db.get("mp-access-codes-v1"))await f.db.put("mp-access-codes-v1",{revision:0,audit:[],items:[{id:"fixture-code",digest:crypto.createHmac("sha256",f.accessSecret).update("pin:"+f.pin).digest("base64url"),version:0,status:"active",expiresAt:null,uses:0}]});
  installMultiplayer(app, f.db, {
    accessSecret:f.accessSecret,
    secure: false,
    clock: f.clock,
    durationForAudio:()=>1, // Fixture recordings have a one-second test duration, never a production fallback.
    voiceAdmin: () => null,
    ...options,
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((r) =>
    server.listening ? r() : server.once("listening", r),
  );
  const base = "http://127.0.0.1:" + (server.address() as any).port;
  const client = (initialCookie = "") => {
    let cookie = initialCookie;
    return {
      getCookie: () => cookie,
      call: async (path: string, method = "GET", body?: any) => {
        if(options.enabled!==false&&!cookie.includes("choioi_mp_access=")){const access=await fetch(base+"/api/multiplayer/access",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:f.pin})});cookie=[cookie,access.headers.get("set-cookie")?.split(";")[0]].filter(Boolean).join("; ");}
        if(body?.type==='ready'&&body.ready)body={...body,audioUnlocked:true};
        if(!options.manualAudio && ['next','reward'].includes(body?.type)) {const state=await f.db.get('mp-room:'+path.split('/')[1]);if(state?.game.nextAt>f.clock())f.advance(state.game.nextAt-f.clock()+1);}
        if(!options.manualAudio && body?.type==='ack') {const state=await f.db.get('mp-room:'+path.split('/')[1]);body={...body,callId:state?.game.call?.id};}
        const r = await fetch(base + "/api/multiplayer/" + path, {
          method,
          headers: { cookie, "Content-Type": "application/json" },
          ...(body ? { body: JSON.stringify(body) } : {}),
        });
        if (r.headers.get("set-cookie"))
          cookie = [cookie.split("; ").filter(c=>!c.startsWith("choioi_player=")).join("; "),r.headers.get("set-cookie")!.split(";")[0]].filter(Boolean).join("; ");
        const snapshot=await r.clone().json().catch(()=>null);
        if(snapshot?.selfId)f.cookies.set(snapshot.selfId,cookie);
        // Legacy gameplay tests use real HTTP preparation, with a controlled clock. Dedicated barrier tests opt out.
        if(!options.manualAudio && r.ok && body?.type==='next' && snapshot?.game.call?.phase==='preparing') {
          for(const m of snapshot.members.filter((m:any)=>!m.bot&&!m.departed)) {
            const ready=await fetch(base+'/api/multiplayer/rooms/'+snapshot.id+'/action',{method:'POST',headers:{cookie:f.cookies.get(m.id)||'', 'Content-Type':'application/json'},body:JSON.stringify({type:'audio-ready',callId:snapshot.game.call.id})});
            assert.equal(ready.status,200);
          }
          f.advance(4000);
          return fetch(base+'/api/multiplayer/rooms/'+snapshot.id,{headers:{cookie}});
        }
        return r;
      },
    };
  };
  return { server, client };
}
const profile = (n: number) => ({
  displayName: "Người chơi " + n,
  avatar: defaultAvatar,
});
for (let humans = 1; humans <= 9; humans++)
  test(`${humans} humans start with zero bots and unique occupied slots`, async () => {
    const f = fixture(),
      a = await serve(f),
      clients = Array.from({ length: humans + 1 }, () => a.client());
    try {
      const create = await clients[0].call("rooms", "POST", {
        ...profile(0),
        name: "Phòng thử nghiệm",
        mode: "hoi_an",
      });
      assert.equal(create.status, 201);
      const initial = await create.json(),
        id = initial.id;
      let view = initial;
      for (let i = 1; i < humans; i++) {
        const r = await clients[i].call(
          "rooms/" + id + "/join",
          "POST",
          profile(i),
        );
        assert.equal(r.status, 200);
        view = await r.json();
      }
      assert.equal(view.members.length, humans);
      assert.equal(view.members.filter((m: any) => m.bot).length, 0);
      assert.equal(new Set(view.members.map((m: any) => m.seat)).size, humans);
      assert.equal(new Set(view.members.map((m: any) => m.id)).size, humans);
      for (let i = 0; i < humans; i++) {
        const snapshot = await (await clients[i].call("rooms/" + id)).json();
        assert.deepEqual(
          snapshot.members.map((m: any) => [m.id, m.seat, m.bot]),
          view.members.map((m: any) => [m.id, m.seat, m.bot]),
        );
        assert.equal(
          (
            await clients[i].call("rooms/" + id + "/action", "POST", {
              type: "ready",
              ready: true,
            })
          ).status,
          200,
        );
      }
      if (humans === 9)
        assert.equal(
          (await clients[9].call("rooms/" + id + "/join", "POST", profile(9)))
            .status,
          409,
        );
      const started = await clients[0].call("rooms/" + id + "/action", "POST", {
        type: "start",
      });
      assert.equal(started.status, 200);
      const game = await started.json();
      assert.equal(game.game.status, "playing");
      assert.equal(Object.keys(game.game.hands).length, 1);
      assert.equal(game.game.order, undefined);
      assert.equal(game.deck, undefined);
      assert.equal(game.members.filter((m: any) => m.bot).length, 0);
    } finally {
      a.server.close();
    }
  });
test("two independent HTTP clients share motion, cards, flags, bots, host transfer and reconnect without new seats", async () => {
  const f = fixture(),
    a = await serve(f),
    b = await serve(f),
    one = a.client(),
    two = b.client(),
    outsider = b.client();
  try {
    const created = await (
        await one.call("rooms", "POST", {
          ...profile(1),
          name: "Bạn bè thử nghiệm",
          mode: "hoi_an",
        })
      ).json(),
      id = created.id;
    await one.call("rooms/"+id+"/action","POST",{type:"bots",count:7});
    const joined = await (
      await two.call("rooms/" + id + "/join", "POST", profile(2))
    ).json();
    assert.equal(joined.members.filter((m: any) => m.bot).length, 7);
    const ids = joined.members.map((m: any) => m.id);
    assert.equal(
      (await two.call("rooms/" + id + "/join", "POST", profile(2))).status,
      200,
    );
    assert.deepEqual(
      (await (await one.call("rooms/" + id)).json()).members.map(
        (m: any) => m.id,
      ),
      ids,
    );
    f.advance(1000);
    assert.equal(
      (
        await one.call("rooms/" + id + "/pose", "PUT", {
          x: -1,
          y: 0,
          z: 3.5,
          yaw: 1,
          action: "walk",
          seq: 1,
        })
      ).status,
      200,
    );
    const moved = await (await two.call("rooms/" + id)).json();
    const stableRevision = f.data.get("mp-room:" + id).revision;
    await one.call("rooms/" + id);
    assert.equal(
      f.data.get("mp-room:" + id).revision,
      stableRevision,
      "Polling must not rewrite unchanged gameplay",
    );
    assert.equal(
      moved.members.find((m: any) => m.id === created.selfId).pose.x,
      -1,
    );
    assert.equal(
      (
        await one.call("rooms/" + id + "/pose", "PUT", {
          x: 60,
          y: 0,
          z: 3.5,
          yaw: 1,
          action: "walk",
          seq: 2,
        })
      ).status,
      409,
    );
    assert.equal((await outsider.call("rooms/" + id)).status, 401);
    assert.equal(
      (await one.call("rooms/" + id + "/action", "POST", { type: "win" }))
        .status,
      400,
    );
    await one.call("rooms/" + id + "/action", "POST", {
      type: "ready",
      ready: true,
    });
    await two.call("rooms/" + id + "/action", "POST", {
      type: "ready",
      ready: true,
    });
    assert.equal(
      (await two.call("rooms/" + id + "/action", "POST", { type: "start" }))
        .status,
      403,
    );
    assert.equal(
      (await one.call("rooms/" + id + "/action", "POST", { type: "start" }))
        .status,
      200,
    );
    const called = await (
        await one.call("rooms/" + id + "/action", "POST", { type: "next" })
      ).json(),
      same = await (await two.call("rooms/" + id)).json();
    assert.equal(called.game.call.card.id, same.game.call.card.id);
    f.advance(2000);
    await one.call("rooms/" + id + "/action", "POST", { type: "ack" });
    await two.call("rooms/" + id + "/action", "POST", { type: "ack" });
    const claiming = await (await one.call("rooms/" + id)).json();
    for (const [client, idp] of [
      [one, created.selfId],
      [two, joined.selfId],
    ] as const) {
      if ((await f.db.get("mp-room:"+id)).game.hands[idp].ids.includes(claiming.game.call.card.id))
        assert.equal(
          (
            await client.call("rooms/" + id + "/action", "POST", {
              type: "claim",
            })
          ).status,
          200,
        );
    }
    f.advance(15500);
    const resolved = await (await one.call("rooms/" + id)).json();
    assert.ok(
      resolved.members.some(
        (m: any) => resolved.game.scores[m.id] === 1,
      ),
    );
    assert.deepEqual(
      (await (await two.call("rooms/" + id)).json()).game.scores,
      resolved.game.scores,
    );
    const oldHands = structuredClone((await f.db.get("mp-room:"+id)).game.hands[joined.selfId]);
    await one.call("rooms/" + id + "/action", "POST", { type: "leave" });
    const successor = await (await two.call("rooms/" + id)).json();
    assert.equal(successor.hostId, joined.selfId);
    assert.deepEqual(successor.game.hands[joined.selfId], oldHands);
    assert.equal(successor.members.length, 9);
    assert.equal(successor.members.filter((m: any) => m.bot).length, 7);
  } finally {
    a.server.close();
    b.server.close();
  }
});
test("lobby leave keeps slot empty; room isolation and audio-only voice grants enforce membership", async () => {
  const f = fixture(),
    a = await serve(f),
    one = a.client(),
    two = a.client(),
    stranger = a.client();
  const old = { ...process.env };
  try {
    const room = await (
        await one.call("rooms", "POST", {
          ...profile(1),
          name: "Phòng thứ nhất",
          mode: "hoi_an",
        })
      ).json(),
      other = await (
        await stranger.call("rooms", "POST", {
          ...profile(3),
          name: "Phòng khác",
          mode: "hoi_an",
        })
      ).json();
    const id = room.id;
    assert.equal((await stranger.call("rooms/" + id)).status, 403);
    assert.equal(
      (await stranger.call("rooms/" + id + "/voice-token", "POST", {})).status,
      403,
    );
    assert.equal(
      (
        await stranger.call("rooms/" + id + "/action", "POST", {
          type: "start",
        })
      ).status,
      403,
    );
    await two.call("rooms/" + id + "/join", "POST", profile(2));
    await two.call("rooms/" + id + "/action", "POST", { type: "leave" });
    assert.equal(
      (await (await one.call("rooms/" + id)).json()).members.filter(
        (m: any) => m.bot,
      ).length,
      0,
    );
    delete process.env.LIVEKIT_URL;
    delete process.env.LIVEKIT_API_KEY;
    delete process.env.LIVEKIT_API_SECRET;
    assert.equal(
      (await one.call("rooms/" + id + "/voice-token", "POST", {})).status,
      503,
    );
    process.env.LIVEKIT_URL = "wss://voice.invalid";
    process.env.LIVEKIT_API_KEY = "fixture";
    process.env.LIVEKIT_API_SECRET = crypto.randomBytes(32).toString("hex");
    const signed = await (
      await one.call("rooms/" + id + "/voice-token", "POST", {})
    ).json();
    const claims = await new TokenVerifier(
      process.env.LIVEKIT_API_KEY,
      process.env.LIVEKIT_API_SECRET,
    ).verify(signed.token);
    assert.equal(claims.video?.room, "choioi-" + id);
    assert.equal(claims.video?.canPublishData, false);
    assert.deepEqual(claims.video?.canPublishSources, ["microphone"]);
    assert.notEqual(claims.video?.room, "choioi-" + other.id);
    assert.equal(
      (
        await one.call("rooms/" + id + "/action", "POST", {
          type: "ready",
          ready: true,
        })
      ).status,
      200,
    );
  } finally {
    for (const k of ["LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET"]) {
      if (old[k] === undefined) delete process.env[k];
      else process.env[k] = old[k];
    }
    a.server.close();
  }
});
test("avatar/name validation excludes forged admins and arbitrary client geometry", () => {
  assert.throws(() => cleanName("Admin 01"));
  assert.throws(() => cleanName("<img>"));
  assert.throws(() => cleanAvatar({ ...defaultAvatar, shirt: 0xff0000 }));
  assert.equal(cleanName("Bạn Hội An"), "Bạn Hội An");
});

test("disconnect reserves existing identity and hand without spawning bots", async () => {
  const f = fixture(),
    a = await serve(f),
    one = a.client(),
    two = a.client();
  try {
    const room = await (
        await one.call("rooms", "POST", {
          ...profile(1),
          name: "Giữ chỗ an toàn",
          mode: "hoi_an",
        })
      ).json(),
      id = room.id;
    const joined = await (
      await two.call("rooms/" + id + "/join", "POST", profile(2))
    ).json();
    await one.call("rooms/" + id + "/action", "POST", {
      type: "ready",
      ready: true,
    });
    await two.call("rooms/" + id + "/action", "POST", {
      type: "ready",
      ready: true,
    });
    const start = await (
        await one.call("rooms/" + id + "/action", "POST", { type: "start" })
      ).json(),
      hand = structuredClone((await f.db.get("mp-room:"+id)).game.hands[joined.selfId]);
    f.advance(44000);
    await one.call("rooms/" + id);
    const rejoin = await (
      await two.call("rooms/" + id + "/join", "POST", profile(2))
    ).json();
    assert.equal(rejoin.members.filter((m: any) => m.bot).length, 0);
    assert.deepEqual(rejoin.game.hands[joined.selfId], hand);
    f.advance(44000);
    await one.call("rooms/" + id);
    f.advance(2000);
    const replaced = await (await one.call("rooms/" + id)).json();
    assert.equal(replaced.members.filter((m: any) => m.bot).length, 0);
    const back = await (
      await two.call("rooms/" + id + "/join", "POST", profile(2))
    ).json();
    assert.equal(back.members.length, 2);
    assert.equal(new Set(back.members.map((m: any) => m.id)).size, 2);
    assert.equal(back.members.filter((m: any) => m.bot).length, 0);
    assert.deepEqual(back.game.hands[joined.selfId], hand);
  } finally {
    a.server.close();
  }
});

test("bots receive flags from the same authoritative calls and can win a complete round", async () => {
  const f = fixture(),
    a = await serve(f),
    one = a.client();
  try {
    const room = await (
        await one.call("rooms", "POST", {
          ...profile(1),
          name: "Ván bot thử nghiệm",
          mode: "hoi_an",
        })
      ).json(),
      id = room.id;
    await one.call("rooms/"+id+"/action","POST",{type:"bots",count:8});
    await one.call("rooms/" + id + "/action", "POST", {
      type: "ready",
      ready: true,
    });
    await one.call("rooms/" + id + "/action", "POST", { type: "start" });
    let view: any;
    for (let i = 0; i < 6; i++) {
      assert.equal(
        (await one.call("rooms/" + id + "/action", "POST", { type: "next" }))
          .status,
        200,
      );
      f.advance(2000);
      await one.call("rooms/" + id + "/action", "POST", { type: "ack" });
      f.advance(16000);
      view = await (await one.call("rooms/" + id)).json();
      if (view.game.status === "finished") break;
    }
    assert.equal(view.game.status, "finished");
    assert.ok(view.game.winners.length, JSON.stringify(view.game));
    for (const id of view.game.winners) {
      assert.equal(view.game.scores[id], 3);
      assert.ok(view.members.find((m: any) => m.id === id)?.bot);
    }
    assert.equal(
      (await one.call("rooms/" + id + "/action", "POST", { type: "reward" }))
        .status,
      200,
    );
  } finally {
    a.server.close();
  }
});

test("room and guest session survive an independent local adapter restart, cleanup preserves live rooms", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "choioi-online-"));
  const f = fixture(),
    resources = f.data.get("game-resources");
  const first = jsonDocuments(dir, () => resources);
  const a = await serve({ ...f, db: first });
  const one = a.client();
  let b: Awaited<ReturnType<typeof serve>> | null = null;
  try {
    const created = await (
      await one.call("rooms", "POST", {
        ...profile(1),
        name: "Phòng lưu bền",
        mode: "hoi_an",
      })
    ).json();
    assert.ok(created.id);
    a.server.close();
    const second = jsonDocuments(dir, () => resources);
    b = await serve({ ...f, db: second });
    const restored = b.client(one.getCookie());
    const state = await (await restored.call("rooms/" + created.id)).json();
    assert.equal(state.id, created.id);
    assert.equal(state.selfId, created.selfId);
    assert.equal(state.members.length, 1);
    await second.put("mp-room:expired-fixture", { expiresAt: Date.now() - 1 });
    assert.equal(await second.cleanup(), 1);
    assert.equal(await second.get("mp-room:expired-fixture"), null);
    assert.ok(await second.get("mp-room:" + created.id));
  } finally {
    a.server.close();
    b?.server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("leaving and closing request voice removal only for the correct room", async () => {
  const f = fixture(),
    removed: string[][] = [],
    closed: string[] = [];
  const a = await serve(f, {
    voiceAdmin: () => ({
      removeParticipant: async (room: string, id: string) => {
        removed.push([room, id]);
      },
      deleteRoom: async (room: string) => {
        closed.push(room);
      },
    }),
  });
  try {
    const one = a.client(),
      two = a.client();
    const room = await (
        await one.call("rooms", "POST", {
          ...profile(1),
          name: "Voice tách phòng",
          mode: "hoi_an",
        })
      ).json(),
      id = room.id;
    const joined = await (
      await two.call("rooms/" + id + "/join", "POST", profile(2))
    ).json();
    assert.equal(
      (await two.call("rooms/" + id + "/action", "POST", { type: "leave" }))
        .status,
      200,
    );
    assert.deepEqual(removed, [["choioi-" + id, joined.selfId],["choioi-"+id,"pose-"+joined.selfId]]);
    assert.equal(
      (await one.call("rooms/" + id + "/action", "POST", { type: "close" }))
        .status,
      200,
    );
    assert.deepEqual(closed, ["choioi-" + id]);
  } finally {
    a.server.close();
  }
});

test("concurrent joins allocate different slots and duplicate next-call requests cannot draw twice", async () => {
  const f = fixture(),
    a = await serve(f),
    b = await serve(f);
  try {
    const host = a.client(),
      two = a.client(),
      three = b.client();
    const created = await (
        await host.call("rooms", "POST", {
          ...profile(1),
          name: "Đồng thời an toàn",
          mode: "hoi_an",
        })
      ).json(),
      id = created.id;
    const joins = await Promise.all([
      two.call("rooms/" + id + "/join", "POST", profile(2)),
      three.call("rooms/" + id + "/join", "POST", profile(3)),
    ]);
    assert.ok(joins.every((r) => r.status === 200));
    const view = await (await host.call("rooms/" + id)).json();
    assert.equal(view.members.filter((m: any) => m.bot).length, 0);
    assert.equal(new Set(view.members.map((m: any) => m.seat)).size, 3);
    await Promise.all(
      [host, two, three].map((c) =>
        c.call("rooms/" + id + "/action", "POST", {
          type: "ready",
          ready: true,
        }),
      ),
    );
    assert.equal(
      (await host.call("rooms/" + id + "/action", "POST", { type: "start" }))
        .status,
      200,
    );
    const resumedHost = b.client(host.getCookie());
    const draws = await Promise.all([
      host.call("rooms/" + id + "/action", "POST", { type: "next" }),
      resumedHost.call("rooms/" + id + "/action", "POST", { type: "next" }),
    ]);
    assert.deepEqual(draws.map((r) => r.status).sort(), [200, 200]);
    const snapshot = await (await three.call("rooms/" + id)).json();
    assert.equal(snapshot.game.cursor, 1);
    assert.ok(snapshot.game.call.card.id);
  } finally {
    a.server.close();
    b.server.close();
  }
});
test("bulk document reads preserve requested key order with absent presence entries", async () => {
  class Stub extends CloudStore {
    routes: string[] = [];
    override async request(route: string) {
      this.routes.push(route);
      return [
        { key: "mp-presence:room:b", value: { lastSeen: 2 } },
        { key: "mp-presence:room:a", value: { lastSeen: 1 } },
      ];
    }
  }
  const db = new Stub("https://database.invalid", "test-fixture-only");
  const values = await db.getMany([
    "mp-presence:room:a",
    "mp-presence:room:missing",
    "mp-presence:room:b",
  ]);
  assert.deepEqual(values, [{ lastSeen: 1 }, null, { lastSeen: 2 }]);
  assert.equal(db.routes.length, 1);
});

test("large room CAS uses a short revision predicate and still rejects a stale revision", async () => {
  const db = new CloudStore("https://database.invalid", "test-fixture-only");
  const routes: string[] = [];
  let current = 4;
  db.request = async (route, init) => {
    routes.push(route);
    const query = new URL(route, db.url).searchParams;
    assert.equal(query.get("value"), null);
    assert.ok(route.length < 250);
    if (query.get("value->>revision") !== "eq." + current) return [];
    const value = JSON.parse(init!.body as string).value;
    current = value.revision;
    return [{ value }];
  };
  const old = { revision: 4, deck: "x".repeat(60000) },
    next = { ...old, revision: 5 };
  assert.equal(await db.compareAndSet("mp-room:123456789012", old, next), true);
  assert.equal(
    await db.compareAndSet("mp-room:123456789012", old, next),
    false,
  );
  await assert.rejects(
    () => db.compareAndSet("mp-room:123456789012", old, { ...old }),
    /monotonic/,
  );
});

test("production disabled flag returns exact 503 before touching storage or voice", async () => {
  const f = fixture();
  let calls = 0;
  const original = f.db.get;
  f.db.get = async (...args: any[]) => {
    calls++;
    return original(...args);
  };
  const a = await serve(f, { enabled: false });
  try {
    const r = await a.client().call("rooms", "POST", {});
    assert.equal(r.status, 503);
    assert.deepEqual(await r.json(), {
      code: "MULTIPLAYER_DISABLED",
      message: "Phòng online chưa được bật trên máy chủ này.",
    });
    assert.equal(calls, 0);
  } finally {
    a.server.close();
  }
});
test("same authenticated create request is idempotent across retries and concurrent HTTP requests", async () => {
  const f = fixture(),
    a = await serve(f),
    one = a.client();
  try {
    // Establish the guest cookie; first-visit double clicks are guarded synchronously in the UI.
    await one.call("rooms", "POST", {
      ...profile(1),
      name: "Phiên khách",
      mode: "hoi_an",
    });
    const body = {
      ...profile(1),
      name: "Một phòng duy nhất",
      mode: "hoi_an",
      createRequestId: crypto.randomUUID(),
    };
    const responses = await Promise.all([
      one.call("rooms", "POST", body),
      one.call("rooms", "POST", body),
    ]);
    assert.ok(responses.every((r) => r.ok));
    const rooms = await Promise.all(responses.map((r) => r.json()));
    assert.equal(rooms[0].id, rooms[1].id);
    assert.equal(rooms[0].members.length, 1);
    const retry = await (await one.call("rooms", "POST", body)).json();
    assert.equal(retry.id, rooms[0].id);
    assert.equal(
      [...f.data.keys()].filter((k) => k.startsWith("mp-room:")).length,
      2,
    );
    const conflict = await one.call("rooms", "POST", {
      ...body,
      name: "Đổi nội dung",
    });
    assert.equal(conflict.status, 409);
  } finally {
    a.server.close();
  }
});
test("resource preconditions reproduce 503 without pretending LiveKit is needed for room creation", async () => {
  const f = fixture(),
    a = await serve(f),
    one = a.client();
  try {
    f.data.set("game-resources", []);
    const r = await one.call("rooms", "POST", {
      ...profile(1),
      name: "Thiếu tư liệu",
      mode: "hoi_an",
    });
    assert.equal(r.status, 503);
    assert.match((await r.json()).message, /3 quân có audio/);
    assert.equal(
      [...f.data.keys()].filter((k) => k.startsWith("mp-room:")).length,
      0,
    );
  } finally {
    a.server.close();
  }
});

test("Binh Dinh missing published three-card plaque and exhausted CAS retries each report their own 503", async () => {
  const f = fixture();
  f.data.set(
    "game-resources",
    f.data
      .get("game-resources")
      .map((x: any) => ({ ...x, mode: "binh_dinh", isDemo: false })),
  );
  const a = await serve(f);
  try {
    const authorizedClient=a.client();
    const missing = await authorizedClient
      .call("rooms", "POST", {
        ...profile(1),
        name: "Kiểm tra thẻ lớn",
        mode: "binh_dinh",
      });
    assert.equal(missing.status, 503);
    assert.match((await missing.json()).message, /thẻ lớn/);
    f.db.compareAndSet = async () => false;
    const busy = await authorizedClient
      .call("rooms", "POST", {
        ...profile(2),
        name: "Kiểm tra CAS",
        mode: "hoi_an",
      });
    assert.equal(busy.status, 503);
    assert.equal((await busy.json()).message, "Máy chủ đang bận.");
  } finally {
    a.server.close();
  }
});

test("only host controls bots, capacity is enforced, joins preserve bots, empty seats stay empty", async()=>{
 const f=fixture(),a=await serve(f),host=a.client(),guest=a.client(),extra=a.client();
 try{
  const initial=await(await host.call("rooms","POST",{...profile(1),name:"Bot tùy chọn",mode:"hoi_an"})).json(),path="rooms/"+initial.id;
  assert.equal(initial.members.length,1);assert.equal(initial.members[0].bot,false);
  await guest.call(path+"/join","POST",profile(2));
  assert.equal((await guest.call(path+"/action","POST",{type:"bots",count:3})).status,403);
  let r=await host.call(path+"/action","POST",{type:"bots",count:3});assert.equal(r.status,200);
  let v=await r.json();assert.equal(v.members.length,5);assert.equal(v.members.filter((m:any)=>m.bot).length,3);
  assert.equal((await host.call(path+"/action","POST",{type:"bots",count:8})).status,400);
  await extra.call(path+"/join","POST",profile(3));v=await(await host.call(path)).json();assert.equal(v.members.filter((m:any)=>m.bot).length,3);
  await extra.call(path+"/action","POST",{type:"leave"});v=await(await host.call(path)).json();assert.equal(v.members.length,5);
  await host.call(path+"/action","POST",{type:"bots",count:7});assert.equal((await extra.call(path+"/join","POST",profile(3))).status,409);
  await host.call(path+"/action","POST",{type:"bots",count:2});assert.equal((await extra.call(path+"/join","POST",profile(3))).status,200);
  await extra.call(path+"/action","POST",{type:"leave"});
  await host.call(path+"/action","POST",{type:"ready",ready:true});await guest.call(path+"/action","POST",{type:"ready",ready:true});
  r=await host.call(path+"/action","POST",{type:"start"});assert.equal(r.status,200);assert.equal((await r.json()).members.length,4);
  assert.equal((await host.call(path+"/action","POST",{type:"bots",count:0})).status,409);
 }finally{a.server.close();}
});

test("realtime token is membership-scoped and data-enabled; voice remains optional and separately scoped",async()=>{
 const f=fixture(),a=await serve(f),one=a.client(),outsider=a.client(),old={...process.env};
 try{
  const room=await(await one.call('rooms','POST',{...profile(1),name:'Transport quyền',mode:'hoi_an'})).json();
  await outsider.call('rooms','POST',{...profile(2),name:'Phòng khác',mode:'hoi_an'});
  assert.equal((await outsider.call('rooms/'+room.id+'/realtime-token','POST',{})).status,403);
  process.env.LIVEKIT_URL='ws://127.0.0.1:7880';process.env.LIVEKIT_API_KEY='fixture-key';process.env.LIVEKIT_API_SECRET='fixture-secret-only-for-tests';
  const response=await one.call('rooms/'+room.id+'/realtime-token','POST',{});assert.equal(response.status,200);
  const {token}=await response.json(),claims=await new TokenVerifier('fixture-key','fixture-secret-only-for-tests').verify(token);
  assert.equal(claims.sub,'pose-'+room.selfId);assert.equal(claims.video?.room,'choioi-'+room.id);assert.equal(claims.video?.canPublishData,true);
  assert.equal(claims.video?.canPublish,true); // Required by LiveKit participant/publisher discovery.
  assert.equal(room.members.length,1);assert.equal(room.members[0].bot,false);
 }finally{for(const k of ['LIVEKIT_URL','LIVEKIT_API_KEY','LIVEKIT_API_SECRET']){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}a.server.close();}
});

test('audio barrier waits for slow/autoplay-blocked clients, schedules one server clock, and refuses early/stale claims',async()=>{
 const f=fixture(),a=await serve(f,{manualAudio:true}),one=a.client(),two=a.client();
 try{
  let v=await(await one.call('rooms','POST',{...profile(1),name:'Audio công bằng',mode:'hoi_an'})).json();const path='rooms/'+v.id;
  const guest=await(await two.call(path+'/join','POST',profile(2))).json();
  for(const c of [one,two])await c.call(path+'/action','POST',{type:'ready',ready:true});
  await one.call(path+'/action','POST',{type:'start'});
  v=await(await one.call(path+'/action','POST',{type:'next'})).json();let id=v.game.call.id;
  assert.equal(v.game.call.phase,'preparing');assert.equal(v.game.call.startedAt,0);assert.equal(v.game.call.duration,1);
  await one.call(path+'/action','POST',{type:'audio-ready',callId:id});
  f.advance(15000);assert.equal((await(await two.call(path)).json()).game.call.phase,'preparing');
  await two.call(path+'/action','POST',{type:'audio-blocked',callId:id});
  assert.equal((await one.call(path+'/action','POST',{type:'claim'})).status,409);
  v=await(await two.call(path+'/action','POST',{type:'audio-ready',callId:id})).json();assert.equal(v.game.call.phase,'chant');assert.equal(v.game.call.startedAt,f.clock()+4000);
  assert.equal((await one.call(path+'/action','POST',{type:'ack',callId:id})).status,409);
  f.advance(4500);assert.equal((await one.call(path+'/action','POST',{type:'ack',callId:id})).status,409);
  v=await(await two.call(path+'/action','POST',{type:'audio-blocked',callId:id})).json();assert.equal(v.game.call.phase,'preparing');assert.notEqual(v.game.call.id,id);
  assert.equal((await one.call(path+'/action','POST',{type:'ack',callId:id})).status,409);id=v.game.call.id;
  for(const c of [one,two])await c.call(path+'/action','POST',{type:'audio-ready',callId:id});
  const hand=v.game.hands[guest.selfId];v=await(await two.call(path+'/join','POST',profile(2))).json();assert.deepEqual(v.game.hands[guest.selfId],hand);assert.equal(v.game.call.phase,'preparing');id=v.game.call.id;
  for(const c of [one,two])await c.call(path+'/action','POST',{type:'audio-ready',callId:id});
  f.advance(5000);await one.call(path+'/action','POST',{type:'ack',callId:id});assert.equal((await(await one.call(path)).json()).game.call.phase,'chant');
  v=await(await two.call(path+'/action','POST',{type:'ack',callId:id})).json();assert.equal(v.game.call.phase,'claim');assert.equal(v.game.call.claimUntil,f.clock()+15000);
  const state=await f.db.get('mp-room:'+v.id),eligible=state.members.find((m:any)=>!m.bot&&state.game.hands[m.id].ids.includes(v.game.call.card.id)),target=eligible?.id===v.members.find((m:any)=>!m.bot&&m.id!==guest.selfId)?.id?one:two;
  assert.equal((await target.call(path+'/action','POST',{type:'claim'})).status,eligible?200:409);
  assert.equal((await target.call(path+'/action','POST',{type:'toi'})).status,409);
  f.advance(15001);const result=await(await one.call(path)).json();assert.equal(result.game.call.phase,'resolved');assert.deepEqual((await(await two.call(path)).json()).game.scores,result.game.scores);
  assert.equal((await target.call(path+'/action','POST',{type:'claim'})).status,409);
 }finally{a.server.close();}
});

test('host kick frees a slot without spawning a bot, blocks old session/link, removes voice and realtime, preserves remaining hand',async()=>{
 const f=fixture(),removed:string[]=[],a=await serve(f,{voiceAdmin:()=>({removeParticipant:async(_room:string,id:string)=>{removed.push(id);},deleteRoom:async()=>{}})}),one=a.client(),two=a.client();
 try{const room=await(await one.call('rooms','POST',{...profile(1),name:'Kick fixture',mode:'hoi_an'})).json(),p='rooms/'+room.id,guest=await(await two.call(p+'/join','POST',profile(2))).json();
 assert.equal((await two.call(p+'/action','POST',{type:'kick',memberId:room.selfId})).status,403);
 assert.equal((await one.call(p+'/action','POST',{type:'kick',memberId:room.selfId})).status,400);
 for(const c of [one,two])await c.call(p+'/action','POST',{type:'ready',ready:true});const hand=structuredClone((await f.db.get('mp-room:'+room.id)).game.hands[room.selfId]);
 const result=await one.call(p+'/action','POST',{type:'kick',memberId:guest.selfId});assert.equal(result.status,200);const view=await result.json();assert.equal(view.members.length,1);assert.equal(view.members[0].bot,false);assert.equal(view.game.status,'playing');assert.deepEqual(view.game.hands[room.selfId],hand);assert.deepEqual(removed,[guest.selfId,'pose-'+guest.selfId]);
 assert.equal((await two.call(p+'/join','POST',profile(2))).status,403);for(const suffix of ['', '/voice-token','/realtime-token'])assert.equal((await two.call(p+suffix,suffix?'POST':'GET',suffix?{}:undefined)).status,403);
 await one.call(p);assert.equal(removed.length,2);
 }finally{a.server.close();}
});
test('admin code revocation removes all bound-room members and both SFU identities; stored PIN is never exposed',async()=>{
 const f=fixture(),removed:string[]=[],a=await serve(f,{adminAuth:(q:any,_r:any,n:any)=>{q.admin={id:'fixture-admin',role:'super_admin',grants:{}};n();},voiceAdmin:()=>({removeParticipant:async(room:string,id:string)=>{removed.push(room+':'+id);},deleteRoom:async()=>{}})}),one=a.client(),two=a.client();
 try{const rooms=[];for(const [i,c] of [one,two].entries())rooms.push(await(await c.call('rooms','POST',{...profile(i),name:'Revocation '+i,mode:'hoi_an'})).json());const server=a.server.address() as any,registry=await f.db.get('mp-access-codes-v1');const response=await fetch('http://127.0.0.1:'+server.port+'/api/admin/multiplayer-access/fixture-code',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({status:'revoked',revision:registry.revision})});assert.equal(response.status,200);const body=await response.json();assert.equal(body.items[0].digest,undefined);
 for(const [i,c] of [one,two].entries()){assert.equal((await c.call('rooms/'+rooms[i].id)).status,403);for(const identity of [rooms[i].selfId,'pose-'+rooms[i].selfId])assert.ok(removed.includes('choioi-'+rooms[i].id+':'+identity));}
 assert.equal(removed.length,4);
 }finally{a.server.close();}
});
test('failed provider kick is persisted and retried idempotently without duplicating slots or touching remaining hands',async()=>{
 const f=fixture();let fail=true;const removed:string[]=[],a=await serve(f,{voiceAdmin:()=>({removeParticipant:async(_room:string,id:string)=>{if(fail)throw Error('test provider down');removed.push(id);},deleteRoom:async()=>{}})}),one=a.client(),two=a.client();
 try{const room=await(await one.call('rooms','POST',{...profile(1),name:'Retry kick',mode:'hoi_an'})).json(),p='rooms/'+room.id,guest=await(await two.call(p+'/join','POST',profile(2))).json();assert.equal((await one.call(p+'/action','POST',{type:'kick',memberId:guest.selfId})).status,503);assert.equal((await two.call(p+'/join','POST',profile(2))).status,403);const state=await f.db.get('mp-room:'+room.id);assert.equal(state.mediaRemovals.length,1);fail=false;assert.equal((await one.call(p+'/action','POST',{type:'kick',memberId:guest.selfId})).status,200);assert.deepEqual(removed,[guest.selfId,'pose-'+guest.selfId]);assert.equal((await f.db.get('mp-room:'+room.id)).mediaRemovals.length,0);assert.equal((await f.db.get('mp-room:'+room.id)).members.length,1);
 }finally{a.server.close();}
});

for(const playerCount of [2,5,9])test(`${playerCount} independent HTTP players complete a whole round, claim their own cards and see the same winner`, async () => {
  const f = fixture(), a = await serve(f, {manualAudio:true}), clients = Array.from({length:playerCount},()=>a.client());
  try {
    const created = await (await clients[0].call('rooms','POST',{...profile(1),name:'Full round regression',mode:'hoi_an'})).json();
    const path = 'rooms/'+created.id;
    const advancePresent=async(ms:number)=>{while(ms>0){const step=Math.min(ms,10000);f.advance(step);ms-=step;for(const c of clients)assert.equal((await c.call(path)).status,200);}};
    for(let i=1;i<clients.length;i++)await clients[i].call(path+'/join','POST',profile(i+1));
    for(const client of clients) assert.equal((await client.call(path+'/action','POST',{type:'ready',ready:true})).status,200);
    let view = await (await clients[0].call(path)).json(), calls = 0;
    while(view.game.status !== 'finished' && calls < 6) {
      assert.equal(view.game.call.phase,'preparing');
      const callId = view.game.call.id;
      for(const client of clients) assert.equal((await client.call(path+'/action','POST',{type:'audio-ready',callId})).status,200);
      view = await (await clients[0].call(path)).json();
      assert.equal(view.game.call.phase,'chant');
      assert.equal((await clients[0].call(path+'/action','POST',{type:'claim'})).status,409);
      f.advance(5000); // Four-second server schedule plus one-second fixture recording.
      for(const client of clients) assert.equal((await client.call(path+'/action','POST',{type:'ack',callId})).status,200);
      const snapshots = await Promise.all(clients.map(async client => (await client.call(path)).json()));
      for(let i=0;i<clients.length;i++) {
        const snapshot=snapshots[i];
        assert.equal(snapshot.game.call.phase,'claim');
        assert.equal(snapshot.game.call.claimUntil,f.clock()+15000);
        const eligible=snapshot.game.hands[snapshot.selfId].ids.includes(snapshot.game.call.card.id);
        assert.equal((await clients[i].call(path+'/action','POST',{type:'claim'})).status,eligible?200:409);
      }
      f.advance(15001);
      view = await (await clients[0].call(path)).json();
      const other = await (await clients[1].call(path)).json();
      assert.deepEqual(view.game.scores,other.game.scores);assert.deepEqual(view.game.flagAwards,other.game.flagAwards);
      for(const hand of Object.values(view.game.hands) as any[]) assert.equal(new Set(hand.matched).size,hand.matched.length);
      calls++;
      if(view.game.status !== 'finished') {assert.equal((await clients[0].call(path+'/action','POST',{type:'next'})).status,409);await advancePresent(view.game.nextAt-f.clock()+1);view=await(await clients[0].call(path)).json();}
    }
    assert.equal(view.game.status,'finished');
    assert.ok(calls>=3 && calls<=6);
    assert.equal(view.game.winners.length,1);
    assert.equal(view.game.scores[view.game.winners[0]],3);
    const final = await (await clients[1].call(path)).json();
    assert.deepEqual(final.game.winners,view.game.winners);
    assert.equal(view.game.rewarded,false);await advancePresent(view.game.nextAt-f.clock()+1);
    assert.equal((await(await clients[0].call(path)).json()).game.rewarded,true);
    assert.equal((await clients[0].call(path+'/action','POST',{type:'reward'})).status,200);
    assert.equal((await(await clients[1].call(path)).json()).game.rewarded,true);
  } finally {a.server.close();}
});

test('nine HTTP players need only audio-ready; old schedule confirmations cannot postpone playback',async()=>{
 const f=fixture(),a=await serve(f,{manualAudio:true}),clients=Array.from({length:9},()=>a.client());
 try{
  const room=await(await clients[0].call('rooms','POST',{...profile(0),name:'One audio barrier',mode:'hoi_an'})).json(),path='rooms/'+room.id;
  for(let i=1;i<9;i++)assert.equal((await clients[i].call(path+'/join','POST',profile(i))).status,200);
  for(const c of clients)await c.call(path+'/action','POST',{type:'ready',ready:true});
  let view=await(await clients[0].call(path)).json();const callId=view.game.call.id;
  for(let i=0;i<8;i++)await clients[i].call(path+'/action','POST',{type:'audio-ready',callId,scheduleHandshake:true});
  assert.equal((await(await clients[0].call(path)).json()).game.call.phase,'preparing');
  view=await(await clients[8].call(path+'/action','POST',{type:'audio-ready',callId})).json();const start=view.game.call.startedAt;
  assert.equal(start,f.clock()+4000);assert.equal(view.game.call.scheduleConfirmed,undefined);
  f.advance(2000);
  for(const c of clients)assert.equal((await c.call(path+'/action','POST',{type:'audio-scheduled',callId})).status,200);
  for(const c of clients)assert.equal((await(await c.call(path)).json()).game.call.startedAt,start);
  f.advance(3000);for(const c of clients)assert.equal((await c.call(path+'/action','POST',{type:'ack',callId})).status,200);
  assert.equal((await(await clients[0].call(path)).json()).game.call.phase,'claim');
 }finally{a.server.close();}
});

test('fifth member can join while four members poll concurrently and all nine keep consistent seats',async()=>{
 const f=fixture(),a=await serve(f,{manualAudio:true}),clients=Array.from({length:9},()=>a.client());
 try{
  const created=await(await clients[0].call('rooms','POST',{...profile(0),name:'Fifth concurrent join',mode:'hoi_an'})).json(),path='rooms/'+created.id;
  for(let i=1;i<4;i++)assert.equal((await clients[i].call(path+'/join','POST',profile(i))).status,200);
  const replies=await Promise.all([...clients.slice(0,4).map(c=>c.call(path)),clients[4].call(path+'/join','POST',profile(4))]);for(const r of replies)assert.equal(r.status,200);
  for(let round=0;round<5;round++){const snapshots=await Promise.all(clients.slice(0,5).map(async c=>(await c.call(path)).json()));for(const v of snapshots){assert.equal(v.members.length,5);assert.equal(new Set(v.members.map((m:any)=>m.seat)).size,5);}}
  for(let i=5;i<9;i++)assert.equal((await clients[i].call(path+'/join','POST',profile(i))).status,200);
  const views=await Promise.all(clients.map(async c=>(await c.call(path)).json()));for(const v of views)assert.deepEqual(v.members.map((m:any)=>m.id),views[0].members.map((m:any)=>m.id));
 }finally{a.server.close();}
});
