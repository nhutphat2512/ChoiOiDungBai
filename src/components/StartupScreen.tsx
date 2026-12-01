import React from "react";
import { OFFICIAL_LINKS } from "../data/initialData.ts";
import { siteImage } from "../utils/siteImage.ts";

/** Presentation only: the caller retains the maintenance/session gate. No minimum display time. */
export function StartupScreen({
  failed = false,
  onRetry,
  adminAccess,
}: {
  failed?: boolean;
  onRetry?: () => void;
  adminAccess?: React.ReactNode;
}) {
  return (
    <main
      className={`brand-startup${failed ? " brand-startup--error" : ""}`}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        minHeight: "100svh",
        overflowY: "auto",
        background: "#FFF9F0",
        color: "#0A3C2E",
      }}
      aria-busy={!failed}
    >
      <div className="brand-startup__decor" aria-hidden="true">
        {["northwest", "northeast", "southwest", "southeast"].map((corner) => (
          <div
            className={`brand-startup__weave brand-startup__weave--${corner}`}
            key={corner}
          >
            <span />
            <span />
            <span />
          </div>
        ))}
      </div>
      <div className="brand-startup__content">
        <div className="brand-startup__mark">
          <img
            className="brand-startup__logo"
            src={siteImage(OFFICIAL_LINKS.logoUrl)}
            alt="Chòi Oi Đúng Bài"
            width="320"
            height="254"
            fetchPriority="high"
            decoding="async"
          />
        </div>
        {failed ? (
          <section
            className="brand-startup__error"
            aria-labelledby="startup-error-title"
          >
            <h1 id="startup-error-title">Chưa thể kết nối lúc này</h1>
            <p>
              Đường truyền đang gián đoạn. Bạn vui lòng thử lại sau ít phút.
            </p>
            <button
              type="button"
              className="brand-startup__retry"
              onClick={onRetry}
            >
              Thử kết nối lại
            </button>
          </section>
        ) : (
          <div
            role="status"
            aria-live="polite"
            className="brand-startup__status"
          >
            <span className="brand-startup__track" aria-hidden="true">
              <span />
            </span>
            <span className="brand-startup__sr">Đang mở Chòi Oi Đúng Bài</span>
          </div>
        )}
      </div>
    </main>
  );
}
