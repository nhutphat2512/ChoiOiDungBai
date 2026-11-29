/** Actual LiveKit transport check. QA only, localhost; optional @livekit/rtc-node installed outside app. */
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { defaultAvatar } from "../src/multiplayer/protocol.ts";
const base = process.argv[2] || "http://127.0.0.1:4182";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base))
  throw Error("Local QA only");
if (!process.argv[3])
  throw Error("Pass the absolute optional rtc-node dist/index.js path");
const { Room } = await import(pathToFileURL(process.argv[3]).href);
const client = () => {
  let cookie = "";
  return async (path: string, body?: object) => {
    const r = await fetch(base + "/api/multiplayer/" + path, {
      method: body ? "POST" : "GET",
      headers: { cookie, "content-type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (r.headers.get("set-cookie"))
      cookie = r.headers.get("set-cookie")!.split(";")[0];
    if (!r.ok) throw Error("Local API HTTP " + r.status);
    return r.json();
  };
};
const one = client(),
  two = client(),
  other = client();
const profile = (displayName: string) => ({
  displayName,
  avatar: defaultAvatar,
});
const room = await one("rooms", {
  ...profile("Transport Một"),
  name: "Local RTC QA",
  mode: "hoi_an",
});
const joined = await two(
  "rooms/" + room.id + "/join",
  profile("Transport Hai"),
);
const separate = await other("rooms", {
  ...profile("Phòng khác"),
  name: "Cách ly RTC",
  mode: "hoi_an",
});
const credentials = await Promise.all([
  one("rooms/" + room.id + "/realtime-token", {}),
  two("rooms/" + room.id + "/realtime-token", {}),
  other("rooms/" + separate.id + "/realtime-token", {}),
]);
for (const c of credentials)
  assert.match(c.url, /^ws:\/\/(127\.0\.0\.1|localhost):\d+$/);
const rooms = [new Room(), new Room(), new Room()];
const latencies: number[] = [],
  directions = new Set(),
  actions = new Set();
let leaked = 0;
rooms[2].on("dataReceived", () => leaked++);
rooms.forEach((r: any, index: number) => {
  if (index < 2)
    r.on(
      "dataReceived",
      (bytes: Uint8Array, participant: any, _kind: any, topic: string) => {
        if (topic !== "choioi.pose.v1" || !participant) return;
        const p = JSON.parse(new TextDecoder().decode(bytes));
        assert.equal(
          participant.identity,
          "pose-" + (index === 0 ? joined.selfId : room.selfId),
        );
        latencies.push(performance.now() - p.sentAt);
        directions.add(index);
        actions.add(p.action);
      },
    );
});
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
try {
  await Promise.all(
    rooms.map((r: any, i: number) =>
      r.connect(credentials[i].url, credentials[i].token, {
        autoSubscribe: false,
        dynacast: false,
      }),
    ),
  );
  await Promise.all(
    [0, 1].map((index) =>
      rooms[index].localParticipant.publishData(
        new TextEncoder().encode("{}"),
        { reliable: true, topic: "qa.warmup" },
      ),
    ),
  );
  await pause(4000);
  console.log(
    "Remote participant counts",
    rooms.map((r: any) => r.remoteParticipants.size),
  );
  for (let i = 0; i < 30; i++) {
    await Promise.all(
      [0, 1].map((index) =>
        rooms[index].localParticipant.publishData(
          new TextEncoder().encode(
            JSON.stringify({
              x: i * 0.1,
              y: 0,
              z: 4,
              yaw: i * 0.05,
              seq: i + 1,
              action: i < 10 ? "walk" : i < 20 ? "sprint" : "idle",
              sentAt: performance.now(),
            }),
          ),
          { reliable: false, topic: "choioi.pose.v1" },
        ),
      ),
    );
    await pause(100);
  }
  await pause(500);
  assert.ok(latencies.length >= 50, "expected most lossy packets");
  assert.equal(directions.size, 2);
  assert.deepEqual([...actions].sort(), ["idle", "sprint", "walk"]);
  assert.equal(leaked, 0);
  latencies.sort((a, b) => a - b);
  console.log(
    JSON.stringify({
      transport: "LiveKit Server real local + rtc-node real WebRTC",
      sent: 60,
      received: latencies.length,
      p50Ms: latencies[Math.floor(latencies.length * 0.5)],
      p95Ms: latencies[Math.floor(latencies.length * 0.95)],
      maxMs: latencies.at(-1),
      otherRoomPackets: leaked,
    }),
  );
  await rooms[1].disconnect();
  const restored = new Room();
  rooms[1] = restored;
  await restored.connect(credentials[1].url, credentials[1].token, {
    autoSubscribe: false,
    dynacast: false,
  });
  assert.equal((await two("rooms/" + room.id)).members.length, 2);
  console.log("Reconnect transport + same two server identities PASS");
} finally {
  await Promise.all(rooms.map((r: any) => r.disconnect()));
  await one("rooms/" + room.id + "/action", { type: "close" });
  await other("rooms/" + separate.id + "/action", { type: "close" });
}
