import {StartupScreen} from "./StartupScreen.tsx";
import React, { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { useApp } from "../context/AppContext.tsx";
type Note = {
  id: string;
  title: string;
  message: string;
  time: string;
  version: string;
  published: boolean;
};
type State = {
  revision: number;
  photoboothFrameUrl?: string;
  maintenance: {
    enabled: boolean;
    title: string;
    message: string;
    accent: string;
  };
  notifications: Note[];
};
export function SiteOperations({
  admin = false,
  children,
  adminAccess,
}: {
  admin?: boolean;
  children?: React.ReactNode;
  adminAccess?: React.ReactNode;
}) {
  const { isAdmin, uploadImageFile } = useApp();
  const [state, setState] = useState<State | null>(null),
    [error, setError] = useState(""),
    [open, setOpen] = useState(false),
    [gameInView, setGameInView] = useState(false),
    [busy, setBusy] = useState(false),
    [read, setRead] = useState<string[]>(() => {
      try {
        const value = JSON.parse(
          localStorage.getItem("choi-notification-read") || "[]",
        );
        return Array.isArray(value)
          ? value.filter((v) => typeof v === "string")
          : [];
      } catch {
        return [];
      }
    });
  const load = async () => {
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),10000);
    try {
      const r = await fetch(
        admin ? "/api/admin/site-operations" : "/api/site-operations",
        { cache: "no-store",signal:controller.signal },
      );
      if (!r.ok)
        throw Error(
          "Không tải được cấu hình. Admin vẫn có thể đăng nhập và thử lại.",
        );
      const data=await r.json();
      if(typeof data?.maintenance?.enabled!=="boolean"||typeof data.maintenance.title!=="string"||typeof data.maintenance.message!=="string"||!Array.isArray(data.notifications))throw Error("Phản hồi cấu hình không hợp lệ.");
      setState(data);
      setError("");
    } catch (e) {
      setError(String((e as Error).message));
    } finally {clearTimeout(timeout);}
  };
  useEffect(() => {
    void load();
    if (admin) return;
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [admin, isAdmin]);
  useEffect(() => {
    if (admin || !state || typeof IntersectionObserver === "undefined") return;
    const element = document.getElementById("simulator");
    if (!element) return;
    const observer = new IntersectionObserver((entries) =>
      setGameInView(entries.some((e) => e.isIntersecting)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [admin, !!state, isAdmin, state?.maintenance.enabled]);
  const save = async () => {
    if (!state || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/site-operations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state),
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.message || "Chưa lưu được.");
      setState(data);
      setError("Đã lưu trên máy chủ.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (admin)
    return (
      <section className="space-y-4 p-4">
        <h2 className="text-xl font-bold">
          Thông báo cập nhật & Bảo trì website
        </h2>
        <p>
          Chỉ công bố thông báo sau khi bạn đã xác nhận deployment Ready. Bật
          bảo trì sẽ chặn khách; Admin vẫn truy cập CMS được.
        </p>
        <button onClick={load}>Tải lại cấu hình</button>
        {state && (
          <>
            <fieldset className="border p-4 space-y-3">
              <legend>Bảo trì website</legend>
              <label>
                <input
                  type="checkbox"
                  checked={state.maintenance.enabled}
                  onChange={(e) =>
                    setState({
                      ...state,
                      maintenance: {
                        ...state.maintenance,
                        enabled: e.target.checked,
                      },
                    })
                  }
                />{" "}
                Bật bảo trì
              </label>
              {(["title", "message", "accent"] as const).map((k) => (
                <label className="block" key={k}>
                  {
                    {
                      title: "Tiêu đề",
                      message: "Nội dung",
                      accent: "Màu nền",
                    }[k]
                  }
                  <input
                    className="block border p-2 w-full text-black bg-white"
                    type={k === "accent" ? "color" : "text"}
                    value={state.maintenance[k]}
                    onChange={(e) =>
                      setState({
                        ...state,
                        maintenance: {
                          ...state.maintenance,
                          [k]: e.target.value,
                        },
                      })
                    }
                  />
                </label>
              ))}
            </fieldset>
            <fieldset className="border p-3">
              <legend>Khung photobooth Hội An</legend>
              <p>
                PNG trong suốt 1000 × 3000, giữ cùng vị trí bốn ô ảnh của khung
                gốc.
              </p>
              <input
                type="file"
                accept="image/png"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const bitmap = await createImageBitmap(file);
                    const valid =
                      bitmap.width === 1000 && bitmap.height === 3000;
                    bitmap.close();
                    if (!valid)
                      throw Error("Khung cần kích thước 1000 × 3000.");
                    const url = await uploadImageFile(file);
                    setState((v) =>
                      v ? { ...v, photoboothFrameUrl: url } : v,
                    );
                  } catch (err) {
                    setError((err as Error).message);
                  }
                }}
              />
              <img
                src={state.photoboothFrameUrl || "/assets/photobooth/frame.png"}
                alt="Khung hiện tại"
                className="h-40 object-contain"
              />
              <small>Upload xong cần bấm Lưu cấu hình để công bố khung.</small>
            </fieldset>
            <button
              onClick={() =>
                setState({
                  ...state,
                  notifications: [
                    {
                      id: crypto.randomUUID(),
                      title: "",
                      message: "",
                      version: "",
                      time: new Date().toISOString(),
                      published: false,
                    },
                    ...state.notifications,
                  ],
                })
              }
            >
              + Tạo thông báo
            </button>
            {state.notifications.map((n, i) => (
              <fieldset className="border rounded p-3 space-y-2" key={n.id}>
                {(["title", "message", "version", "time"] as const).map((k) => (
                  <label key={k} className="block">
                    {
                      {
                        title: "Tiêu đề",
                        message: "Mô tả",
                        version: "Phiên bản",
                        time: "Thời gian ISO",
                      }[k]
                    }
                    <input
                      className="block w-full border p-2 text-black bg-white"
                      value={n[k]}
                      onChange={(e) =>
                        setState({
                          ...state,
                          notifications: state.notifications.map((v, j) =>
                            j === i ? { ...v, [k]: e.target.value } : v,
                          ),
                        })
                      }
                    />
                  </label>
                ))}
                <label>
                  <input
                    type="checkbox"
                    checked={n.published}
                    onChange={(e) =>
                      setState({
                        ...state,
                        notifications: state.notifications.map((v, j) =>
                          j === i ? { ...v, published: e.target.checked } : v,
                        ),
                      })
                    }
                  />{" "}
                  Công bố
                </label>
                <button
                  className="ml-4"
                  onClick={() =>
                    setState({
                      ...state,
                      notifications: state.notifications.filter(
                        (v) => v.id !== n.id,
                      ),
                    })
                  }
                >
                  Xóa
                </button>
                <details>
                  <summary>Xem trước</summary>
                  <strong>{n.title}</strong>
                  <p className="whitespace-pre-wrap">{n.message}</p>
                  <small>
                    {n.version} · {n.time}
                  </small>
                </details>
              </fieldset>
            ))}
            <button
              disabled={busy}
              className="rounded bg-emerald-800 text-white p-3"
              onClick={save}
            >
              {busy ? "Đang lưu…" : "Lưu cấu hình & thông báo"}
            </button>
          </>
        )}
        <p role="status">{error}</p>
      </section>
    );
  if (!state || error)
    return <StartupScreen failed={!!error} onRetry={()=>{setState(null);setError("");void load();}} adminAccess={adminAccess}/>;
  if (state.maintenance.enabled && !isAdmin)
    return (
      <main
        className="min-h-screen text-[#FFF3CE] grid place-content-center p-6 gap-4"
        style={{ background: state.maintenance.accent }}
      >
        <p>CHÒI ƠI ĐÚNG BÀI</p>
        <h1 className="text-3xl font-bold">{state.maintenance.title}</h1>
        <p className="whitespace-pre-wrap max-w-xl">
          {state.maintenance.message}
        </p>
        <details>
          <summary>Đăng nhập Admin</summary>
          {adminAccess}
        </details>
      </main>
    );
  const unread = state.notifications.filter((n) => !read.includes(n.id)).length;
  return (
    <>
      <div hidden={gameInView} className="fixed right-3 bottom-4 z-40">
        <button
          aria-label={`Thông báo cập nhật, ${unread} chưa đọc`}
          className="rounded-full bg-[#0A3C2E] text-[#FFF3CE] p-3 border border-amber-300 shadow-lg"
          onClick={() => setOpen(!open)}
        >
          <Bell className="inline h-5 w-5" aria-hidden="true" /> Thông báo{" "}
          {unread > 0 && <b>{unread}</b>}
        </button>
        {open && (
          <section
            aria-label="Thông báo cập nhật"
            className="absolute bottom-14 right-0 w-[min(360px,90vw)] max-h-[65svh] overflow-auto rounded-xl border bg-[#FFF3CE] text-[#0A3C2E] p-4 shadow-xl"
          >
            <button onClick={() => setOpen(false)}>Đóng</button>
            <h2 className="font-bold">Thông báo cập nhật</h2>
            {!state.notifications.length && <p>Chưa có thông báo mới.</p>}
            {state.notifications.map((n) => (
              <details
                key={n.id}
                className="border-t py-3"
                onToggle={(e) => {
                  if (e.currentTarget.open && !read.includes(n.id)) {
                    const next = [...read, n.id];
                    setRead(next);
                    try {
                      localStorage.setItem(
                        "choi-notification-read",
                        JSON.stringify(next),
                      );
                    } catch {}
                  }
                }}
              >
                <summary>
                  {!read.includes(n.id) && "● "}
                  {n.title}
                </summary>
                <p className="whitespace-pre-wrap">{n.message}</p>
                <small>
                  {n.version} · {new Date(n.time).toLocaleString("vi-VN")}
                </small>
              </details>
            ))}
          </section>
        )}
      </div>
      {children}
    </>
  );
}
