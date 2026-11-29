import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { cueAt } from "../experience/types.ts";
import { cleanAvatar, defaultAvatar } from "../multiplayer/protocol.ts";
import { avatarStyle } from "../multiplayer/OnlineWorld.ts";
import { ConceptPlayerRig } from "../components/simulator/ConceptPlayerRig.ts";
import { tutorialSteps } from "../experience/Tutorial.tsx";
test("captions respect actual cue boundaries and never show the next cue early", () => {
  const cues = [
    { id: "1", start: 1, end: 3, text: "Đoạn một" },
    { id: "2", start: 4, end: 6, text: "Đoạn hai" },
  ];
  assert.equal(cueAt(cues, 0.9), "");
  assert.equal(cueAt(cues, 1), "Đoạn một");
  assert.equal(cueAt(cues, 3), "");
  assert.equal(cueAt(cues, 3.99), "");
  assert.equal(cueAt(cues, 4), "Đoạn hai");
  assert.equal(cueAt(cues, 6), "");
});
test("legacy avatars normalize safely; selected presets change real rig materials and geometry", () => {
  const legacy = {
    gender: "female",
    shirt: 0x43766d,
    hair: 0x49362e,
    headscarf: false,
    longTunic: false,
  };
  assert.equal(cleanAvatar(legacy).hairStyle, "classic");
  assert.throws(() =>
    cleanAvatar({ ...defaultAvatar, accessory: "untrusted-model-url" }),
  );
  const ctx = new Proxy(
    {},
    { get: () => () => ({ addColorStop() {} }), set: () => true },
  );
  (globalThis as any).document = {
    createElement: () => ({ width: 128, height: 128, getContext: () => ctx }),
  };
  const preset = cleanAvatar({
    ...defaultAvatar,
    gender: "female",
    pants: 0x363d42,
    hairStyle: "short",
    sleeves: "rolled",
    accessory: "bag",
    expression: "happy",
  });
  const rig = new ConceptPlayerRig("female", avatarStyle(preset));
  assert.ok(rig.group.getObjectByName("player-cloth-bag"));
  const colors = new Set<number>();
  rig.group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.material)
      for (const mat of Array.isArray(m.material) ? m.material : [m.material])
        if ((mat as THREE.MeshStandardMaterial).color)
          colors.add((mat as THREE.MeshStandardMaterial).color.getHex());
  });
  assert.ok(colors.has(preset.pants));
  assert.ok(colors.has(preset.shirt));
  assert.ok(
    rig.headGroup.children
      .filter((o) => Math.abs(o.position.z - 0.125) < 0.001)
      .every((o) => o.scale.y === 0.006),
  );
  const maleOriginal = new ConceptPlayerRig("male");
  const maleShort = new ConceptPlayerRig("male", { hairStyle: "short" });
  assert.notEqual(
    maleOriginal.headGroup.children.length,
    maleShort.headGroup.children.length,
  );
  const original = new ConceptPlayerRig("female");
  assert.equal(original.group.getObjectByName("player-cloth-bag"), undefined);
  assert.ok(original.headGroup.children.length > rig.headGroup.children.length);
});
test("tutorial covers a separate six-step introductory flow without a room or game state dependency", () => {
  assert.equal(tutorialSteps.length, 6);
  assert.match(tutorialSteps[1].text, /ba quân/);
  assert.match(tutorialSteps[5].text, /ba quân/);
  assert.match(tutorialSteps[5].text, /không khẳng định/);
});

test("client sends nothing before consent, omits cookies, deduplicates reload events and can withdraw after a temporary failure", async () => {
  const previous = {
    fetch: globalThis.fetch,
    localStorage: (globalThis as any).localStorage,
    sessionStorage: (globalThis as any).sessionStorage,
    window: (globalThis as any).window,
  };
  const storage = () => {
    const values = new Map<string, string>();
    return {
      getItem: (k: string) => values.get(k) ?? null,
      setItem: (k: string, v: string) => {
        values.set(k, v);
      },
      removeItem: (k: string) => {
        values.delete(k);
      },
    };
  };
  (globalThis as any).localStorage = storage();
  (globalThis as any).sessionStorage = storage();
  (globalThis as any).window = { dispatchEvent() {} };
  const calls: { url: string; init: any; body: any }[] = [];
  let failWithdraw = true;
  globalThis.fetch = (async (url: any, init: any) => {
    calls.push({
      url: String(url),
      init,
      body: init?.body ? JSON.parse(init.body) : null,
    });
    if (String(url).endsWith("/config"))
      return Response.json({ analyticsEnabled: true });
    if (String(url).endsWith("/withdraw") && failWithdraw)
      return Response.json({ message: "offline" }, { status: 503 });
    return Response.json({ success: true }, { status: 202 });
  }) as typeof fetch;
  try {
    const { trackExperience, chooseAnalytics, analyticsChoice } = await import(
      "../experience/analytics.ts"
    );
    await trackExperience("page_view");
    assert.equal(calls.length, 0);
    await chooseAnalytics(true);
    assert.equal(analyticsChoice(), true);
    await trackExperience("page_view", { once: "same-load" });
    await trackExperience("page_view", { once: "same-load" });
    const events = calls.filter((c) => c.url.endsWith("/analytics"));
    assert.equal(events.length, 2);
    assert.equal(events[0].body.eventId, events[1].body.eventId);
    assert.ok(calls.every((c) => c.init?.credentials === "omit"));
    assert.deepEqual(
      Object.keys(events[0].body).sort(),
      [
        "event",
        "eventId",
        "visitorId",
        "sessionId",
        "map",
        "mode",
        "consent",
        "policy",
      ].sort(),
    );
    await assert.rejects(() => chooseAnalytics(false), /chưa xác nhận/);
    assert.equal(analyticsChoice(), false);
    const before = calls.length;
    await trackExperience("game_start");
    assert.equal(calls.length, before);
    failWithdraw = false;
    await chooseAnalytics(false);
    assert.equal(calls.filter((c) => c.url.endsWith("/withdraw")).length, 2);
    assert.equal(
      (globalThis as any).localStorage.getItem("choioi.analytics.visitor.v1"),
      null,
    );
  } finally {
    globalThis.fetch = previous.fetch;
    for (const key of ["localStorage", "sessionStorage", "window"] as const) {
      if (previous[key] === undefined) delete (globalThis as any)[key];
      else (globalThis as any)[key] = previous[key];
    }
  }
});
