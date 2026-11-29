import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { OnlineWorld } from "../../multiplayer/OnlineWorld.ts";
import {
  defaultAvatar,
  emptyGame,
  idlePose,
} from "../../multiplayer/protocol.ts";
test("remote name sprites follow interpolated poses, fade at distance, skip self and disappear on leave", () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "document"),
    labels: string[] = [];
  const ctx = new Proxy(
    { fillText: (name: string) => labels.push(name) },
    {
      get: (t: any, k) =>
        k in t
          ? t[k]
          : k === "createRadialGradient"
            ? () => ({ addColorStop() {} })
            : () => {},
    },
  );
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      createElement: () => ({ width: 0, height: 0, getContext: () => ctx }),
    },
  });
  try {
    const scene = new THREE.Scene(),
      player: any = {
        position: new THREE.Vector3(),
        group: new THREE.Group(),
        isSitting: false,
      },
      world: any = { realisticCrowd: [], setFestivalState() {} };
    const renderer = new OnlineWorld(scene, world, player, () => null),
      samples = new Map([
        [
          "remote",
          {
            pose: { ...idlePose(1), x: 3, yaw: 1, action: "walk" },
            receivedAt: performance.now(),
          },
        ],
      ]);
    const view: any = {
      selfId: "self",
      serverNow: Date.now(),
      members: ["self", "remote"].map((id, seat) => ({
        id,
        name: id,
        seat,
        bot: false,
        ready: false,
        lastSeen: Date.now(),
        pose: idlePose(seat),
        avatar: defaultAvatar,
      })),
      game: emptyGame(),
      cards: [],
    };
    const session: any = {
      view,
      client: { motion: { samples }, pose: async () => {} },
    };
    renderer.update(0.1, session);
    assert.equal(scene.children.length, 1);
    assert.ok(labels.includes("remote"));
    assert.ok(!labels.includes("self"));
    const rig = scene.children[0],
      label = rig.children.find(
        (c) => c instanceof THREE.Sprite,
      ) as THREE.Sprite;
    assert.ok(label);
    assert.ok(rig.position.x > 0);
    assert.equal(label.visible, true);
    player.position.set(100, 0, 100);
    renderer.update(0.1, session);
    assert.equal(label.visible, false);
    view.members = view.members.slice(0, 1);
    renderer.update(0.1, session);
    assert.equal(scene.children.length, 0);
    renderer.dispose();
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "document", descriptor);
    else delete (globalThis as any).document;
  }
});
