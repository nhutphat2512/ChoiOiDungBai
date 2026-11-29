import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import express from "express";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createCloudApp } from "./cloudApp.ts";
import { installAdminAuth } from "./adminAuth.ts";
import { roleGrants, can, type AdminRole } from "../src/utils/permissions.ts";
import { defaultOperations } from "./siteOperations.ts";
function verifier(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  return {
    username: "owner",
    salt,
    hash: crypto.scryptSync(password, salt, 64).toString("hex"),
  };
}
function memory() {
  const data = new Map<string, any>();
  const db: any = {
    signUpload: async () => ({
      object: "fixture/image.png",
      url: "https://storage.invalid/fixture",
    }),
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
  return { data, db };
}
async function http(app: express.Express) {
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((r) =>
    server.listening ? r() : server.once("listening", r),
  );
  const base = "http://127.0.0.1:" + (server.address() as any).port;
  return {
    server,
    call: async (url: string, method = "GET", body?: any, cookie = "") =>
      fetch(base + url, {
        method,
        headers: { cookie, "Content-Type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
  };
}
test("five roles, direct API authorization, revocation, protected owner and audit integration", async () => {
  const { data, db } = memory(),
    password = crypto.randomBytes(20).toString("hex"),
    original = verifier(password);
  data.set("credentials", original);
  const { server, call } = await http(createCloudApp(db));
  const login = async (username: string, pass = password) => {
    const r = await call("/api/admin/login", "POST", {
      username,
      password: pass,
    });
    assert.equal(r.status, 200);
    return r.headers.get("set-cookie")!.split(";")[0];
  };
  try {
    assert.equal((await call("/api/admin/users")).status, 401);
    const owner = await login("owner");
    assert.equal(
      (await (await call("/api/admin/session", "GET", undefined, owner)).json())
        .user.role,
      "super_admin",
    );
    const users: any = {};
    const cookies: any = {};
    for (const role of [
      "admin",
      "editor",
      "reviewer",
      "viewer",
    ] as AdminRole[]) {
      const r = await call(
        "/api/admin/users",
        "POST",
        { username: role + "-test", role, password },
        owner,
      );
      assert.equal(r.status, 201);
      users[role] = (await r.json()).user;
      cookies[role] = await login(role + "-test");
      assert.equal(
        (await call("/api/admin/users", "GET", undefined, cookies[role]))
          .status,
        403,
      );
      assert.equal(
        (await call("/api/admin/audit", "GET", undefined, cookies[role]))
          .status,
        403,
      );
      assert.equal(
        (
          await call(
            "/api/admin/site-operations",
            "GET",
            undefined,
            cookies[role],
          )
        ).status,
        can({ role, grants: roleGrants[role] }, "operations", "view")
          ? 200
          : 403,
      );
      assert.equal(
        (
          await call(
            "/api/site-content",
            "PUT",
            { content: { hero: { title: role } } },
            cookies[role],
          )
        ).status,
        ["admin", "editor"].includes(role) ? 200 : 403,
      );
      assert.equal(
        (
          await call(
            "/api/storage/sign-upload",
            "POST",
            { name: "x.png" },
            cookies[role],
          )
        ).status,
        ["admin", "editor"].includes(role) ? 200 : 403,
      ); // Signing uses the fixture only; no network or Storage upload.
    }
    assert.equal(
      (
        await call(
          "/api/admin/users/" + users.editor.id,
          "PATCH",
          { role: "super_admin", version: 0 },
          cookies.editor,
        )
      ).status,
      403,
    );
    for (const patch of [{ status: "locked" }, { role: "viewer" }])
      assert.equal(
        (
          await call(
            "/api/admin/users/legacy-owner",
            "PATCH",
            { ...patch, version: 0 },
            owner,
          )
        ).status,
        403,
      );
    assert.equal(
      (
        await call(
          "/api/admin/users/legacy-owner?version=0",
          "DELETE",
          undefined,
          owner,
        )
      ).status,
      409,
    );
    assert.equal(
      (
        await call(
          "/api/admin/users/" + users.editor.id,
          "PATCH",
          { role: "viewer", version: 0 },
          owner,
        )
      ).status,
      200,
    );
    assert.equal(
      (await call("/api/admin/session", "GET", undefined, cookies.editor))
        .status,
      401,
    );
    const changed = await login("editor-test");
    assert.equal(
      (
        await call(
          "/api/site-content",
          "PUT",
          { content: { hero: { title: "forbidden" } } },
          changed,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await call(
          "/api/admin/users/" + users.viewer.id,
          "PATCH",
          { status: "locked", version: 0 },
          owner,
        )
      ).status,
      200,
    );
    assert.equal(
      (await call("/api/admin/session", "GET", undefined, cookies.viewer))
        .status,
      401,
    );
    assert.equal(
      (
        await call("/api/admin/login", "POST", {
          username: "viewer-test",
          password,
        })
      ).status,
      401,
    );
    assert.equal(
      (
        await call(
          "/api/admin/users/" + users.viewer.id,
          "PATCH",
          { status: "active", version: 1 },
          owner,
        )
      ).status,
      200,
    );
    const fresh = await login("viewer-test");
    assert.equal(
      (
        await call(
          "/api/admin/users/" + users.viewer.id,
          "PATCH",
          { revoke: true, version: 2 },
          owner,
        )
      ).status,
      200,
    );
    assert.equal(
      (await call("/api/admin/session", "GET", undefined, fresh)).status,
      401,
    );
    const ops = structuredClone(defaultOperations);
    ops.maintenance.enabled = true;
    assert.equal(
      (await call("/api/admin/site-operations", "PUT", ops, owner)).status,
      200,
    );
    assert.equal((await call("/api/site-content")).status, 503);
    assert.equal(
      (await call("/api/admin/session", "GET", undefined, owner)).status,
      200,
    );
    ops.maintenance.enabled = false;
    ops.revision = 1;
    assert.equal(
      (await call("/api/admin/site-operations", "PUT", ops, owner)).status,
      200,
    );
    const audit = await (
      await call("/api/admin/audit", "GET", undefined, owner)
    ).json();
    for (const action of [
      "login",
      "user.created",
      "user.updated",
      "user.sessions.revoked",
      "PUT",
      "access.denied",
    ])
      assert.ok(
        audit.events.some((e: any) => e.action === action),
        action,
      );
    // A second Super Admin cannot lock/demote/delete the protected original owner either.
    const sr = await call(
      "/api/admin/users",
      "POST",
      { username: "second-super", role: "super_admin", password },
      owner,
    );
    assert.equal(sr.status, 201);
    const superCookie = await login("second-super");
    for (const body of [{ status: "locked" }, { role: "viewer" }])
      assert.equal(
        (
          await call(
            "/api/admin/users/legacy-owner",
            "PATCH",
            { ...body, version: 0 },
            superCookie,
          )
        ).status,
        409,
      );
    assert.equal(
      (
        await call(
          "/api/admin/users/legacy-owner?version=0",
          "DELETE",
          undefined,
          superCookie,
        )
      ).status,
      409,
    );
    // Resource publishing, uploads and draft access are checked at the real API boundary.
    data.set("game-resources", [
      {
        id: "published-card",
        kind: "card",
        mode: "hoi_an",
        status: "published",
        revision: 1,
        title: "Card",
        source: "field study",
        verification: "verified",
      },
      {
        id: "review-card",
        kind: "card",
        mode: "hoi_an",
        status: "review",
        revision: 1,
        title: "Review",
      },
    ]);
    const editorAgain = await call(
      "/api/admin/users/" + users.editor.id,
      "PATCH",
      { role: "editor", version: 1 },
      owner,
    );
    assert.equal(editorAgain.status, 200);
    const editorCookie = await login("editor-test");
    assert.equal(
      (
        await call(
          "/api/game-resources/published-card",
          "PUT",
          {
            mode: "hoi_an",
            kind: "card",
            status: "draft",
            revision: 1,
            title: "take down",
          },
          editorCookie,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await call(
          "/api/game-resources/published-card/upload",
          "POST",
          { name: "a.png", size: 1, revision: 1 },
          editorCookie,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await call(
          "/api/game-resources",
          "POST",
          {
            mode: "hoi_an",
            kind: "card",
            status: "published",
            title: "bypass",
          },
          editorCookie,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await call(
          "/api/game-resources/hoi_an",
          "GET",
          undefined,
          cookies.reviewer,
        )
      ).status,
      200,
    );
    assert.equal(
      (
        await call(
          "/api/game-resources/published-card?revision=1",
          "DELETE",
          undefined,
          cookies.reviewer,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await call(
          "/api/game-resources/published-card/upload",
          "POST",
          { name: "a.png", size: 1, revision: 1 },
          cookies.reviewer,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await call(
          "/api/game-resources/review-card",
          "PUT",
          {
            mode: "hoi_an",
            kind: "card",
            status: "draft",
            revision: 1,
            title: "Review",
          },
          cookies.reviewer,
        )
      ).status,
      200,
    );
    assert.equal(
      (
        await call(
          "/api/admin/users/" + users.editor.id,
          "PATCH",
          { grants: { users: ["manage"] }, version: 2 },
          owner,
        )
      ).status,
      400,
    );
    // Remove create/edit grants, retain view; old session is no longer usable.
    assert.equal(
      (
        await call(
          "/api/admin/users/" + users.editor.id,
          "PATCH",
          { grants: { resources: ["view"] }, version: 2 },
          owner,
        )
      ).status,
      200,
    );
    assert.equal(
      (await call("/api/admin/session", "GET", undefined, editorCookie)).status,
      401,
    );
    assert.equal(
      (
        await call("/api/admin/login", "POST", {
          username: "editor-test",
          password,
        })
      ).status,
      429,
    );
    // Advance only the in-memory fixture's rate-limit window, not production policy.
    for (const [k, v] of data)
      if (k.startsWith("auth-attempt:")) v.until = Date.now() - 1;
    const limited = await login("editor-test");
    assert.equal(
      (
        await call(
          "/api/game-resources",
          "POST",
          { mode: "hoi_an", kind: "card", status: "draft", title: "blocked" },
          limited,
        )
      ).status,
      403,
    );
    assert.equal(
      (await call("/api/admin/export", "GET", undefined, cookies.viewer))
        .status,
      401,
    );
    assert.equal(
      (await call("/api/admin/export", "GET", undefined, cookies.reviewer))
        .status,
      403,
    );
    assert.equal(
      (await call("/api/admin/logout", "POST", {}, limited)).status,
      200,
    );
    assert.equal(
      (await call("/api/admin/session", "GET", undefined, limited)).status,
      401,
    );
    const serialized = JSON.stringify(audit);
    for (const secret of [password, original.hash, original.salt, owner])
      assert.ok(!serialized.includes(secret));
    assert.deepEqual(data.get("credentials"), original);
    assert.equal(
      (await call("/api/admin/anything", "POST", {}, cookies.admin)).status,
      403,
    );
    assert.equal((await call("/api/admin/anything", "POST", {})).status, 401);
  } finally {
    server.close();
  }
});
test("local adapter preserves credential file byte-for-byte and reloads account registry", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rbac-")),
    password = crypto.randomBytes(20).toString("hex"),
    file = path.join(dir, "admin_credentials.json"),
    original = JSON.stringify(verifier(password));
  fs.writeFileSync(file, original);
  const app = express();
  app.use(express.json());
  installAdminAuth(app, dir);
  const { server, call } = await http(app);
  try {
    const r = await call("/api/admin/login", "POST", {
        username: "owner",
        password,
      }),
      cookie = r.headers.get("set-cookie")!.split(";")[0];
    assert.equal(r.status, 200);
    const created = await call(
      "/api/admin/users",
      "POST",
      { username: "local-editor", password, role: "editor" },
      cookie,
    );
    assert.equal(created.status, 201);
    assert.equal(fs.readFileSync(file, "utf8"), original);
    const second = express();
    second.use(express.json());
    installAdminAuth(second, dir);
    const next = await http(second);
    try {
      const session = await next.call(
        "/api/admin/session",
        "GET",
        undefined,
        cookie,
      );
      assert.equal(session.status, 200);
      assert.equal(
        (
          await (
            await next.call("/api/admin/users", "GET", undefined, cookie)
          ).json()
        ).users.length,
        2,
      );
    } finally {
      next.server.close();
    }
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
