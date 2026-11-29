import * as THREE from "three";
import { ConceptPlayerRig } from "../components/simulator/ConceptPlayerRig.ts";
import type { PlayerController } from "../components/simulator/PlayerController.ts";
import type { HoiAnWorld } from "../components/simulator/HoiAnWorld.ts";
import type { SimulatorAudioManager } from "../components/simulator/AudioManager.ts";
import type { OnlineSession } from "./client.ts";
import type { Avatar, Member } from "./protocol.ts";
export const avatarStyle = (a: Avatar) => ({
  hairStyle: a.hairStyle,
  sleeves: a.sleeves,
  pants: a.pants,
  accessory: a.accessory,
  expression: a.expression,
  shirt: a.shirt,
  hair: a.hair,
  headscarf: a.headscarf,
  hemLength: a.longTunic ? 0.24 : 0.14,
});
export class OnlineWorld {
  private rigs = new Map<
    string,
    { rig: ConceptPlayerRig; label: THREE.Sprite; time: number; name: string }
  >();
  private callKey = "";
  private selfHandKey = "";
  private festivalPhase = "";
  private rewardKey = "";
  private pending: ReturnType<typeof setTimeout> | null = null;
  private stopped = false;
  constructor(
    private scene: THREE.Scene,
    private world: HoiAnWorld,
    private player: PlayerController,
    private audio: () => SimulatorAudioManager | null,
  ) {}
  private label(name: string) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 80;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "rgba(4,28,23,.82)";
    // Quiet text-only label; no billboard rectangle.
    ctx.fillStyle = "#fff4ce";
    ctx.font = "bold 27px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(name, 256, 52, 500);
    const material = new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c),
      depthTest: true,
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(1.05, 0.17, 1);
    sprite.position.set(0, 2.15, 0);
    return sprite;
  }
  update(dt: number, online: OnlineSession) {
    online.client.retryAudio = async () => {
      const manager = this.audio();
      if (!manager || !(await manager.retryPublishedCall()))
        throw Error(
          "Chưa phát được audio. Bấm lại để cho phép trình duyệt phát tiếng.",
        );
    };
    const view = online.view,
      game = view.game;
    const phase =
      game.status === "lobby"
        ? "idle"
        : game.status === "finished"
          ? "npc_won"
          : game.call?.phase === "chant"
            ? "round_drawn"
            : "in_progress";
    if (this.festivalPhase !== phase) {
      this.festivalPhase = phase;
      this.world.setFestivalState(phase);
    }
    for (const npc of this.world.realisticCrowd)
      if (npc.role === "seated" && npc.basePos.y > 1) npc.group.visible = false;
    const ids = new Set(
      view.members.filter((m) => m.id !== view.selfId && !m.departed).map((m) => m.id),
    );
    for (const [id, item] of this.rigs)
      if (!ids.has(id)) {
        item.rig.group.removeFromParent();
        item.label.material.map?.dispose();
        item.label.material.dispose();
        this.rigs.delete(id);
      }
    for (const member of view.members) {
      if (member.departed) continue;
      if (member.id === view.selfId) {
        if (game.status !== "lobby") {
          const target = new THREE.Vector3(
            member.pose.x,
            member.pose.y,
            member.pose.z,
          );
          if (!this.player.isSitting)
            this.player.toggleSitting(target, member.pose.yaw);
          else this.player.position.copy(target);
          const hand = game.hands[member.id];
          if (hand && this.selfHandKey !== `${game.round}:${hand.ids.join()}`) {
            this.selfHandKey = `${game.round}:${hand.ids.join()}`;
            if (hand.plaque)
              this.player.rig.setHeldPlaque(hand.plaque.imageUrl);
            else
              this.player.rig.setHeldCards(
                hand.ids.flatMap((id) => {
                  const card = view.cards.find((c) => c.id === id);
                  return card?.handImageUrl ? [card.handImageUrl] : [];
                }),
              );
          }
        } else if (this.player.isSitting) this.player.toggleSitting();
        continue;
      }
      let item = this.rigs.get(member.id);
      if (!item) {
        const rig = new ConceptPlayerRig(
            member.avatar.gender,
            avatarStyle(member.avatar),
          ),
          label = this.label(member.name);
        rig.group.add(label);
        rig.group.position.set(member.pose.x, member.pose.y, member.pose.z);
        this.scene.add(rig.group);
        item = { rig, label, time: 0, name: member.name };
        this.rigs.set(member.id, item);
      }
      if (item.name !== member.name) {
        item.label.removeFromParent();
        item.label.material.map?.dispose();
        item.label.material.dispose();
        item.label = this.label(member.name);
        item.rig.group.add(item.label);
        item.name = member.name;
      }
      const { rig } = item;
      item.time += dt;
      const sample = online.client.motion.samples.get(member.id);
      const live = sample && performance.now()-sample.receivedAt < 2000;
      const p = game.status === "lobby" && live ? sample.pose : member.pose;
      const distance = rig.group.position.distanceTo(this.player.position);
      item.label.visible = distance < 22;
      item.label.material.opacity = Math.min(1, Math.max(0,(22-distance)/8));
      item.label.position.y = p.action === "sit" ? 1.35 : 2.05;
      rig.group.position.lerp(
        new THREE.Vector3(p.x, p.y, p.z),
        Math.min(1, dt * 9),
      );
      let diff = p.yaw - rig.group.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      rig.group.rotation.y += diff * Math.min(1, dt * 10);
      const stale =
        !member.bot &&
        Date.now() - (member.lastSeen + (Date.now() - view.serverNow)) > 2500;
      const action =
        game.status !== "lobby" ? "sit" : !live && stale ? "idle" : p.action;
      rig.applyPose(action, item.time, p.action !== "jump");
      const hand = game.hands[member.id];
      if (hand?.plaque && !rig.group.getObjectByName("held-festival-plaque"))
        rig.setHeldPlaque(hand.plaque.imageUrl);
      const matched = hand?.matched.length || 0;
      let flags = rig.group.getObjectByName("online-flags");
      if (!flags) {
        flags = new THREE.Group();
        flags.name = "online-flags";
        rig.group.add(flags);
      }
      while (flags.children.length > matched) {
        const flag = flags.children.at(-1) as THREE.Mesh;
        flag.removeFromParent();
        flag.geometry.dispose();
        (flag.material as THREE.Material).dispose();
      }
      while (flags.children.length < matched) {
        const f = new THREE.Mesh(
          new THREE.PlaneGeometry(0.13, 0.18),
          new THREE.MeshBasicMaterial({
            color: 0xd6b44c,
            side: THREE.DoubleSide,
          }),
        );
        f.position.set(-0.32, 1.4 + flags.children.length * 0.22, 0);
        flags.add(f);
      }
    }
    if (game.status === "lobby")
      void online.client.pose({
        x: this.player.position.x,
        y: this.player.position.y,
        z: this.player.position.z,
        yaw: this.player.group.rotation.y,
        action:
          this.player.currentAction === "jump"
            ? "jump"
            : this.player.currentAction === "wave"
              ? "wave"
              : this.player.currentSpeedKmh > 18
                ? "sprint"
                : this.player.currentSpeedKmh > 1
                  ? "walk"
                  : "idle",
      });
    const call = game.call,
      key = call ? `${game.round}:${call.startedAt}` : "";
    if (call && key !== this.callKey) {
      this.callKey = key;
      this.world.beginStageCall(call.card.imageUrl);
      if (this.pending) clearTimeout(this.pending);
      if (call.phase !== "chant") return;
      const delay = Math.max(0, call.startedAt - view.serverNow);
      this.pending = setTimeout(() => {
        if (this.stopped) return;
        const manager = this.audio();
        if (!manager) return;
        void manager
          .playPublishedCall(call.card.audioUrl, (failed) => {
            if (!failed && !this.stopped)
              void online.client.action("ack").catch(() => {});
          })
          .then((played) => {
            if (played) {
              const elapsed = Math.max(
                0,
                (online.client.view.serverNow - call.startedAt) / 1000,
              );
              if (elapsed > 1) manager.seekLiveChant(elapsed);
            }
          });
      }, delay);
    }
    const reward = game.rewarded
      ? `${game.round}:${game.winners.join(",")}`
      : "";
    if (reward && reward !== this.rewardKey) {
      this.rewardKey = reward;
      const winner = view.members.find((m) => m.id === game.winners[0]);
      if (winner)
        this.world.presentReward(
          new THREE.Vector3(winner.pose.x, winner.pose.y, winner.pose.z),
          winner.pose.yaw,
        );
    }
  }
  dispose() {
    this.stopped = true;
    if (this.pending) clearTimeout(this.pending);
    for (const item of this.rigs.values()) {
      item.rig.group.removeFromParent();
      item.label.material.map?.dispose();
      item.label.material.dispose();
    }
    this.rigs.clear();
  }
}
