import crypto from "node:crypto";
export class CloudRequestError extends Error {
  constructor(readonly status: number) {
    super("Storage request failed (" + status + ")");
  }
}
export class CloudStore {
  constructor(
    readonly url = process.env.SUPABASE_URL!,
    readonly key = process.env.SUPABASE_SERVICE_ROLE_KEY!,
  ) {
    if (!url || !key)
      throw new Error("Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  }
  async request(route: string, init: RequestInit = {}) {
    const r = await fetch(this.url + route, {
      ...init,
      signal: init.signal || AbortSignal.timeout(30000),
      headers: {
        apikey: this.key,
        Authorization: `Bearer ${this.key}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
    });
    if (!r.ok) throw new CloudRequestError(r.status);
    const text = await r.text();
    return text ? JSON.parse(text) : null;
  }
  async get(key: string) {
    const rows = await this.request(
      "/rest/v1/app_documents?key=eq." +
        encodeURIComponent(key) +
        "&select=value",
    );
    return rows[0]?.value ?? null;
  }
  async getMany(keys: string[]) {
    if (!keys.length) return [];
    if (keys.length > 32) throw Error("Too many document keys");
    const rows = await this.request(
      "/rest/v1/app_documents?key=in." +
        encodeURIComponent(
          "(" + keys.map((key) => JSON.stringify(key)).join(",") + ")",
        ) +
        "&select=key,value",
    );
    const byKey = new Map(rows.map((r: any) => [r.key, r.value]));
    return keys.map((key) => byKey.get(key) ?? null);
  }
  async put(key: string, value: unknown) {
    await this.request("/rest/v1/app_documents?on_conflict=key", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ key, value }),
    });
  }
  async remove(key: string) {
    await this.request(
      "/rest/v1/app_documents?key=eq." + encodeURIComponent(key),
      { method: "DELETE" },
    );
  }
  async compareAndSet(key: string, expected: unknown, value: unknown) {
    if (expected === null) {
      try {
        const rows = await this.request("/rest/v1/app_documents", {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ key, value }),
        });
        return rows.length === 1;
      } catch (error) {
        if (error instanceof CloudRequestError && error.status === 409)
          return false;
        throw error;
      }
    }
    // Large room snapshots must never be serialized into a URL predicate.
    // Every authoritative room mutation advances revision; other existing CAS callers retain full JSON comparison.
    if (
      key.startsWith("mp-room:") ||
      key.startsWith("analytics-day:") ||
      key === "mp-access-codes-v1" ||
      key === "experience-subtitles" ||
      key === "website-updates-v1" ||
      key === "admin-access-v1"
    ) {
      const old = expected as any,
        next = value as any;
      if (
        !Number.isSafeInteger(old?.revision) ||
        next?.revision !== old.revision + 1
      )
        throw Error("Document CAS requires a monotonic revision");
      const rows = await this.request(
        "/rest/v1/app_documents?key=eq." +
          encodeURIComponent(key) +
          "&value->>revision=eq." +
          old.revision,
        {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ value }),
        },
      );
      return rows.length === 1;
    }
    const rows = await this.request(
      "/rest/v1/app_documents?key=eq." +
        encodeURIComponent(key) +
        "&value=eq." +
        encodeURIComponent(JSON.stringify(expected)),
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ value }),
      },
    );
    return rows.length === 1;
  }
  async signUpload(name: string) {
    const object =
      crypto.randomUUID() + "/" + name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const result = await this.request(
      "/storage/v1/object/upload/sign/game/" + object,
      { method: "POST", body: "{}" },
    );
    return {
      object,
      url:
        this.url.replace(".supabase.co", ".storage.supabase.co") +
        "/storage/v1" +
        result.url,
    };
  }
}
