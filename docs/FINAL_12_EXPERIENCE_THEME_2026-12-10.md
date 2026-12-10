# FINAL_12 — Nền trải nghiệm theo light/dark mode

Ngày 10/12/2026. Sửa trực tiếp source V2 hiện tại.

## Thay đổi

Khu vực #simulator trước đây dùng nền xanh tối ngay cả trong light mode. Màn hình chọn cách chơi, hướng dẫn và tạo nhân vật cũng có nền, chữ và nút cố định.

- Light: nền kem đồng bộ website, tiêu đề xanh đậm, mô tả xanh xám, nút xanh và chữ sáng.
- Dark: giữ nền xanh trầm, chữ kem, nút vàng; ô nhập đổi sang nền tối dễ đọc.
- Bảng chọn chế độ, tiến trình hướng dẫn, nền preview nhân vật, tab, trạng thái được chọn, viền, focus và hộp nhập mã truy cập sử dụng biến màu theo html.dark có sẵn.
- CSS kế thừa theme tự động, không thêm state hoặc listener; layout desktop/mobile giữ nguyên.
- Không đổi WebGL world, HUD gameplay, cơ chế chơi, audio, multiplayer, mã truy cập hoặc tracking.

## Kiểm thử

npm run typecheck: PASS.
npm run build: PASS; còn cảnh báo chunk lớn và bundler timing.
npm test: 276/276 PASS.

Đã rà soát selector và source. Chưa kiểm tra trực quan browser/desktop/mobile vì công cụ điều khiển trình duyệt không khởi động được (thiếu helper). Không tuyên bố đã xác nhận ảnh render hoặc Production. Không thêm test phản chiếu CSS cho thay đổi giao diện này.

## GitHub và bàn giao

Đọc GitHub main ngày 10/12/2026: commit 7fafa899a419c1801084e00de6f51cf2b6055b2b. Hai file runtime trước sửa khớp byte với main: src/App.tsx và src/multiplayer/multiplayer.css. UPLOAD_TO_GITHUB.md có sẵn trên main và được thay bằng hướng dẫn gói này; tài liệu FINAL_12 chưa có trên main (404).

Gói GITHUB_UPLOAD_FINAL_12 gồm 4 file: 1 CREATE / 3 REPLACE / 0 DELETE. Hai file runtime là phần triển khai; hai file Markdown là hướng dẫn và báo cáo. Không chứa lại các bản fix trước, không ghi đè gói FINAL cũ. Upload đúng đường dẫn, không xóa file khác.

Audit cạnh thư mục gói có SHA-256 trước sửa, main, source và bản copy. Không push GitHub, deploy, thay đổi môi trường, chạy SQL hoặc ghi Production.
