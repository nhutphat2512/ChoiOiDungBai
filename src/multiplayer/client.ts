import {trackExperience} from "../experience/analytics.ts";
import { MotionTransport } from "./MotionTransport.ts";
import type { Pose, RoomView } from "./protocol.ts";
export async function multiplayerRequest(
  path: string,
  method = "GET",
  body?: unknown,
) {
  const sent = performance.now(),controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),15000);
  try {
  const r = await fetch("/api/multiplayer/" + path, {
    method,
    signal:controller.signal,
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await r.json();
  if (!r.ok)
    throw Object.assign(Error(data.message || "Không kết nối được phòng."), {
      status: r.status,
      code:data.code,
    });
  Object.defineProperty(data,"__timing",{value:{sent,received:performance.now()},enumerable:false});
  return data;
  } catch(error){void trackExperience("multiplayer_api_error",{mode:"multiplayer"});if(controller.signal.aborted)throw Object.assign(Error('Kết nối phòng quá lâu. Hãy kiểm tra mạng và thử lại; không cần tải lại toàn bộ trang.'),{code:'MULTIPLAYER_TIMEOUT'});throw error;}finally{clearTimeout(timeout);}
}
export class RoomClient {
  view: RoomView;
  retryAudio?: () => Promise<void>;
  unlockAudio?: () => Promise<boolean>;
  readonly motion: MotionTransport;
  audioStatus = "";
  audioNeedsRetry = false;
  private clockAt = performance.now();
  private clockValue = 0;
  private bestRtt = Infinity;
  roundTripMs=0;
  serverTime(){return this.clockValue + performance.now()-this.clockAt;}
  private syncClock(v:RoomView){const t=(v as any).__timing;const now=performance.now(),rtt=t?t.received-t.sent:0;if(this.clockValue===0 || rtt<=this.bestRtt*1.5 || now-this.clockAt>30000){this.roundTripMs=rtt;this.bestRtt=Math.min(this.bestRtt,rtt);this.clockValue=v.serverNow+rtt/2;this.clockAt=t?.received||now;}}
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
    private onClosed: (error?: unknown) => void = () => {},
  ) {
    this.view = view;
    this.syncClock(view);
    this.motion = new MotionTransport(() => this.view, () => multiplayerRequest("rooms/"+this.view.id+"/realtime-token", "POST", {}));
    this.poll();
  }
  private accept(v: RoomView) {
    if (!this.stopped && v.revision >= this.view.revision) {
      this.syncClock(v);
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
        this.onClosed(e);
      }
    }
    if (!this.stopped)
      this.timer = setTimeout(
        () => void this.poll(),
        document.hidden ? 5000 : this.view.game.call?.phase==='preparing'?400:this.view.game.call?.phase==='claim'?250:1000,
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
  leaveRoom?: () => void;
  retryAudio?: () => Promise<void>;
  client: RoomClient;
}
