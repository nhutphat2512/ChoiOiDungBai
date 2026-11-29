import { MotionTransport } from "./MotionTransport.ts";
import type { Pose, RoomView } from "./protocol.ts";
export async function multiplayerRequest(
  path: string,
  method = "GET",
  body?: unknown,
) {
  const r = await fetch("/api/multiplayer/" + path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await r.json();
  if (!r.ok)
    throw Object.assign(Error(data.message || "Không kết nối được phòng."), {
      status: r.status,
    });
  return data;
}
export class RoomClient {
  view: RoomView;
  retryAudio?: () => Promise<void>;
  readonly motion: MotionTransport;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private stopped = false;
  private waiting = false;
  private sent = "";
  private lastSent = 0;
  private seq = Date.now();
  constructor(
    view: RoomView,
    private onUpdate: (v: RoomView) => void,
    private onError: (message: string) => void,
    private onClosed: () => void = () => {},
  ) {
    this.view = view;
    this.motion = new MotionTransport(() => this.view, () => multiplayerRequest("rooms/"+this.view.id+"/realtime-token", "POST", {}));
    this.poll();
  }
  private accept(v: RoomView) {
    if (!this.stopped && v.revision >= this.view.revision) {
      this.view = { ...v, cards: v.cards.length ? v.cards : this.view.cards };
      this.onUpdate(this.view);
    }
  }
  private async poll() {
    if (this.stopped) return;
    try {
      const view = await multiplayerRequest(
        "rooms/" + this.view.id + "?cards=0",
      );
      if (this.stopped) return;
      this.accept(view);
      this.onError("");
    } catch (e) {
      if (this.stopped) return;
      this.onError((e as Error).message);
      if ([401, 403, 410].includes((e as any).status)) {
        this.stop();
        this.onClosed();
      }
    }
    if (!this.stopped)
      this.timer = setTimeout(
        () => void this.poll(),
        document.hidden ? 5000 : 500,
      );
  }
  async action(type: string, extra: object = {}) {
    const v = await multiplayerRequest(
      "rooms/" + this.view.id + "/action",
      "POST",
      { type, ...extra },
    );
    this.accept(v);
    return v;
  }
  async pose(p: Omit<Pose, "seq">) {
    this.motion.send(p);
    const signature = [
      p.x.toFixed(2),
      p.y.toFixed(2),
      p.z.toFixed(2),
      p.yaw.toFixed(2),
      p.action,
    ].join(",");
    const now = performance.now();
    if (
      this.waiting ||
      this.stopped ||
      now - this.lastSent < 2000 ||
      (signature === this.sent && now - this.lastSent < 5000)
    )
      return;
    this.waiting = true;
    this.lastSent = now;
    this.sent = signature;
    try {
      await multiplayerRequest("rooms/" + this.view.id + "/pose", "PUT", {
        ...p,
        seq: ++this.seq,
      });
    } catch (e) {
      if (this.stopped) return;
      this.onError((e as Error).message);
    } finally {
      this.waiting = false;
    }
  }
  stop() {
    this.stopped = true;
    this.motion.stop();
    if (this.timer) clearTimeout(this.timer);
  }
}
export interface OnlineSession {
  view: RoomView;
  retryAudio?: () => Promise<void>;
  client: RoomClient;
}
