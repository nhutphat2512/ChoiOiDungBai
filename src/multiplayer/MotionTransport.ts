import { Room, RoomEvent } from "livekit-client";
import type { Pose, RoomView } from "./protocol.ts";
export const MOTION_TOPIC = "choioi.pose.v1";
export interface MotionSample {
  pose: Pose;
  receivedAt: number;
}
/** Visual-only poses. Cards, seats and results never travel through this channel. */
export class MotionTransport {
  readonly samples = new Map<string, MotionSample>();
  status = "Đang kết nối chuyển động…";
  private room: Room | null = null;
  private closed = false;
  private lastSent = -Infinity;
  private retry?: ReturnType<typeof setTimeout>;
  private sequence = Date.now();
  constructor(
    private view: () => RoomView,
    private credentials: () => Promise<{ url: string; token: string }>,
    private changed: () => void = () => {},
    private makeRoom = () => new Room(),
  ) {
    void this.connect();
  }
  async connect() {
    if (this.closed || this.room) return;
    try {
      const credentials = await this.credentials();
      if (this.closed) return;
      const room = this.makeRoom();
      this.room = room;
      room.on(RoomEvent.DataReceived, (bytes, participant, _kind, topic) => {
        if (
          this.closed ||
          this.room !== room ||
          topic !== MOTION_TOPIC ||
          !participant ||
          bytes.length > 512
        )
          return;
        const id = participant.identity.startsWith("pose-")
          ? participant.identity.slice(5)
          : "";
        this.receive(id, bytes, performance.now());
      });
      room.on(RoomEvent.Reconnecting, () => {
        this.status = "Đang kết nối lại chuyển động…";
        this.changed();
      });
      room.on(RoomEvent.Reconnected, () => {
        this.samples.clear();
        this.status = "Chuyển động trực tiếp";
        this.changed();
      });
      room.on(RoomEvent.Disconnected, () => {
        if (this.room !== room) return;
        this.room = null;
        this.samples.clear();
        this.status = "Chuyển động mất kết nối";
        this.changed();
        this.schedule();
      });
      await room.connect(credentials.url, credentials.token, {
        autoSubscribe: false,
      });
      if (this.closed) {
        await room.disconnect();
        return;
      }
      this.status = "Chuyển động trực tiếp";
      this.changed();
    } catch {
      const room = this.room;
      this.room = null;
      await room?.disconnect();
      this.status = "Chuyển động trực tiếp chưa sẵn sàng";
      this.changed();
      this.schedule();
    }
  }
  private schedule() {
    if (!this.closed) this.retry = setTimeout(() => void this.connect(), 15000);
  }
  receive(id: string, bytes: Uint8Array, now: number) {
    const view = this.view(),
      member = view.members.find((m) => m.id === id && !m.bot && !m.departed);
    if (!member || id === view.selfId || view.game.status !== "lobby") return;
    try {
      const p = JSON.parse(new TextDecoder().decode(bytes)) as Pose;
      if (
        ![p.x, p.y, p.z, p.yaw, p.seq].every(Number.isFinite) ||
        !Number.isSafeInteger(p.seq) ||
        Math.abs(p.x) > 76 ||
        p.y < 0 ||
        p.y > 4 ||
        p.z < -50 ||
        p.z > (view.mode === "hoi_an" ? 21 : 45) ||
        Math.abs(p.yaw) > 100 ||
        !["idle", "walk", "sprint", "jump", "wave"].includes(p.action)
      )
        return;
      const old = this.samples.get(id);
      if (
        old &&
        (p.seq <= old.pose.seq ||
          now - old.receivedAt < 45 ||
          (now - old.receivedAt < 3000 &&
            Math.hypot(p.x - old.pose.x, p.z - old.pose.z) >
              12 * Math.min(2, (now - old.receivedAt) / 1000) + 1))
      )
        return;
      this.samples.set(id, {
        pose: {
          x: p.x,
          y: p.y,
          z: p.z,
          yaw: p.yaw,
          action: p.action,
          seq: p.seq,
        },
        receivedAt: now,
      });
    } catch {}
  }
  send(p: Omit<Pose, "seq">) {
    const now = performance.now();
    if (
      this.closed ||
      !this.room ||
      this.status !== "Chuyển động trực tiếp" ||
      now - this.lastSent < 100
    )
      return;
    this.lastSent = now;
    void this.room.localParticipant
      .publishData(
        new TextEncoder().encode(
          JSON.stringify({ ...p, seq: ++this.sequence }),
        ),
        { reliable: false, topic: MOTION_TOPIC },
      )
      .catch(() => {});
  }
  stop() {
    this.closed = true;
    if (this.retry) clearTimeout(this.retry);
    const room = this.room;
    this.room = null;
    void room?.disconnect();
    this.samples.clear();
  }
}
