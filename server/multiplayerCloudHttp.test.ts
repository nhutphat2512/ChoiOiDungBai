import test from "node:test";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import express from "express";
import { CloudStore } from "./cloudStore.ts";
import { installMultiplayer } from "./multiplayer.ts";
import { defaultAvatar } from "../src/multiplayer/protocol.ts";
async function listen(app: ReturnType<typeof express>) {
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((r) =>
    server.listening ? r() : server.once("listening", r),
  );
  return { server, url: "http://127.0.0.1:" + (server.address() as any).port };
}
test("real CloudStore uses HTTP PostgREST contract across two backend instances; no Supabase production connection", async () => {
  const documents = new Map<string, any>([
      [
        "game-resources",
        Array.from({ length: 6 }, (_, i) => [
          {
            id: "c" + i,
            kind: "card",
            mode: "hoi_an",
            status: "published",
            isDemo: true,
            title: "DEMO " + i,
            file: { storedName: "fixture.png" },
          },
          {
            id: "a" + i,
            kind: "audio",
            mode: "hoi_an",
            status: "published",
            isDemo: true,
            file: { storedName: "fixture.mp3" },
          },
          {
            id: "h" + i,
            kind: "chant",
            mode: "hoi_an",
            status: "published",
            isDemo: true,
            cardId: "c" + i,
            audioId: "a" + i,
            text: "DEMO fixture",
          },
        ]).flat(),
      ],
    ]),
    rest = express();
  rest.use(express.json({ limit: "2mb" }));
  const accessSecret=crypto.randomBytes(32).toString("hex"),pin=String(crypto.randomInt(1000000)).padStart(6,"0");
  documents.set("mp-access-codes-v1",{revision:0,audit:[],items:[{id:"test-code",version:0,status:"active",expiresAt:null,uses:0,digest:crypto.createHmac("sha256",accessSecret).update("pin:"+pin).digest("base64url")}]});
  let requests = 0;
  rest.all("/rest/v1/app_documents", (q, r) => {
    requests++;
    if (
      q.headers.apikey !== "local-only-service-key" ||
      q.headers.authorization !== "Bearer local-only-service-key"
    )
      return void r.sendStatus(403);
    const filter = String(q.query.key || ""),
      key = filter.startsWith("eq.") ? filter.slice(3) : "";
    if (q.method === "GET") {
      const keys = filter.startsWith("in.")
        ? JSON.parse("[" + filter.slice(4, -1) + "]")
        : [key];
      return void r.json(
        keys
          .filter((k: string) => documents.has(k))
          .map((k: string) => ({ key: k, value: documents.get(k) })),
      );
    }
    if (q.method === "POST") {
      const { key, value } = q.body;
      if (
        documents.has(key) &&
        !String(q.headers.prefer).includes("merge-duplicates")
      )
        return void r.sendStatus(409);
      documents.set(key, structuredClone(value));
      return void r.json([{ key, value }]);
    }
    if (q.method === "PATCH") {
      const value = documents.get(key);
      let match = value !== undefined;
      if (q.query["value->>revision"])
        match =
          match &&
          String(value.revision) ===
            String(q.query["value->>revision"]).slice(3);
      if (q.query.value)
        match =
          match && JSON.stringify(value) === String(q.query.value).slice(3);
      if (match) documents.set(key, structuredClone(q.body.value));
      return void r.json(match ? [{ key, value: q.body.value }] : []);
    }
    if (q.method === "DELETE") {
      documents.delete(key);
      return void r.sendStatus(204);
    }
    r.sendStatus(405);
  });
  const storage = await listen(rest),
    make = () => {
      const app = express();
      app.use(express.json());
      installMultiplayer(
        app,
        new CloudStore(storage.url, "local-only-service-key"),
        { accessSecret,enabled: true, secure: false, durationForAudio:()=>1,voiceAdmin: () => null },
      );
      app.use((e: any, _q: any, r: any, _n: any) =>
        r.status(503).json({ message: e.message }),
      );
      return app;
    },
    a = await listen(make()),
    b = await listen(make());
  const client = () => {
    let cookie = "";
    return async (url: string, path: string, body?: any) => {
      if(!cookie){const access=await fetch(url+"/api/multiplayer/access",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code:pin})});assert.equal(access.status,200);cookie=access.headers.get("set-cookie")!.split(";")[0];}
      const r = await fetch(url + "/api/multiplayer/" + path, {
        method: body ? "POST" : "GET",
        headers: { cookie, "content-type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (r.headers.get("set-cookie"))
        cookie = [cookie.split("; ").filter(x=>!x.startsWith("choioi_player=")).join("; "),r.headers.get("set-cookie")!.split(";")[0]].filter(Boolean).join("; ");
      assert.ok(r.ok, await r.clone().text());
      return r.json();
    };
  };
  try {
    const one = client(),
      two = client();
    const room = await one(a.url, "rooms", {
      name: "Wire test",
      displayName: "Khách một",
      mode: "hoi_an",
      avatar: defaultAvatar,
    });
    assert.match(room.id, /^[A-Za-z0-9_-]{12}$/);
    const joined = await two(b.url, "rooms/" + room.id + "/join", {
      displayName: "Khách hai",
      avatar: defaultAvatar,
    });
    assert.equal(joined.members.filter((m: any) => m.bot).length, 0);
    const snapshot = await one(a.url, "rooms/" + room.id);
    assert.deepEqual(
      snapshot.members.map((m: any) => [m.id, m.seat]),
      joined.members.map((m: any) => [m.id, m.seat]),
    );
    await one(a.url, "rooms/" + room.id + "/action", {
      type: "ready",
      ready: true,audioUnlocked:true,
    });
    await two(b.url, "rooms/" + room.id + "/action", {
      type: "ready",
      ready: true,audioUnlocked:true,
    });
    const playing = await one(a.url, "rooms/" + room.id + "/action", {
      type: "start",
    });
    const other = await two(b.url, "rooms/" + room.id);
    assert.deepEqual(other.game.scores, playing.game.scores);
    assert.deepEqual(Object.keys(other.game.hands),[other.selfId]);
    assert.deepEqual(Object.keys(playing.game.hands),[playing.selfId]);
    assert.equal(other.game.status, "playing");
    assert.ok(requests > 20);
  } finally {
    for (const x of [a, b, storage]) {
      x.server.closeAllConnections();
      x.server.close();
    }
  }
});
