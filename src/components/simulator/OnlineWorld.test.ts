import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { OnlineWorld } from "../../multiplayer/OnlineWorld.ts";
import {
  defaultAvatar,
  emptyGame,
  idlePose,
} from "../../multiplayer/protocol.ts";
test("remote name sprites follow interpolated poses, fade at distance, include own third-person name and hide it in first person", () => {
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
    assert.equal(scene.children.length, 2);
    assert.ok(labels.includes("remote"));
    assert.ok(labels.includes("self"));
    const own=scene.children.find(c=>c instanceof THREE.Sprite) as THREE.Sprite;assert.equal(own.visible,true);
    player.isFirstPerson=true;renderer.update(.1,session);assert.equal(own.visible,false);
    player.isFirstPerson=false;player.isSitting=true;view.members[0].ready=true;view.members[0].pose.action="sit";renderer.update(.1,session);assert.equal(own.visible,true);assert.equal(own.position.y,player.position.y+1.4);
    const rig = scene.children.find(c=>!(c instanceof THREE.Sprite))!,
      label = rig.children.find(
        (c) => c instanceof THREE.Sprite,
      ) as THREE.Sprite;
    assert.ok(label);
    assert.ok(rig.position.x > 0);
    assert.equal(label.visible, true);
    view.members[0].ready=false;player.isSitting=false;
    player.position.set(100, 0, 100);
    renderer.update(0.1, session);
    assert.equal(label.visible, false);
    view.members = view.members.slice(0, 1);
    renderer.update(0.1, session);
    assert.equal(scene.children.length, 1);
    renderer.dispose();
    assert.equal(scene.children.length,0);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "document", descriptor);
    else delete (globalThis as any).document;
  }
});
