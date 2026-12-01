import React from "react";
import { OFFICIAL_LINKS } from "../data/initialData.ts";
import { siteImage } from "../utils/siteImage.ts";
export function maintenanceInk(accent: string) {
  const hex = (/^#[0-9a-f]{6}$/i.test(accent) ? accent : "#103e31").replace(
    "#",
    "",
  );
  const [r, g, b] = [0, 2, 4].map(
    (i) => parseInt(hex.slice(i, i + 2), 16) / 255,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.65 ? "#103e31" : "#fff8e7";
}
export function MaintenanceScreen({
  title,
  message,
  accent,
  preview = false,
}: {
  title: string;
  message: string;
  accent: string;
  preview?: boolean;
}) {
  return (
    <main
      className={`site-maintenance ${preview ? "site-maintenance--preview" : ""}`}
      style={{ backgroundColor: accent, color: maintenanceInk(accent) }}
      aria-labelledby={
        preview ? "maintenance-preview-title" : "maintenance-title"
      }
    >
      <div className="site-maintenance__weave" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <section className="site-maintenance__body">
        <span className="site-maintenance__eyebrow">HẸN BẠN TRỞ LẠI</span>
        <img
          src={siteImage(OFFICIAL_LINKS.logoUrl)}
          alt="Chòi Oi Đúng Bài"
          width="260"
          height="206"
        />
        <span className="site-maintenance__rule" aria-hidden="true" />
        <h1 id={preview ? "maintenance-preview-title" : "maintenance-title"}>
          {title}
        </h1>
        <p>{message}</p>
      </section>
    </main>
  );
}
