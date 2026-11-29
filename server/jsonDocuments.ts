import fs from "node:fs";
import path from "node:path";
import { digestToken } from "./adminSecurity.ts";
import type { SecurityStore } from "./adminAccounts.ts";
/** Single-process development adapter. Production uses CloudStore CAS across instances. */
export function jsonDocuments(
  directory: string,
  resources: () => unknown,
): SecurityStore & { cleanup: () => Promise<number> } {
  fs.mkdirSync(directory, { recursive: true });
  const file = (key: string) =>
    path.join(directory, digestToken(key) + ".json");
  const read = (key: string) =>
    key === "game-resources"
      ? resources()
      : fs.existsSync(file(key))
        ? JSON.parse(fs.readFileSync(file(key), "utf8"))
        : null;
  const write = (key: string, value: any) => {
    fs.writeFileSync(file(key) + ".tmp", JSON.stringify(value), {
      mode: 0o600,
    });
    fs.renameSync(file(key) + ".tmp", file(key));
  };
  return {
    get: async (key) => read(key),
    put: async (k, v) => write(k, v),
    remove: async (key) => {
      if (fs.existsSync(file(key))) fs.unlinkSync(file(key));
    },
    compareAndSet: async (k, old, next) => {
      if (JSON.stringify(read(k)) !== JSON.stringify(old)) return false;
      write(k, next);
      return true;
    },
    cleanup: async () => {
      let count = 0;
      for (const name of fs.readdirSync(directory)) {
        if (!/^[a-f0-9]{64}\.json$/.test(name)) continue;
        const target = path.join(directory, name),
          value = JSON.parse(fs.readFileSync(target, "utf8")),
          expiry = value.expiresAt ?? value.expires ?? value.until;
        if (Number.isFinite(expiry) && expiry < Date.now()) {
          fs.unlinkSync(target);
          count++;
        }
      }
      return count;
    },
  };
}
