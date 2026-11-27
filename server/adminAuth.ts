import fs from "node:fs";
import path from "node:path";
import type { Express, Request } from "express";
import {
  installAccountAuth,
  resolveIdentity,
  type SecurityStore,
} from "./adminAccounts.ts";
import { cookieToken, digestToken } from "./adminSecurity.ts";
/** Local adapter: existing credentials are read unchanged. Registry/session writes use atomic rename. Single Node process only. */
export function installAdminAuth(
  app: Express,
  directory = process.env.PERSISTENT_DATA_DIR
    ? path.join(process.env.PERSISTENT_DATA_DIR, "auth")
    : path.resolve("data"),
) {
  fs.mkdirSync(directory, { recursive: true });
  const credentialFile = path.join(directory, "admin_credentials.json"),
    file = path.join(directory, "admin_access_v1.json");
  const readFile = (p: string) =>
    fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null;
  const read = (key: string) => {
    if (key === "site-content" || key === "posts") {
      const name = key === "posts" ? "social_posts.json" : "site_content.json";
      return readFile(
        path.resolve(
          process.env.PERSISTENT_DATA_DIR
            ? path.join(process.env.PERSISTENT_DATA_DIR, "cms")
            : "data",
          name,
        ),
      );
    }
    if (key === "game-resources")
      return readFile(
        path.resolve(
          process.env.GAME_DATA_DIR ||
            (process.env.PERSISTENT_DATA_DIR
              ? path.join(process.env.PERSISTENT_DATA_DIR, "game")
              : "data/game"),
          "resources.json",
        ),
      );
    return key === "credentials"
      ? readFile(credentialFile)
      : (readFile(file)?.[key] ?? null);
  };
  const write = (key: string, value: any) => {
    const target = key === "credentials" ? credentialFile : file;
    const next =
      key === "credentials"
        ? value
        : { ...(readFile(file) || {}), [key]: value };
    fs.writeFileSync(target + ".tmp", JSON.stringify(next), { mode: 0o600 });
    fs.renameSync(target + ".tmp", target);
  };
  const db: SecurityStore = {
    get: async (k) => read(k),
    put: async (k, v) => write(k, v),
    remove: async (k) => {
      const next = readFile(file) || {};
      delete next[k];
      fs.writeFileSync(file + ".tmp", JSON.stringify(next), { mode: 0o600 });
      fs.renameSync(file + ".tmp", file);
    },
    compareAndSet: async (k, old, next) => {
      if (JSON.stringify(read(k)) !== JSON.stringify(old)) return false;
      write(k, next);
      return true;
    },
  };
  const auth = installAccountAuth(app, db, {
    secure: process.env.NODE_ENV === "production",
    localAliases: true,
  });
  const authenticated = (q: Request) => {
    const token = cookieToken(q);
    return (
      !!token &&
      !!resolveIdentity(
        read("session:" + digestToken(token)),
        read("credentials"),
        read("admin-access-v1"),
      )
    );
  };
  return { ...auth, authenticated };
}
