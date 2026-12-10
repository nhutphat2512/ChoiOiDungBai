# GITHUB_UPLOAD_FINAL_12 — LIGHT / DARK CHO KHU VỰC TRẢI NGHIỆM

4 file: **1 CREATE / 3 REPLACE / 0 DELETE**. Gói riêng cho thay đổi theme ngày 10/12/2026; không gộp các đợt fix trước.

| Thao tác | Đường dẫn từ gốc repository |
|---|---|
| REPLACE | `src/App.tsx` |
| REPLACE | `src/multiplayer/multiplayer.css` |
| REPLACE | `UPLOAD_TO_GITHUB.md` |
| CREATE | `docs/FINAL_12_EXPERIENCE_THEME_2026-12-10.md` |

Light mode dùng nền kem, chữ xanh và nút xanh; dark mode giữ nền xanh trầm, chữ kem và nút vàng. Áp dụng cho khu vực giới thiệu trải nghiệm, chọn cách chơi, hướng dẫn, tạo nhân vật và nhập mã truy cập. Sử dụng html.dark hiện có; không đổi logic game hoặc WebGL.

Đã đối chiếu main tại commit 7fafa899a419c1801084e00de6f51cf2b6055b2b: hai file runtime trước sửa khớp byte. Upload các file trên đúng cấu trúc; không cần upload lại các gói cũ nếu đã áp dụng. Đây không phải bản source đầy đủ.

Typecheck PASS; build PASS (cảnh báo chunk lớn/bundler timing); 276/276 tests PASS. Chưa kiểm tra ảnh render desktop/mobile do công cụ browser không khởi động được; chưa kiểm chứng Production.

SHA-256 đã đối chiếu source/copy trong ../GITHUB_UPLOAD_FINAL_12_AUDIT.json. Không env, secret, node_modules, dist, SQL hoặc dependency mới. Không push/deploy.
