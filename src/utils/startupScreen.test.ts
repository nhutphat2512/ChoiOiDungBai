import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StartupScreen } from "../components/StartupScreen.tsx";
import { OFFICIAL_LINKS } from "../data/initialData.ts";
import { siteImage } from "./siteImage.ts";
test("startup displays the unchanged official logo and accessible loading status, without recovery UI or technical messages", () => {
  const html = renderToStaticMarkup(
    React.createElement(StartupScreen, {
      adminAccess: React.createElement("div", null, "ADMIN-ACCESS"),
    }),
  );
  assert.ok(html.includes(siteImage(OFFICIAL_LINKS.logoUrl)));
  assert.match(html, /aria-busy="true"/);
  assert.match(html, /role="status"/);
  assert.ok(!html.includes("ADMIN-ACCESS"));
  assert.ok(!html.includes("Đang kiểm tra trạng thái"));
  assert.ok(!html.includes("<audio"));
  assert.ok(!html.includes("<button"));
});
test("real errors show branded retry without publishing admin recovery or internal details", () => {
  const html = renderToStaticMarkup(
    React.createElement(StartupScreen, {
      failed: true,
      onRetry: () => {},
      adminAccess: React.createElement("div", null, "ADMIN-ACCESS"),
    }),
  );
  assert.match(html, /aria-busy="false"/);
  assert.ok(html.includes("Chưa thể kết nối lúc này"));
  assert.ok(html.includes("Thử kết nối lại"));
  assert.ok(!html.includes("ADMIN-ACCESS"));
  assert.ok(!html.includes("Đăng nhập Admin"));
  assert.ok(!html.includes("Đang kiểm tra"));
  assert.ok(!html.includes("Cloud storage"));
});
