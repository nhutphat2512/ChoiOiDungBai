import test from "node:test";
import assert from "node:assert/strict";
import {
  MotionTransport,
  MOTION_TOPIC,
} from "../multiplayer/MotionTransport.ts";
import {
  defaultAvatar,
  emptyGame,
  idlePose,
  type RoomView,
} from "../multiplayer/protocol.ts";
const view = (): RoomView => ({
  id: "abcdefghijkl",
  name: "Test",
  mode: "hoi_an",
  selfId: "one",
  hostId: "one",
  createdAt: 0,
  expiresAt: 9999999999999,
  revision: 0,
  closed: false,
  serverNow: Date.now(),
  cards: [],
  game: emptyGame(),
  members: ["one", "two"].map((id, seat) => ({
    id,
    name: id,
    seat,
    bot: false,
    ready: false,
    lastSeen: Date.now(),
    pose: idlePose(seat),
    avatar: defaultAvatar,
  })),
});
test("motion validates signed transport identity membership, payload bounds, sequence and speed without changing game state", () => {
  const v = view(),
    m = new MotionTransport(
      () => v,
      () => new Promise(() => {}),
    ),
    packet = (seq: number, x = 0, action = "walk") =>
      new TextEncoder().encode(
        JSON.stringify({ x, y: 0, z: 4, yaw: 1, action, seq }),
      );
  m.receive("outsider", packet(1), 100);
  m.receive("one", packet(1), 100);
  assert.equal(m.samples.size, 0);
  m.receive("two", packet(1), 100);
  assert.equal(m.samples.get("two")?.pose.action, "walk");
  m.receive("two", packet(0, 1), 200);
  assert.equal(m.samples.get("two")?.pose.seq, 1);
  m.receive("two", packet(2, 70), 200);
  assert.equal(m.samples.get("two")?.pose.seq, 1);
  m.receive("two", packet(2, 0.4, "sprint"), 200);
  assert.equal(m.samples.get("two")?.pose.seq, 2);
  v.members[1].departed = true;
  m.receive("two", packet(3, 0.5), 300);
  assert.equal(m.samples.get("two")?.pose.seq, 2);
  assert.equal(v.game.status, "lobby");
  assert.deepEqual(v.game.hands, {});
  m.stop();
  assert.equal(m.samples.size, 0);
});
test("lossy motion publishes at most ten snapshots per second and disposes data transport without microphone", async () => {
  const calls: any[] = [],
    events = new Map(),
    room: any = {
      on: (key: any, fn: any) => {
        events.set(key, fn);
        return room;
      },
      connect: async () => {},
      disconnect: async () => {
        calls.push("disconnect");
      },
      localParticipant: {
        publishData: async (bytes: any, options: any) => {
          calls.push({
            data: JSON.parse(new TextDecoder().decode(bytes)),
            options,
          });
        },
      },
    };
  const m = new MotionTransport(
    view,
    async () => ({ url: "ws://local", token: "fixture" }),
    () => {},
    () => room,
  );
  await new Promise((r) => setImmediate(r));
  m.send({ x: 0, y: 0, z: 4, yaw: 0, action: "walk" });
  m.send({ x: 1, y: 0, z: 4, yaw: 1, action: "sprint" });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].options, { reliable: false, topic: MOTION_TOPIC });
  m.stop();
  assert.equal(calls.at(-1), "disconnect");
});
