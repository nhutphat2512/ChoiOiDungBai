# GITHUB_UPLOAD_FINAL_3 — HEADER VÀ THỜI GIAN, ĐỊA ĐIỂM

**5 file: 2 CREATE / 3 REPLACE / 0 DELETE**, so với V2 ngay trước đợt sửa. GitHub main chưa xác minh vì connector trả 404; không khẳng định phân loại theo main mới nhất. Chỉ upload nối tiếp source mới nhất đã có các bản trước.

| Thao tác | Đường dẫn từ gốc repository | Nhóm |
|---|---|---|
| REPLACE | `src/components/Header.tsx` | Runtime |
| REPLACE | `src/App.tsx` | Runtime |
| CREATE | `src/components/FestivalVisits.tsx` | Runtime |
| CREATE | `docs/FINAL_3_HEADER_AND_FESTIVAL_VISITS_2026-12-02.md` | Tài liệu |
| REPLACE | `UPLOAD_TO_GITHUB.md` | Tài liệu |

## Kiểm thử
Typecheck PASS; build PASS (còn cảnh báo chunk lớn). Tests lần đầu 267/268, lỗi 403 ở bài multiplayer 5 người; chạy lại toàn bộ đạt 268/268, không sửa gameplay để che lỗi. Chi tiết và giới hạn trong docs/FINAL_3_HEADER_AND_FESTIVAL_VISITS_2026-12-02.md.

Đã kiểm hai component thật trên browser local desktop 1440×900 và mobile 390×844, sáng/tối; mobile không tràn ngang. Chưa kiểm toàn bộ trang chính với backend hoặc Production. Lịch được ghi là tham khảo, chưa được đơn vị tổ chức xác nhận trực tiếp cho tháng 12/2026.

## Dependency và gói
Không dependency mới; package.json và pnpm-lock.yaml không thay đổi. Không cấu hình, migration hoặc SQL cần chạy. Gói ../GITHUB_UPLOAD_FINAL_3 và audit ../GITHUB_UPLOAD_FINAL_3_AUDIT.json đối chiếu SHA-256. Các gói FINAL, FINAL_1, FINAL_2 giữ nguyên. Không chứa .env, credentials, node_modules, dist hoặc dữ liệu riêng. Không push/deploy/thay Production.
