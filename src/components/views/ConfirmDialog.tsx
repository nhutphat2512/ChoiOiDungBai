import React, { useEffect, useRef, useState } from "react";
export function ConfirmDialog({
  message,
  onResolve,
}: {
  message: string;
  onResolve: (ok: boolean) => void;
}) {
  const cancel = useRef<HTMLButtonElement>(null),
    root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const old = document.activeElement as HTMLElement | null;
    cancel.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onResolve(false);
      }
      if (e.key === "Tab") {
        const buttons = root.current?.querySelectorAll("button");
        if (!buttons) return;
        const first = buttons[0],
          last = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("keydown", key, true);
      old?.focus();
    };
  }, []);
  return (
    <div className="cms-confirm-overlay">
      <div
        ref={root}
        className="cms-confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cms-confirm-title"
        aria-describedby="cms-confirm-message"
      >
        <span className="cms-breadcrumb">XÁC NHẬN THAO TÁC</span>
        <h2 id="cms-confirm-title">Bạn muốn tiếp tục?</h2>
        <p id="cms-confirm-message">{message}</p>
        <div>
          <button ref={cancel} onClick={() => onResolve(false)}>
            Hủy
          </button>
          <button
            className="cms-confirm-accept"
            onClick={() => onResolve(true)}
          >
            Xác nhận
          </button>
        </div>
      </div>
    </div>
  );
}
export function useConfirmation() {
  const [message, setMessage] = useState<string | null>(null),
    pending = useRef<((ok: boolean) => void) | null>(null);
  useEffect(
    () => () => {
      pending.current?.(false);
    },
    [],
  );
  const confirm = (value: string) =>
    new Promise<boolean>((resolve) => {
      pending.current?.(false);
      pending.current = resolve;
      setMessage(value);
    });
  const settle = (ok: boolean) => {
    pending.current?.(ok);
    pending.current = null;
    setMessage(null);
  };
  return {
    confirm,
    dialog: message ? (
      <ConfirmDialog message={message} onResolve={settle} />
    ) : null,
  };
}
export function useUnsavedChanges(
  dirty: boolean,
  confirm: (message: string) => Promise<boolean>,
) {
  const ask = useRef(confirm);
  ask.current = confirm;
  useEffect(() => {
    if (!dirty) return;
    const navigate = (e: Event) => {
      (e as CustomEvent<Promise<boolean>[]>).detail.push(
        ask.current("Có thay đổi chưa lưu. Rời mục này và bỏ thay đổi?"),
      );
    };
    const unload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("cms-before-navigate", navigate);
    window.addEventListener("beforeunload", unload);
    return () => {
      window.removeEventListener("cms-before-navigate", navigate);
      window.removeEventListener("beforeunload", unload);
    };
  }, [dirty]);
}
