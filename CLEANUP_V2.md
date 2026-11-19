# ChoiOiDungBai_V2 — Dọn dẹp tài nguyên

Nguồn: baichoi_hai_mode_ban_code_v1 (1).zip
Chỉ dọn file không cần thiết, không chỉnh sửa logic, website, game, Admin hoặc dữ liệu CMS.

## Đã xóa
- 14 ảnh chụp giao diện ở thư mục gốc (không phải tài nguyên web):
  - `admin_login.png`
  - `admin_dashboard.png`
  - `home_fresh.png`
  - `chuyen_nha_choi_perfect.png`
  - `home_after_restart.png`
  - `mobile_home.png`
  - `social_live.png`
  - `social_hub.png`
  - `social_after_reload.png`
  - `social_hub_latest.png`
  - `chuyen_nha_choi_scrolled.png`
  - `social_hub_screenshot.png`
  - `chuyen_nha_choi_fresh.png`
  - `home_desktop.png`
- 72 ảnh/tệp tạm trong `.aistudio/artifacts/brain/.../.tempmediaStorage/`.
- `public/assets/Logo.png`: bản sao byte-for-byte của `public/assets/aistudio/1_e5ff9299.png`, không có tham chiếu trực tiếp đến `/assets/Logo.png` trong source.

## Giữ lại có chủ đích
- `public/Logo.png`: đang được source sử dụng qua đường dẫn `/Logo.png`.
- Toàn bộ các ảnh, âm thanh và asset dưới `public/assets/aistudio/`: nhiều file được source/CMS tham chiếu; một số có thể được gọi từ dữ liệu quản trị ngoài ZIP. Không tự xóa khi chưa có bằng chứng an toàn.
- Toàn bộ source code, cấu hình, tài liệu, dữ liệu game và quản trị.

## Lưu ý
- Đây là bản dọn tài nguyên, không phải bản thêm tính năng. Chưa thực hiện thử nghiệm trình duyệt.
- Nếu cần giữ ảnh lịch sử làm việc với AI Studio, hãy lưu ZIP V1 làm bản lưu trữ.
- File này thay thế báo cáo cũ, có thể dùng để theo dõi thay đổi ở các phiên bản sau.