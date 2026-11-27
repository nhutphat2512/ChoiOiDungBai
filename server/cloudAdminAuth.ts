import type { Express } from "express";
import { CloudStore } from "./cloudStore.ts";
import { installAccountAuth } from "./adminAccounts.ts";
export async function consumeAttempt(
  db: Pick<CloudStore, "get" | "compareAndSet">,
  key: string,
  limit: number,
  now: number,
) {
  for (let n = 0; n < 12; n++) {
    const old = await db.get(key);
    const current =
      old && old.until > now ? old : { count: 0, until: now + 900000 };
    if (current.count >= limit) return false;
    if (
      await db.compareAndSet(key, old, {
        count: current.count + 1,
        until: current.until,
      })
    )
      return true;
  }
  throw new Error("Security counter contention");
}
export function installCloudAdminAuth(app: Express, db: CloudStore) {
  return installAccountAuth(app, db);
}
