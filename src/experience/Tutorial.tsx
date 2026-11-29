import React, { useState, useRef, useEffect } from "react";
import { useDialogFocus } from "../utils/useDialogFocus.ts";
import { trackExperience } from "./analytics.ts";
export const tutorialSteps = [
  {
    title: "Chọn chế độ và nhân vật",
    text: "Chơi một mình không cần tài khoản. Chơi cùng bạn bè dùng phòng riêng bằng link; mỗi phòng có 9 vị trí gồm người thật và bot. Tên và trang phục của bạn khác vai trò Anh Hiệu/Chị Hiệu.",
  },
  {
    title: "Nhận thẻ gồm ba quân",
    text: "Trong mô phỏng nhập môn, bạn được cấp ba quân liên kết từ thư viện đã xuất bản. Xem hình và tên trên thẻ. Bình Định dùng thẻ lớn có liên kết ba quân; Hội An có thể dùng bộ ghép ba quân nếu tư liệu thẻ lớn chưa đủ.",
  },
  {
    title: "Lắng nghe người Hiệu",
    text: "Anh Hiệu hoặc Chị Hiệu rút quân và hô câu thai. Hãy nghe hết bản thu rồi đối chiếu quân được gọi với thẻ của mình. Phụ đề chỉ xuất hiện khi có bản đã kiểm chứng đúng phiên bản audio.",
  },
  {
    title: "Đối chiếu rồi báo trúng",
    text: "Nếu quân vừa gọi có trong thẻ và chưa nhận cờ, dùng Báo trúng. Nếu không có, tiếp tục lắng nghe. Trong phòng online, server kiểm tra quân; người chơi không thể tự cấp cờ.",
  },
  {
    title: "Quan sát cờ",
    text: "Mỗi quân phù hợp được ghi nhận một lần. Theo dõi số cờ trên thẻ và nhân vật. Trong online, bạn có cửa sổ báo trúng sau khi nghe; bot được xử lý cùng nguồn trạng thái server.",
  },
  {
    title: "Đủ ba cờ và kết thúc",
    text: "Mô phỏng xác định đủ ba quân đã trúng là điều kiện Tới. Chờ hệ thống chốt người thắng, xem phần thưởng minh họa rồi chọn ván mới. Cách tổ chức, thứ tự ưu tiên và phần thưởng ở hội thật cần đối chiếu tư liệu địa phương; hướng dẫn này không khẳng định là luật chung cho mọi hội.",
  },
] as const;
export function Tutorial({
  mode = "single",
  onOpenChange,
  autoStart = false,
}: {
  mode?: "single" | "multiplayer";
  onOpenChange?: (open: boolean) => void;
  autoStart?: boolean;
}) {
  const [open, setOpen] = useState(false),
    [step, setStep] = useState(0),
    [tab, setTab] = useState<"rules" | "controls">("rules");
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!autoStart) return;
    try {
      if (localStorage.getItem("choioi.tutorial.seen.v1")) return;
    } catch {}
    setOpen(true);
    onOpenChange?.(true);
    void trackExperience("tutorial_open", { mode });
  }, [autoStart]);
  const close = () => {
    try {
      localStorage.setItem("choioi.tutorial.seen.v1", "1");
    } catch {}
    setOpen(false);
    onOpenChange?.(false);
  };
  useDialogFocus(open, root, close);
  return (
    <div className="experience-tutorial">
      <button
        onClick={() => {
          setOpen(true);
          onOpenChange?.(true);
          setStep(0);
          void trackExperience("tutorial_open", { mode });
        }}
      >
        Hướng dẫn luật chơi
      </button>
      {open && (
        <div
          className="experience-modal"
          ref={root}
          role="dialog"
          aria-modal="true"
          aria-label="Hướng dẫn Bài Chòi"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              close();
            }
          }}
        >
          <section>
            <div className="experience-row">
              <button onClick={() => setTab("rules")}>
                Luật trong mô phỏng
              </button>
              <button onClick={() => setTab("controls")}>Thao tác</button>
              <button onClick={() => close()}>Bỏ qua / đóng</button>
            </div>
            {tab === "rules" ? (
              <>
                <p>
                  Bước {step + 1}/{tutorialSteps.length}
                </p>
                <h2>{tutorialSteps[step].title}</h2>
                <p>{tutorialSteps[step].text}</p>
                <p>
                  Hai map giữ bố cục riêng: Hội An có khu chiếu khán giả, Bình
                  Định là sân hội với chòi; hoạt động thả hoa đăng chỉ ở Hội An.
                </p>
                <div className="experience-row">
                  <button
                    disabled={step === 0}
                    onClick={() => setStep(step - 1)}
                  >
                    Quay lại
                  </button>
                  {step < tutorialSteps.length - 1 ? (
                    <button onClick={() => setStep(step + 1)}>Tiếp tục</button>
                  ) : (
                    <button onClick={() => close()}>Đã hiểu</button>
                  )}
                </div>
              </>
            ) : (
              <>
                <h2>Thao tác nhân vật</h2>
                <p>
                  WASD hoặc cần chạm: đi. Shift: chạy. Space: nhảy. Kéo cảnh để
                  nhìn, C: đổi camera, R: đưa camera về sau nhân vật. F: ngồi
                  theo vị trí tương tác; E: tương tác, P: chụp ảnh.
                </p>
                <p>
                  Online: chọn Sẵn sàng trong bảng phòng, chủ phòng bắt đầu ván.
                  Hai nút Micro và Bật/Tắt nghe voice độc lập; microphone mặc
                  định tắt. Di chuyển không cần bật voice.
                </p>
                <p>
                  Hướng dẫn không rút quân, sửa thẻ hoặc thay đổi bất kỳ trạng
                  thái của ván đang chơi.
                </p>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
