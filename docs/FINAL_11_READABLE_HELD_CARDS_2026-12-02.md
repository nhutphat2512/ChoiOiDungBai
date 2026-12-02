# FINAL_11 — Quân cầm tay Bình Định dễ đọc hơn

Ngày 02/12/2026. Gói bổ sung sau FINAL_10; không thay thế các gói trước chưa upload.

## Nguyên nhân và thay đổi

Ảnh gốc quân Bình Định rất hẹp (ví dụ 195 × 1536). Cách fit giữ tỷ lệ khiến mỗi ảnh chỉ rộng khoảng 0,0355 trong cột rộng 0,073, để lại khoảng trống lớn. FINAL_10 đã sửa đúng nguồn ảnh nhưng chưa sửa cách fit này.

HumanoidRig.setHeldCards hiển thị bộ ba trên bảng cầm tay bằng ba cột bằng nhau, mỗi cột 0,073 × 0,28, khoảng cách tâm 0,078. Ảnh hẹp được nới theo chiều ngang để lấp đầy cột; tỷ lệ hiển thị bộ ba vì vậy khác tỷ lệ ảnh gốc. Toàn bộ ảnh và phần tên in trên ảnh được giữ, không crop, không sửa asset. Đặt anisotropy 8 cho texture bộ ba để cải thiện độ rõ khi nhìn nghiêng. Bảng đơn và quân hướng khán giả tiếp tục giữ tỷ lệ gốc. Không phóng lớn bảng hoặc đổi camera gameplay.

Rig dùng chung trong single/multiplayer. Không sửa luật chơi, rút bài, báo trúng, phát cờ, audio, quyền Admin hay analytics.

## Kiểm tra

- npm run typecheck: PASS.
- npm run build: PASS, còn cảnh báo chunk lớn.
- npm test: 276/276 PASS.
- Regression hình học kiểm tra ba cột bằng nhau với ảnh 195 × 1536, UV giữ toàn ảnh, khoảng cách cột và bảng đơn giữ tỷ lệ.
- Browser local: dùng production rig/world và ảnh thật từ API local, đối chiếu góc nhìn từ đầu nhân vật xuống bảng ở Hội An (Giày, Xe, Gối) và Bình Định (Tứ Cẳng, Chín Cu, Chín Gối). Xác nhận bộ ba lấp đầy bảng và không bị cắt ảnh. Viewer QA có nút riêng để lặp lại kiểm tra.
- Không kiểm chứng đợt này trên tablet vật lý hoặc Production; không tuyên bố đã chạy lại toàn ván multiplayer cho thay đổi hiển thị này.

## Bàn giao

5 file: 1 CREATE / 4 REPLACE / 0 DELETE, so với snapshot V2 trước đợt sửa. GITHUB_UPLOAD_FINAL_10 giữ nguyên hash theo audit riêng. GitHub main hiện tại chưa được xác minh (lần truy cập repo riêng trước đó bị từ chối); số lượng trên là so với local, không khẳng định là diff main.

Chỉ upload file trong GITHUB_UPLOAD_FINAL_11 vào đúng đường dẫn sau khi đã áp dụng FINAL_10 và các gói trước cần thiết. Không xóa file khác. Audit SHA-256 đặt cạnh thư mục gói: GITHUB_UPLOAD_FINAL_11_AUDIT.json.

Không push, deploy, chạy SQL hoặc thay đổi môi trường/Production.
