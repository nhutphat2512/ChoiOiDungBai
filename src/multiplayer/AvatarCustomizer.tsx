import React from "react";
import { AvatarPreview } from "./AvatarPreview.tsx";
import {
  shirtColors,
  hairColors,
  pantsColors,
  type Avatar,
} from "./protocol.ts";
export function AvatarExtras({
  avatar,
  setAvatar,
}: {
  avatar: Avatar;
  setAvatar: (a: Avatar) => void;
}) {
  return (
    <>
      <label>
        Kiểu tóc
        <select
          value={avatar.hairStyle}
          onChange={(e) =>
            setAvatar({
              ...avatar,
              hairStyle: e.target.value as Avatar["hairStyle"],
            })
          }
        >
          <option value="classic">Kiểu gốc</option>
          <option value="short">Tóc ngắn gọn</option>
          <option value="bun">Tóc búi</option>
        </select>
      </label>
      <label>
        Tay áo
        <select
          value={avatar.sleeves}
          onChange={(e) =>
            setAvatar({
              ...avatar,
              sleeves: e.target.value as Avatar["sleeves"],
            })
          }
        >
          <option value="long">Tay dài</option>
          <option value="rolled">Tay lửng</option>
        </select>
      </label>
      <label>
        Màu quần
        <select
          value={avatar.pants}
          onChange={(e) =>
            setAvatar({ ...avatar, pants: Number(e.target.value) })
          }
        >
          {pantsColors.map((c, i) => (
            <option key={c} value={c}>
              {["Đen than", "Xám xanh", "Nâu sẫm"][i]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Phụ kiện
        <select
          value={avatar.accessory}
          onChange={(e) =>
            setAvatar({
              ...avatar,
              accessory: e.target.value as Avatar["accessory"],
            })
          }
        >
          <option value="none">Không</option>
          <option value="bag">Túi vải nhỏ</option>
        </select>
      </label>
      <label>
        Biểu cảm mắt
        <select
          value={avatar.expression}
          onChange={(e) =>
            setAvatar({
              ...avatar,
              expression: e.target.value as Avatar["expression"],
            })
          }
        >
          <option value="neutral">Tự nhiên</option>
          <option value="happy">Mắt cười</option>
          <option value="bright">Tươi vui</option>
        </select>
      </label>
    </>
  );
}
export function AvatarCustomizer({
  avatar,
  setAvatar,
  name,
  setName,
}: {
  avatar: Avatar;
  setAvatar: (a: Avatar) => void;
  name: string;
  setName: (v: string) => void;
}) {
  return (
    <div className="mp-setup">
      <AvatarPreview avatar={avatar} />
      <div>
        <label>
          Tên nhân vật
          <input
            maxLength={24}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Nhân vật
          <select
            value={avatar.gender}
            onChange={(e) =>
              setAvatar({
                ...avatar,
                gender: e.target.value as Avatar["gender"],
              })
            }
          >
            <option value="male">Nam</option>
            <option value="female">Nữ</option>
          </select>
        </label>
        <label>
          Màu áo
          <select
            value={avatar.shirt}
            onChange={(e) =>
              setAvatar({ ...avatar, shirt: Number(e.target.value) })
            }
          >
            {shirtColors.map((c, i) => (
              <option key={c} value={c}>
                {["Nâu đất", "Xanh trầm", "Xanh lam", "Be rêu"][i]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Màu tóc
          <select
            value={avatar.hair}
            onChange={(e) =>
              setAvatar({ ...avatar, hair: Number(e.target.value) })
            }
          >
            {hairColors.map((c, i) => (
              <option key={c} value={c}>
                {["Đen", "Nâu", "Nâu xám"][i]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={avatar.headscarf}
            onChange={(e) =>
              setAvatar({ ...avatar, headscarf: e.target.checked })
            }
          />{" "}
          Khăn đầu
        </label>
        <label>
          <input
            type="checkbox"
            checked={avatar.longTunic}
            onChange={(e) =>
              setAvatar({ ...avatar, longTunic: e.target.checked })
            }
          />{" "}
          Vạt áo dài hơn
        </label>
        <AvatarExtras avatar={avatar} setAvatar={setAvatar} />
      </div>
    </div>
  );
}
