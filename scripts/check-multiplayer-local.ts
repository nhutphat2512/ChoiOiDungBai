/** HTTP lifecycle against preview-multiplayer-local.ts; strictly localhost. */
import assert from "node:assert/strict";
import { defaultAvatar } from "../src/multiplayer/protocol.ts";
const base = process.argv[2] || "http://127.0.0.1:4182";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base))
  throw Error("Local QA only");
const client = () => {
  let cookie = "";
  return async (path: string, body?: unknown) => {
    const r = await fetch(base + "/api/multiplayer/" + path, {
      method: body ? "POST" : "GET",
      headers: { cookie, "content-type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (r.headers.get("set-cookie"))
      cookie = r.headers.get("set-cookie")!.split(";")[0];
    if (!r.ok) throw Error(r.status + " " + (await r.text()));
    return r.json();
  };
};
const one = client(),
  two = client();
const room = await one("rooms", {
    name: "Local lifecycle",
    displayName: "HTTP Chủ",
    mode: "hoi_an",
    avatar: defaultAvatar,
    createRequestId: crypto.randomUUID(),
  }),
  id = room.id;
try {
  await two("rooms/" + id + "/join", {
    displayName: "HTTP Bạn",
    avatar: defaultAvatar,
  });
  let v = await one("rooms/" + id + "/action", {type:"bots",count:7});
  assert.equal(v.members.length, 9);
  assert.equal(v.members.filter((m: any) => m.bot).length, 7);
  console.log("CREATE/JOIN real disk adapter PASS", id);
  for (const c of [one, two])
    await c("rooms/" + id + "/action", { type: "ready", ready: true });
  v = await one("rooms/" + id + "/action", { type: "start" });
  assert.equal(v.game.status, "playing");
  for (let i = 0; i < 12 && v.game.status === "playing"; i++) {
    v = await one("rooms/" + id + "/action", { type: "next" });
    if (v.game.status === "finished") break;
    const callId=v.game.call.id;
    for(const c of [one,two])await c("rooms/"+id+"/action",{type:"audio-ready",callId});
    v=await one("rooms/"+id);
    await new Promise(r=>setTimeout(r,Math.max(0,v.game.call.startedAt+v.game.call.duration*1000-v.serverNow)+250));
    for (const c of [one, two])
      await c("rooms/" + id + "/action", { type: "ack", callId });
    v = await one("rooms/" + id);
    const state = await two("rooms/" + id);
    assert.equal(state.game.call.card.id, v.game.call.card.id);
    for (const [c, s] of [
      [one, v],
      [two, state],
    ] as const)
      if (s.game.hands[s.selfId]?.ids.includes(s.game.call.card.id))
        await c("rooms/" + id + "/action", { type: "claim" });
    await new Promise((r) => setTimeout(r, 5200));
    v = await one("rooms/" + id);
    const other = await two("rooms/" + id);
    assert.deepEqual(other.game.hands, v.game.hands);
    assert.deepEqual(other.game.winners, v.game.winners);
    console.log("CALL", i + 1, v.game.status);
  }
  assert.equal(v.game.status, "finished");
  console.log("FULL ROUND flags/winners PASS", JSON.stringify(v.game.winners));
  await one("rooms/" + id + "/action", { type: "reward" });
  console.log("REWARD PASS");
} finally {
  await one("rooms/" + id + "/action", { type: "close" }).catch(() => {});
}
