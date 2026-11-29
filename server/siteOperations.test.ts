import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createCloudApp } from "./cloudApp.ts";
import { defaultOperations } from "./siteOperations.ts";
async function setup() {
  const password = crypto.randomBytes(24).toString("hex"),
    salt = crypto.randomBytes(16).toString("hex"),
    data = new Map<string, any>([
      [
        "credentials",
        {
          username: "test-admin",
          salt,
          hash: crypto.scryptSync(password, salt, 64).toString("hex"),
        },
      ],
      [
        "posts",
        [
          { id: "a", content_text: "Preserve A", is_featured: false },
          { id: "b", content_text: "Preserve B", is_featured: false },
        ],
      ],
    ]);
  const db: any = {
    get: async (k: string) => structuredClone(data.get(k) ?? null),
    put: async (k: string, v: any) => {
      data.set(k, structuredClone(v));
    },
    remove: async (k: string) => {
      data.delete(k);
    },
    compareAndSet: async (k: string, old: any, next: any) => {
      if (JSON.stringify(data.get(k) ?? null) !== JSON.stringify(old))
        return false;
      data.set(k, structuredClone(next));
      return true;
    },
  };
  const server = createCloudApp(db).listen(0, "127.0.0.1");
  await new Promise<void>((r) => server.once("listening", r));
  const base = "http://127.0.0.1:" + (server.address() as any).port;
  const call = (
    path: string,
    method = "GET",
    body?: any,
    cookie = "",
    origin?: string,
  ) =>
    fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        cookie,
        ...(origin ? { origin } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  const login = async () => {
    const r = await call("/api/admin/login", "POST", {
      username: "test-admin",
      password,
    });
    assert.equal(r.status, 200);
    return r.headers.get("set-cookie")!.split(";")[0];
  };
  return { server, data, db, call, login };
}
test("multi-pin, unpin, edit and delete preserve unrelated cloud posts across login", async () => {
  const f = await setup();
  try {
    let cookie = await f.login();
    for (const id of ["a", "b"])
      assert.equal(
        (
          await f.call(
            `/api/posts/${id}/feature`,
            "POST",
            { is_featured: true },
            cookie,
          )
        ).status,
        200,
      );
    assert.ok(f.data.get("posts").every((p: any) => p.is_featured));
    assert.equal(
      (
        await f.call(
          "/api/posts/a/feature",
          "POST",
          { is_featured: false },
          cookie,
        )
      ).status,
      200,
    );
    assert.equal(
      (
        await f.call(
          "/api/posts/a",
          "PATCH",
          { thumbnail_url: "/test.png" },
          cookie,
        )
      ).status,
      200,
    );
    assert.equal(f.data.get("posts")[0].content_text, "Preserve A");
    await f.call("/api/admin/logout", "POST", {}, cookie);
    cookie = await f.login();
    const posts = (await (await f.call("/api/posts")).json()).data;
    assert.equal(posts[0].is_featured, false);
    assert.equal(posts[1].is_featured, true);
    assert.equal(
      (await f.call("/api/posts/a", "DELETE", undefined, cookie)).status,
      200,
    );
    assert.deepEqual(f.data.get("posts"), [
      { id: "b", content_text: "Preserve B", is_featured: true },
    ]);
  } finally {
    f.server.close();
  }
});
test("maintenance persists server-side, blocks anonymous APIs and allows logout/login/recovery and disabling", async () => {
  const f = await setup();
  try {
    let cookie = await f.login();
    const state = structuredClone(defaultOperations);
    state.maintenance.enabled = true;
    state.notifications = [
      {
        id: "notice",
        title: "Admin supplied",
        message: "Visible update",
        version: "1",
        time: new Date().toISOString(),
        published: true,
      },
      {
        id: "draft",
        title: "Draft",
        message: "Not public",
        version: "",
        time: new Date().toISOString(),
        published: false,
      },
    ];
    assert.equal(
      (await f.call("/api/admin/site-operations", "PUT", state, cookie)).status,
      200,
    );
    assert.equal((await f.call("/api/posts")).status, 503);
    assert.equal(
      (await f.call("/api/game-resources/public/hoi_an")).status,
      503,
    );
    assert.equal(
      (await f.call("/api/posts", "GET", undefined, cookie)).status,
      200,
    );
    const publicState = await (await f.call("/api/site-operations")).json();
    assert.equal(publicState.maintenance.enabled, true);
    assert.deepEqual(
      publicState.notifications.map((n: any) => n.id),
      ["notice"],
    );
    await f.call("/api/admin/logout", "POST", {}, cookie);
    assert.equal((await f.call("/api/admin/site-operations")).status, 401);
    cookie = await f.login();
    const saved = await (
      await f.call("/api/admin/site-operations", "GET", undefined, cookie)
    ).json();
    assert.equal(saved.notifications.length, 2);
    saved.maintenance.enabled = false;
    saved.notifications[0].title = "Edited by Admin";
    saved.notifications[0].published = false;
    saved.notifications = saved.notifications.filter(
      (n: any) => n.id !== "draft",
    );
    assert.equal(
      (await f.call("/api/admin/site-operations", "PUT", saved, cookie)).status,
      200,
    );
    assert.equal((await f.call("/api/posts")).status, 200);
    assert.deepEqual(
      (await (await f.call("/api/site-operations")).json()).notifications,
      [],
    );
    assert.equal(
      f.data.get("site-operations").notifications[0].title,
      "Edited by Admin",
    );
    assert.equal(
      (await f.call("/api/admin/site-operations", "PUT", state, cookie)).status,
      409,
    );
  } finally {
    f.server.close();
  }
});
test("operations reject unauthenticated, CSRF, expired sessions and invalid data", async () => {
  const f = await setup();
  try {
    const cookie = await f.login();
    assert.equal(
      (await f.call("/api/admin/site-operations", "PUT", defaultOperations))
        .status,
      401,
    );
    assert.equal(
      (
        await f.call(
          "/api/admin/site-operations",
          "PUT",
          defaultOperations,
          cookie,
          "https://untrusted.example",
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await f.call(
          "/api/admin/site-operations",
          "PUT",
          {
            ...defaultOperations,
            photoboothFrameUrl: "https://other.example/x.png",
          },
          cookie,
        )
      ).status,
      400,
    );
    for (const [k, v] of f.data) if (k.startsWith("session:")) v.expires = 0;
    assert.equal(
      (
        await f.call(
          "/api/admin/site-operations",
          "PUT",
          defaultOperations,
          cookie,
        )
      ).status,
      401,
    );
  } finally {
    f.server.close();
  }
});
