import React, { useState } from "react";
import { AvatarPreview } from "./AvatarPreview.tsx";
import {
  shirtColors,
  hairColors,
  pantsColors,
  type Avatar,
} from "./protocol.ts";
export function AvatarCustomizer({
  avatar,
  setAvatar,
  name,
  setName,
}: {
  avatar: Avatar;
  setAvatar: (v: Avatar) => void;
  name: string;
  setName: (v: string) => void;
}) {
  const [tab, setTab] = useState(0);
  const patch = (key: keyof Avatar, v: unknown) =>
    setAvatar({ ...avatar, [key]: v });
  const choices = (
    label: string,
    key: keyof Avatar,
    items: readonly (readonly [any, string])[],
    colors = false,
  ) => (
    <fieldset className="creator-options">
      <legend>{label}</legend>
      <div>
        {items.map(([v, text]) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={avatar[key] === v}
            title={text}
            aria-label={text}
            onClick={() => patch(key, v)}
            style={
              colors
                ? {
                    borderBottom: `6px solid #${v.toString(16).padStart(6, "0")}`,
                  }
                : {}
            }
          >
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
  const toggle = (label: string, key: "headscarf" | "longTunic") => (
    <button
      className="creator-toggle"
      role="switch"
      aria-checked={avatar[key]}
      onClick={() => patch(key, !avatar[key])}
    >
      {label}
      <span>{avatar[key] ? "Bật" : "Tắt"}</span>
    </button>
  );
  return (
    <div className="creator">
      <div className="creator-stage">
        <AvatarPreview avatar={avatar} />
        <p>Kéo để xoay · Quan sát mọi góc</p>
      </div>
      <div className="creator-panel">
        <div className="creator-tabs" role="tablist">
          {["Thông tin", "Tóc & mặt", "Trang phục", "Phụ kiện"].map((t, i) => (
            <button
              role="tab"
              aria-selected={tab === i}
              key={t}
              onClick={() => setTab(i)}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="creator-fields" role="tabpanel">
          {tab === 0 && (
            <>
              <label>
                Tên nhân vật
                <input
                  maxLength={24}
                  autoComplete="nickname"
                  value={name}
                  placeholder="Bạn muốn được gọi là…"
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              {choices("Nhân vật", "gender", [
                ["male", "Nam"],
                ["female", "Nữ"],
              ])}
            </>
          )}
          {tab === 1 && (
            <>
              {choices("Kiểu tóc", "hairStyle", [
                ["classic", "Kiểu gốc"],
                ["short", "Ngắn gọn"],
                ["bun", "Tóc búi"],
              ])}
              {choices(
                "Màu tóc",
                "hair",
                hairColors.map((c, i) => [c, ["Đen", "Nâu", "Nâu xám"][i]]),
                true,
              )}
              {choices("Biểu cảm", "expression", [
                ["neutral", "Tự nhiên"],
                ["happy", "Mắt cười"],
                ["bright", "Tươi vui"],
              ])}
            </>
          )}
          {tab === 2 && (
            <>
              {choices(
                "Màu áo",
                "shirt",
                shirtColors.map((c, i) => [
                  c,
                  ["Nâu đất", "Xanh trầm", "Xanh lam", "Be rêu"][i],
                ]),
                true,
              )}
              {choices("Tay áo", "sleeves", [
                ["long", "Tay dài"],
                ["rolled", "Tay lửng"],
              ])}
              {choices(
                "Màu quần",
                "pants",
                pantsColors.map((c, i) => [
                  c,
                  ["Đen than", "Xám xanh", "Nâu sẫm"][i],
                ]),
                true,
              )}
              {toggle("Khăn đầu", "headscarf")}
              {toggle("Vạt áo dài", "longTunic")}
            </>
          )}
          {tab === 3 &&
            choices("Phụ kiện", "accessory", [
              ["none", "Không phụ kiện"],
              ["bag", "Túi vải nhỏ"],
            ])}
        </div>
      </div>
    </div>
  );
}
