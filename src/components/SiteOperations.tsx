import { publicContent } from "../utils/publicContent.ts";
import { MaintenanceScreen } from "./MaintenanceScreen.tsx";
import { useConfirmation, useUnsavedChanges } from "./views/ConfirmDialog.tsx";
import { useDialogFocus } from "../utils/useDialogFocus.ts";
import {
  allowCmsNavigation,
  isAdminAccessShortcut,
} from "../utils/cmsNavigation.ts";
import { StartupScreen } from "./StartupScreen.tsx";
import React, { useEffect, useState, useRef } from "react";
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
  const { confirm, dialog } = useConfirmation();
  const [baseline, setBaseline] = useState(""),
    [uploadBusy, setUploadBusy] = useState(false),
    [accessOpen, setAccessOpen] = useState(false);
  const accessRef = useRef<HTMLDivElement>(null);
  useDialogFocus(
    accessOpen,
    accessRef,
    () =>
      void allowCmsNavigation().then((ok) => {
        if (ok) setAccessOpen(false);
      }),
  );

  const [state, setState] = useState<State | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (admin) return;
    const key = (e: KeyboardEvent) => {
      if (!isAdminAccessShortcut(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (
        accessOpen ||
        !state ||
        error ||
        (state.maintenance.enabled && !isAdmin)
      )
        setAccessOpen(true);
      else window.dispatchEvent(new Event("cms-open-admin"));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [admin, !!state, state?.maintenance.enabled, error, isAdmin, accessOpen]);
  const dirty = !!state && JSON.stringify(state) !== baseline;
  useUnsavedChanges(admin && (dirty || uploadBusy), confirm);
  const load = async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const r = await fetch(
        admin ? "/api/admin/site-operations" : "/api/site-operations",
        { cache: "no-store", signal: controller.signal },
      );
      if (!r.ok)
        throw Error(
          "Không tải được cấu hình. Admin vẫn có thể đăng nhập và thử lại.",
        );
      const data = await r.json();
      if (
        typeof data?.maintenance?.accent !== "string" ||
        !/^#[0-9a-f]{6}$/i.test(data.maintenance.accent) ||
        typeof data?.maintenance?.enabled !== "boolean" ||
        typeof data.maintenance.title !== "string" ||
        typeof data.maintenance.message !== "string" ||
        !Array.isArray(data.notifications)
      )
        throw Error("Phản hồi cấu hình không hợp lệ.");
      setState(admin ? data : publicContent(data));
      setBaseline(JSON.stringify(data));
      setError("");
    } catch (e) {
      setError(String((e as Error).message));
    } finally {
      clearTimeout(timeout);
    }
  };
  useEffect(() => {
    void load();
    if (admin) return;
    const id = setInterval(()=>{if(document.visibilityState==='visible')void load();}, 15000);
    return () => clearInterval(id);
  }, [admin, isAdmin]);
  const save = async () => {
    if (!state || busy || uploadBusy || !dirty) return;
    const previous = baseline ? JSON.parse(baseline) : null;
    if (
      state.maintenance.enabled &&
      !previous?.maintenance.enabled &&
      !(await confirm(
        "Bật bảo trì sẽ chặn khách truy cập website. Bạn đã kiểm tra nội dung và muốn bật?",
      ))
    )
      return;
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
      setState(admin ? data : publicContent(data));
      setBaseline(JSON.stringify(data));
      setError("Đã lưu trên máy chủ.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (admin)
    return (
      <section className="cms-operations">
        {dialog}
        <h2 className="text-xl font-bold">
          Thông báo cập nhật & Bảo trì website
        </h2>
        <p>
          Chỉ công bố thông báo sau khi bạn đã xác nhận deployment Ready. Bật
          bảo trì sẽ chặn khách; Admin vẫn truy cập CMS được.
        </p>
        <button
          disabled={busy || uploadBusy}
          onClick={async () => {
            if (
              !dirty ||
              (await confirm("Tải lại và bỏ các thay đổi chưa lưu?"))
            )
              void load();
          }}
        >
          Tải lại cấu hình
        </button>
        {!state && !error && <p role="status">Đang tải cấu hình từ máy chủ…</p>}
        {state && (
          <>
            <fieldset
              disabled={busy || uploadBusy}
              className="border p-4 space-y-3"
            >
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
                  {k === "message" ? (
                    <textarea
                      rows={3}
                      maxLength={5000}
                      className="block w-full mt-2"
                      value={state.maintenance.message}
                      onChange={(e) =>
                        setState({
                          ...state,
                          maintenance: {
                            ...state.maintenance,
                            message: e.target.value,
                          },
                        })
                      }
                    />
                  ) : (
                    <input
                      className="block w-full mt-2"
                      maxLength={180}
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
                  )}
                </label>
              ))}
            </fieldset>
            <fieldset disabled={busy || uploadBusy} className="border p-3">
              <legend>Khung photobooth · Hội An & Bình Định</legend>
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
                  setUploadBusy(true);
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
                  } finally {
                    setUploadBusy(false);
                  }
                }}
              />
              <a
                href={
                  state.photoboothFrameUrl || "/assets/photobooth/frame.png"
                }
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Mở khung photobooth đầy đủ"
              >
                {" "}
                <img
                  src={
                    state.photoboothFrameUrl || "/assets/photobooth/frame.png"
                  }
                  alt="Khung hiện tại"
                  className="cms-frame-thumbnail"
                />
              </a>
              <small>Chạm vào khung để xem đầy đủ.</small>
              <small>Upload xong cần bấm Lưu cấu hình để công bố khung.</small>
            </fieldset>
            <button
              disabled={busy || uploadBusy}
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
              <fieldset
                disabled={busy || uploadBusy}
                className="border rounded p-3 space-y-2"
                key={n.id}
              >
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
            <details>
              <summary>Xem trước màn hình bảo trì</summary>
              <MaintenanceScreen
                title={state.maintenance.title}
                message={state.maintenance.message}
                accent={state.maintenance.accent}
                preview
              />
            </details>
            <div className="cms-ops-actions">
              <span className="cms-dirty">
                {dirty
                  ? "Có thay đổi chưa lưu"
                  : "Khớp cấu hình đã tải/lưu trên máy chủ"}
              </span>
              <button
                disabled={busy || uploadBusy || !dirty}
                className="rounded bg-emerald-800 text-white p-3"
                onClick={save}
              >
                {uploadBusy
                  ? "Đang tải khung…"
                  : busy
                    ? "Đang lưu…"
                    : "Lưu cấu hình & thông báo"}
              </button>
            </div>
          </>
        )}
        <p role={error && !error.startsWith("Đã lưu") ? "alert" : "status"}>
          {error}
        </p>
      </section>
    );
  if (accessOpen)
    return (
      <div
        ref={accessRef}
        className="cms-recovery-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Quản trị"
      >
        <div className="cms-recovery-panel">
          <header>
            <strong>CHÒI OI ĐÚNG BÀI · CMS</strong>
            <button
              onClick={() =>
                void allowCmsNavigation().then((ok) => {
                  if (ok) setAccessOpen(false);
                })
              }
            >
              Đóng
            </button>
          </header>
          <div className="cms-recovery-content">{adminAccess}</div>
        </div>
      </div>
    );
  if (!state || error)
    return (
      <StartupScreen
        failed={!!error}
        onRetry={() => {
          setState(null);
          setError("");
          void load();
        }}
      />
    );
  if (state.maintenance.enabled && !isAdmin)
    return (
      <MaintenanceScreen
        title={state.maintenance.title}
        message={state.maintenance.message}
        accent={state.maintenance.accent}
      />
    );
  return <>{children}</>;
}
