import React, { useEffect, useState } from "react";
import {
  analyticsChoice,
  analyticsConfigured,
  chooseAnalytics,
  trackExperience,
} from "./analytics.ts";
export function PrivacyChoice() {
  const [open, setOpen] = useState(false),
    [allowed, setAllowed] = useState(false),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    setAllowed(analyticsChoice());
    void analyticsConfigured().then(() => trackExperience("page_view"));
  }, []);
  return (
    <div className="experience-privacy">
      <button onClick={() => setOpen(!open)}>Quyền riêng tư & thống kê</button>
      {open && (
        <section aria-label="Lựa chọn thống kê">
          <h2>Thống kê trải nghiệm tùy chọn</h2>
          <p>
            Đơn vị vận hành: dự án Chòi Ơi Đúng Bài. Bạn có thể liên hệ qua
            thông tin chính thức ở cuối trang.
          </p>
          <p>
            Chỉ gửi khi bạn đồng ý: loại thao tác, bản đồ và mã trình
            duyệt/phiên ngẫu nhiên. Không gửi tên, tài khoản Admin, cookie hoặc
            nội dung voice. Dữ liệu dùng để cải thiện website, lưu tối đa 90
            ngày trong kho máy chủ của dự án.
          </p>
          <p>
            Số trình duyệt ước tính không phải số người tuyệt đối. Có thể rút
            đồng ý tại đây; bộ đếm tổng hợp không gắn định danh được giữ lại.
          </p>
          <strong>
            Hiện tại: {allowed ? "Đã đồng ý" : "Không gửi thống kê"}
          </strong>
          <div>
            <button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await chooseAnalytics(true);
                  setAllowed(true);
                  setMessage("Đã lưu lựa chọn.");
                  void trackExperience("page_view");
                } catch (e) {
                  setMessage((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Đồng ý thống kê
            </button>
            <button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await chooseAnalytics(false);
                  setMessage("Đã rút đồng ý và dừng gửi thống kê.");
                } catch (e) {
                  setMessage((e as Error).message);
                } finally {
                  setAllowed(false);
                  setBusy(false);
                }
              }}
            >
              Từ chối / rút đồng ý
            </button>
            <button onClick={() => setOpen(false)}>Đóng</button>
          </div>
          {message && <p role="status">{message}</p>}
        </section>
      )}
    </div>
  );
}
