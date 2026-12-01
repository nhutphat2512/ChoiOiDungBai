import { writeCmsContent } from "./cmsWrite.ts";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AdminShell,
  filterAdminNavigation,
} from "../components/views/AdminShell.tsx";
import {
  MaintenanceScreen,
  maintenanceInk,
} from "../components/MaintenanceScreen.tsx";
import { ConfirmDialog } from "../components/views/ConfirmDialog.tsx";
import { allowCmsNavigation, isAdminAccessShortcut } from "./cmsNavigation.ts";
import { filterGameResources } from "./resourceFilters.ts";
import type { GameResource } from "../types/gameResources.ts";
const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const view = fs.readFileSync(
  path.join(root, "src/components/views/AdminView.tsx"),
  "utf8",
);
const navSource = view.slice(
  view.indexOf("const navItems"),
  view.indexOf("const navOrder"),
);
const items = [
  ...navSource.matchAll(
    /id:\s*["']([^"']+)["'],\s*label:\s*["']([^"']+)["'][\s\S]*?group:\s*["']([^"']+)["']/g,
  ),
].map((m) => ({ id: m[1], label: m[2], group: m[3] }));
test("all existing CMS modules remain navigable, with labelled icon-only collapse and drawer controls", () => {
  assert.deepEqual(
    items.map((i) => i.id).sort(),
    [
      "updates",
      "subtitles",
      "analytics", "mp-access",
      "users",
      "audit",
      "overview",
      "hero-cms",
      "heritage-cms",
      "project-cms",
      "gallery-cms",
      "merch-cms",
      "game-resources",
      "game-cms",
      "pubs",
      "characters",
      "quick-add",
      "posts",
      "profile",
      "operations",
      "security",
      "system",
    ].sort(),
  );
  for (const collapsed of [false, true]) {
    const html = renderToStaticMarkup(
      React.createElement(AdminShell, {
        items,
        active: "game-resources",
        collapsed,
        onCollapse() {},
        onSelect() {},
        onLogout() {},
        children: "WORKSPACE",
      }),
    );
    assert.ok(html.includes(`data-collapsed="${collapsed}"`));
    assert.ok(html.includes('aria-current="page"'));
    assert.ok(html.includes("WORKSPACE"));
    assert.ok(html.includes('aria-label="Mở menu quản trị"'));
    for (const i of items)
      assert.ok(
        html.replace(/&amp;/g, "&").includes(`aria-label="${i.label}"`),
      );
    assert.ok(!html.includes("cms-drawer-backdrop"));
  }
  assert.equal(filterAdminNavigation(items, "bao tri")[0].id, "operations");
  assert.equal(filterAdminNavigation(items, "KHÔNG CÓ MỤC NÀY").length, 0);
});
test("public maintenance and its preview use the true logo and never publish admin paths", () => {
  for (const preview of [false, true]) {
    const html = renderToStaticMarkup(
      React.createElement(MaintenanceScreen, {
        title: "Đang cập nhật",
        message: "Hẹn bạn quay lại",
        accent: "#103e31",
        preview,
      }),
    );
    assert.ok(html.includes("Đang cập nhật"));
    assert.ok(html.includes("Hẹn bạn quay lại"));
    assert.ok(html.includes('alt="Chòi Oi Đúng Bài"'));
    assert.ok(!html.includes("Admin"));
    assert.ok(!/<a(?:\s|>)/.test(html));
    assert.ok(!html.includes("<audio"));
  }
  assert.equal(maintenanceInk("#ffffff"), "#103e31");
  assert.equal(maintenanceInk("#103e31"), "#fff8e7");
  assert.equal(
    isAdminAccessShortcut({
      ctrlKey: true,
      metaKey: false,
      altKey: true,
      code: "KeyA",
    }),
    true,
  );
  assert.equal(
    isAdminAccessShortcut({
      ctrlKey: false,
      metaKey: true,
      altKey: true,
      code: "KeyA",
    }),
    true,
  );
  assert.equal(
    isAdminAccessShortcut({
      ctrlKey: true,
      metaKey: false,
      altKey: false,
      code: "KeyA",
    }),
    false,
  );
});
test("unsaved-change navigation waits for explicit approval and cancellation blocks closing", async () => {
  const target = new EventTarget();
  assert.equal(await allowCmsNavigation(target), true);
  const deny = (event: Event) =>
    (event as CustomEvent<Promise<boolean>[]>).detail.push(
      Promise.resolve(false),
    );
  target.addEventListener("cms-before-navigate", deny);
  assert.equal(await allowCmsNavigation(target), false);
  target.removeEventListener("cms-before-navigate", deny);
  target.addEventListener("cms-before-navigate", (e) =>
    (e as CustomEvent<Promise<boolean>[]>).detail.push(Promise.resolve(true)),
  );
  assert.equal(await allowCmsNavigation(target), true);
  const html = renderToStaticMarkup(
    React.createElement(ConfirmDialog, {
      message: "Chỉ xác nhận khi đã kiểm chứng.",
      onResolve() {},
    }),
  );
  assert.ok(html.includes('role="alertdialog"'));
  assert.ok(html.includes("Hủy"));
  assert.ok(html.includes("Xác nhận"));
});
test("resource search, status/type filters and sorting preserve original metadata and records", () => {
  const records = [
    {
      id: "a",
      title: "Hương",
      text: "Câu thai gốc",
      source: "Nguồn A",
      kind: "chant",
      status: "published",
      updatedAt: "2026-11-20",
      revision: 4,
      file: { storedName: "original.mp3" },
    },
    {
      id: "b",
      title: "Giấy",
      text: "",
      source: "Nguồn B",
      kind: "card",
      status: "review",
      updatedAt: "2026-11-27",
      revision: 2,
    },
  ] as GameResource[];
  const before = JSON.stringify(records);
  assert.equal(filterGameResources(records, "huong", "all", "all")[0].id, "a");
  assert.equal(filterGameResources(records, "", "card", "review")[0].id, "b");
  assert.equal(filterGameResources(records, "", "all", "all")[0].id, "b");
  assert.equal(filterGameResources(records, "", "chant", "draft").length, 0);
  assert.equal(JSON.stringify(records), before);
});
test("frontend relative dependency closure exists with exact file casing for manual upload", () => {
  const pending = ["src/App.tsx"],
    seen = new Set<string>();
  while (pending.length) {
    const file = pending.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    let current = root;
    for (const segment of file.split("/")) {
      assert.ok(
        fs.readdirSync(current).includes(segment),
        `Case/missing path: ${file}`,
      );
      current = path.join(current, segment);
    }
    if (!/\.tsx?$/.test(file)) continue;
    const text = fs.readFileSync(current, "utf8");
    for (const m of text.matchAll(
      /(?:from\s*|import\s*(?:\(\s*)?)['"](\.[^'"\n]+)['"]/g,
    )) {
      const base = path.posix.normalize(
        path.posix.join(path.posix.dirname(file), m[1]),
      );
      const target = [
        base,
        base + ".ts",
        base + ".tsx",
        base + "/index.ts",
        base + "/index.tsx",
      ].find((f) => fs.existsSync(path.join(root, f)));
      assert.ok(target, `Unresolved ${file}: ${m[1]}`);
      pending.push(target!);
    }
  }
  assert.ok(seen.has("src/components/views/AdminShell.tsx"));
  assert.ok(seen.has("src/components/MaintenanceScreen.tsx"));
  assert.ok(seen.has("src/utils/cmsNavigation.ts"));
});

test("default restoration uses the existing authenticated CMS write contract and rejects false success", async () => {
  const original = {
      hero: { title: "Provided default" },
      aboutContent: { title: "Existing default" },
    },
    before = JSON.stringify(original);
  const saved = await writeCmsContent(original, (async (url, options) => {
    assert.equal(url, "/api/site-content");
    assert.equal(options?.method, "PUT");
    assert.deepEqual(JSON.parse(String(options?.body)), { content: original });
    return new Response(JSON.stringify({ success: true, data: original }));
  }) as typeof fetch);
  assert.deepEqual(saved, original);
  assert.equal(JSON.stringify(original), before);
  for (const [status, payload] of [
    [503, { message: "unavailable" }],
    [200, { success: false }],
    [200, { success: true, data: null }],
  ] as const)
    await assert.rejects(
      writeCmsContent(
        original,
        (async () =>
          new Response(JSON.stringify(payload), { status })) as typeof fetch,
      ),
    );
});
