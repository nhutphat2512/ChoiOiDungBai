import { useEffect, useState } from "react";
import { can, type AdminIdentity } from "./permissions.ts";
export function useAdminAccess(active: boolean) {
  const [identity, setIdentity] = useState<AdminIdentity | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    if (!active) {
      setIdentity(null);
      return;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const r = await fetch("/api/admin/session", { cache: "no-store" });
        const d = await r.json();
        if (!r.ok || !d.user)
          throw Error(d.message || "Không xác nhận được quyền quản trị.");
        if (!cancelled) {
          setIdentity(d.user);
          setError("");
        }
      } catch (e) {
        if (!cancelled) {
          setIdentity(null);
          setError((e as Error).message);
        }
      }
    };
    void load();
    const timer = setInterval(() => void load(), 30000);
    const focus = () => void load();
    window.addEventListener("focus", focus);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("focus", focus);
    };
  }, [active]);
  return {
    identity,
    error,
    can: (
      ...args: Parameters<typeof can> extends [any, ...infer Rest]
        ? Rest
        : never
    ) => can(identity, ...args),
  };
}
