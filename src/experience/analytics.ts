export const publicTrackingSuspended = () => true;
import { ANALYTICS_POLICY, type ExperienceEvent } from "./types.ts";
const choiceKey = "choioi.analytics.choice.v1",
  visitorKey = "choioi.analytics.visitor.v1",
  sessionKey = "choioi.analytics.session.v1";
let enabled = false;
let configuration: Promise<void> | null = null;
export function analyticsConfigured() {
  if (!configuration)
    configuration = fetch("/api/experience/config", {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        enabled = d?.analyticsEnabled === true;
      })
      .catch(() => {});
  return configuration;
}
export function analyticsChoice() {
  try {
    return (() => {
      const c = JSON.parse(localStorage.getItem(choiceKey) || "null");
      return c?.allowed === true && c?.policy === ANALYTICS_POLICY;
    })();
  } catch {
    return false;
  }
}
export async function chooseAnalytics(allowed: boolean) {
  if (!allowed) {
    try {
      const visitorId = localStorage.getItem(visitorKey);
      if (visitorId) {
        const r = await fetch("/api/experience/analytics/withdraw", {
          method: "POST",
          credentials: "omit",
          referrerPolicy: "no-referrer",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorId }),
        });
        if (!r.ok)
          throw Error(
            "Đã dừng gửi mới; chưa xác nhận xóa định danh trên máy chủ. Hãy thử lại khi có mạng.",
          );
      }
      localStorage.removeItem(visitorKey);
      sessionStorage.removeItem(sessionKey);
    } finally {
      localStorage.setItem(
        choiceKey,
        JSON.stringify({
          allowed: false,
          policy: ANALYTICS_POLICY,
          time: new Date().toISOString(),
        }),
      );
    }
  } else
    localStorage.setItem(
      choiceKey,
      JSON.stringify({
        allowed: true,
        policy: ANALYTICS_POLICY,
        time: new Date().toISOString(),
      }),
    );
  window.dispatchEvent(new Event("choioi-analytics-choice"));
}
export async function trackExperience(
  event: ExperienceEvent,
  {
    map = "none",
    mode = "none",
    once,
    shared,
  }: {
    map?: "hoi_an" | "binh_dinh" | "none";
    mode?: "single" | "multiplayer" | "none";
    once?: string;
    shared?: string;
  } = {},
) {
  // Public tracking is suspended until a suitable consent flow is approved.
  if (publicTrackingSuspended()) return;
  if (!analyticsChoice()) return;
  await analyticsConfigured();
  if (!enabled || !analyticsChoice()) return;
  try {
    let visitorId = localStorage.getItem(visitorKey);
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem(visitorKey, visitorId);
    }
    const now = Date.now();
    let session = JSON.parse(sessionStorage.getItem(sessionKey) || "null");
    if (!session || now - session.lastSeen > 30 * 60000)
      session = { id: crypto.randomUUID(), lastSeen: now };
    session.lastSeen = now;
    sessionStorage.setItem(sessionKey, JSON.stringify(session));
    const dedupKey =
      "choioi.analytics.event:" +
      session.id +
      ":" +
      event +
      ":" +
      (once || Math.floor(now / 10000));
    let eventId = sessionStorage.getItem(dedupKey);
    if (!eventId) {
      if (shared) {
        const digest = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(event + ":" + shared),
        );
        const hex = Array.from(new Uint8Array(digest))
          .slice(0, 16)
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        eventId = [
          hex.slice(0, 8),
          hex.slice(8, 12),
          hex.slice(12, 16),
          hex.slice(16, 20),
          hex.slice(20),
        ].join("-");
      } else eventId = crypto.randomUUID();
      sessionStorage.setItem(dedupKey, eventId);
    }
    await fetch("/api/experience/analytics", {
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event,
        eventId,
        visitorId,
        sessionId: session.id,
        map,
        mode,
        consent: true,
        policy: ANALYTICS_POLICY,
      }),
    });
  } catch {
    /* Optional telemetry never changes gameplay or invents a successful count. */
  }
}
