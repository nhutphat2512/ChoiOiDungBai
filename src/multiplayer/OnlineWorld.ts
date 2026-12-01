import {createNameplate,updateNameplate} from "./nameplate.ts";
import { ChantSynchronizer } from "./ChantSynchronizer.ts";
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
  private readonly chant = new ChantSynchronizer(() => this.audio());
  private callKey = "";
  private selfHandKey = "";
  private festivalPhase = "";
  private rewardKey = "";
  private pending: ReturnType<typeof setTimeout> | null = null;
  private stopped = false;
  private boundClient?:OnlineSession["client"];
  private vector=new THREE.Vector3();
  private selfLabel?:THREE.Sprite;
  private selfName="";
  constructor(
    private scene: THREE.Scene,
    private world: HoiAnWorld,
    private player: PlayerController,
    private audio: () => SimulatorAudioManager | null,
  ) {}
  private label(name:string){return createNameplate(name);}
  update(dt: number, online: OnlineSession) {
    if(this.boundClient!==online.client){this.boundClient=online.client;online.client.unlockAudio=()=>this.audio()?.unlockForGesture()||Promise.resolve(false);}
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
        item.rig.dispose();
        item.label.material.map?.dispose();
        item.label.material.dispose();
        this.rigs.delete(id);
      }
    for (const member of view.members) {
      if (member.departed) continue;
      if (member.id === view.selfId) {
        if(this.selfName!==member.name){this.selfLabel?.material.map?.dispose();this.selfLabel?.material.dispose();this.selfLabel?.removeFromParent();this.selfLabel=this.label(member.name);this.scene.add(this.selfLabel);this.selfName=member.name;}
        if(this.selfLabel){this.selfLabel.visible=!this.player.isFirstPerson;if(this.player.rig?.headGroup){this.player.rig.headGroup.getWorldPosition(this.selfLabel.position);this.selfLabel.position.y+=.34;}else{this.selfLabel.position.copy(this.player.position);this.selfLabel.position.y+=(this.player.isSitting?1.4:2.15);}}
        if ((game.status !== "lobby" || member.ready) && member.pose.action === "sit") {
          const target = this.vector.set(member.pose.x,member.pose.y,member.pose.z);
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
        } else if (this.player.isSitting) {this.player.toggleSitting();this.player.resetPosition(new THREE.Vector3(member.pose.x,member.pose.y,member.pose.z),member.pose.yaw);}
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
        rig.group.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=false;});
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
        this.vector.set(p.x, p.y, p.z),
        Math.min(1, dt * 9),
      );
      let diff = p.yaw - rig.group.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      rig.group.rotation.y += diff * Math.min(1, dt * 10);
      const stale =
        !member.bot &&
        Date.now() - (member.lastSeen + (Date.now() - view.serverNow)) > 2500;
      const action =
        game.status !== "lobby" && p.action==="sit" ? "sit_floor" : !live && stale ? "idle" : p.action;
      rig.applyPose(action, item.time, p.action !== "jump");
      const hand = game.hands[member.id];
      if (hand?.plaque && !rig.group.getObjectByName("held-festival-plaque"))
        rig.setHeldPlaque(hand.plaque.imageUrl);
      const matched = game.scores?.[member.id] ?? hand?.matched.length ?? 0;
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
    if (game.status === "lobby" && !view.members.find(m=>m.id===view.selfId)?.ready)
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
    const call = game.call;
    if(call?.id && call.id!==this.callKey){this.callKey=call.id;this.world.beginStageCall(call.card.imageUrl);}
    this.chant.update(online);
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
  updateNameplates(camera:THREE.PerspectiveCamera,height:number){if(this.selfLabel)updateNameplate(this.selfLabel,camera,height);for(const item of this.rigs.values())updateNameplate(item.label,camera,height);}
  dispose() {
    this.stopped = true;
    if(this.boundClient)this.boundClient.unlockAudio=undefined;
    this.selfLabel?.removeFromParent();this.selfLabel?.material.map?.dispose();this.selfLabel?.material.dispose();
    this.chant.dispose();
    if (this.pending) clearTimeout(this.pending);
    for (const item of this.rigs.values()) {
      item.rig.dispose();
      item.label.material.map?.dispose();
      item.label.material.dispose();
    }
    this.rigs.clear();
  }
}
