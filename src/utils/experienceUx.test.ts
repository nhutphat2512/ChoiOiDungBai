import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AvatarCustomizer } from "../multiplayer/AvatarCustomizer.tsx";
import { defaultAvatar, cleanAvatar } from "../multiplayer/protocol.ts";
import { Tutorial, tutorialSteps } from "../experience/Tutorial.tsx";
import { CaptionOverlay } from "../experience/CaptionOverlay.tsx";
import { ExperienceGateway } from "../multiplayer/ExperienceGateway.tsx";
const source = (file: string) =>
  fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
test("mode chooser renders two actionable experience cards and invitation stays gated until server access check", () => {
  const old = (globalThis as any).window;
  try {
    (globalThis as any).window = { location: { pathname: "/" } };
    const html = renderToStaticMarkup(
      React.createElement(ExperienceGateway, { render: () => null }),
    );
    assert.match(html, /Chơi ngay/);
    assert.match(html, /Chơi với bạn bè/);
    assert.match(html, /mode-cards/);
    assert.match(html,/lucide-user-round/);assert.match(html,/lucide-users/);assert.doesNotMatch(html,/◈|♧/);
    (globalThis as any).window = {
      location: { pathname: "/room/abcdefghijkl" },
    };
    const invitation = renderToStaticMarkup(
      React.createElement(ExperienceGateway, { render: () => null }),
    );
    assert.match(invitation, /Nhập mã truy cập/);
    assert.match(invitation, /mode-cards/);
    const gateway = source("multiplayer/ExperienceGateway.tsx");
    assert.match(gateway, /fetch\('\/api\/multiplayer\/access'/);
    assert.doesNotMatch(gateway, /className="mp-switch"/);
  } finally {
    (globalThis as any).window = old;
  }
});
test("tutorial exposes four steps, skip, back and progressive completion", () => {
  assert.equal(tutorialSteps.length, 4);
  const html = renderToStaticMarkup(
    React.createElement(Tutorial, { embedded: true, autoStart: true }),
  );
  assert.match(html, /Bỏ qua/);
  assert.match(html, /Quay lại/);
  assert.match(html, /Tiếp tục/);
  assert.match(html, /Bước 1\/4/);
  assert.doesNotMatch(
    tutorialSteps.map((x) => x.text).join(" "),
    /API|server|client|bot|multiplayer|voice|WASD|photobooth|bản đồ/i,
  );
});
test("creator renders named tabs, one preview, preserves real preset and reset model is valid", () => {
  const avatar = cleanAvatar({
    ...defaultAvatar,
    hairStyle: "bun",
    shirt: 0x43766d,
    accessory: "bag",
  });
  const html = renderToStaticMarkup(
    React.createElement(AvatarCustomizer, {
      avatar,
      setAvatar: () => {},
      name: "Bi Bi",
      setName: () => {},
    }),
  );
  assert.equal((html.match(/Xem trước nhân vật 3D/g) || []).length, 1);
  assert.match(html, /Bi Bi/);
  assert.match(html, /Tóc &amp; mặt/);
  assert.equal(avatar.accessory, "bag");
  assert.deepEqual(cleanAvatar({ ...defaultAvatar }), defaultAvatar);
  const preview = source("multiplayer/AvatarPreview.tsx");
  assert.match(preview, /}, \[\]\)/);
  assert.match(preview, /cancelAnimationFrame/);
  assert.match(preview, /renderer.dispose/);
});
test("caption controls live in the menu and privacy choices remain accessible", () => {
  const html = renderToStaticMarkup(
    React.createElement(CaptionOverlay, {
      playback: () => ({ url: "", time: 0, playing: false }),
      enabled: false,
      size: "large",
    }),
  );
  assert.doesNotMatch(html, /<button/);
  const app = source("App.tsx");
  assert.match(app, /<PrivacyChoice/);
  assert.doesNotMatch(app, /Move with WASD/);
  const game = source("components/simulator/BaiChoiSimulator.tsx");
  assert.match(game, /setCaptionEnabled/);
  assert.match(game, /setCaptionSize/);
  assert.match(game, /getPhotobooth/);
  assert.doesNotMatch(game, /<Tutorial[^>]*autoStart=\{/);
});

test('start modal keeps concise copy and original start handler; menus hide seat and exploration launchers while active',()=>{
 const simulator=source('components/simulator/BaiChoiSimulator.tsx'),hud=source('components/simulator/FestivalHUD.tsx');
 const enroll=simulator.slice(simulator.indexOf('{enrolling && ('),simulator.indexOf('<div className="game-toolbar"'));
 assert.match(enroll,/Nhận 3 quân bài và bắt đầu trải nghiệm/);assert.match(enroll,/onClick=\{startRandomGame\}/);assert.match(enroll,/disabled=\{!resourcesReady\}/);assert.doesNotMatch(enroll,/resourceNotice|quy trình thử nghiệm|Tự xếp chỗ/);
 assert.match(simulator,/hideSeatAction=\{!!activeGamePanel\}/);assert.match(hud,/!hideSeatAction&&/);assert.match(simulator,/!showModeChooser && !activeGamePanel/);assert.match(simulator,/isFullscreen && !activeGamePanel/);
});
test('orientation advisory stays dismissible inside game overlays and respects reduced motion',()=>{
 const component=source('multiplayer/GameOrientationHint.tsx'),css=source('multiplayer/multiplayer.css');assert.match(component,/max-width:700px.*orientation:portrait/);assert.match(component,/setDismissed\(true\)/);assert.match(component,/sessionStorage/);assert.doesNotMatch(component,/orientation\.lock|requestFullscreen/);assert.match(css,/\.game-orientation-hint,\.game-orientation-hint button\{pointer-events:auto\}/);assert.match(css,/prefers-reduced-motion:reduce/);
});
