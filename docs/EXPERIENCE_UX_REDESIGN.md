# UX trải nghiệm — 29/11/2026

## Thay đổi

- Hai card Chơi ngay / Chơi với bạn bè thay khung trống. Luồng chung: tutorial → nhân vật → chọn map (solo) hoặc tạo/tham gia phòng. ID mời ở state độc lập, không reset khi chuyển bước; reconnect không đi lại tutorial.
- Tutorial 4 bước chỉ nói nhận bài, nghe hô thai, báo trúng/nhận cờ, Tới/nhận thưởng. Dùng ảnh quân bài gốc ở bước nhận bài; các bước còn lại dùng biểu tượng sơ đồ nhạc/cờ/thưởng, không giả là ảnh khảo sát. Giữ điều kiện đủ ba quân của mô phỏng, không sửa engine hoặc xác nhận luật chung mọi địa phương.
- Creator chia bốn nhóm. Preview lớn, kéo xoay, reset góc, mặc định idle; vẫy chào do người dùng chọn. Một renderer tồn tại trong vòng đời preview, cập nhật rig theo preset, giải phóng RAF/material/renderer/context khi rời bước. Màu và phụ kiện tiếp tục đi qua preset thật.
- Menu HUD chứa luật chơi, điều khiển, camera, toàn màn hình, settings, phụ đề và ba cỡ chữ. Rời trải nghiệm solo có xác nhận trong menu. Không còn nút chuyển chế độ dưới game. Điều khiển bàn phím thật/mobile giữ nguyên; bỏ cụm keycaps hướng di chuyển thường trực desktop và hàng nhãn phím ngoài game.
- Popup thống kê và nút mở không còn gắn vào App. Public trackExperience dừng trước mọi request, kể cả thiết bị có consent cũ và server bật analytics. API/dashboard, chức năng rút đồng ý, dữ liệu cũ và nhật ký bảo mật không bị xóa. Muốn thu thập lại phải review và đổi code/cơ chế consent rõ ràng, không chỉ bật env.
- Logo loading giữ nguyên asset; thu gọn cụm trung tâm, nền/họa tiết hiện có tiếp tục dùng, không thêm timer hoặc làm yếu maintenance gate.
- Card truyền thông bỏ lớp ảnh nền blur tải trùng, lazy/decode async, khung có tỷ lệ cố định, placeholder/fade/fallback. Source cho thấy cloud backend không có endpoint proxy-image; bỏ request fallback vào route này để ảnh lỗi chuyển sang cover có sẵn. Không sửa ảnh gốc, không thêm thumbnail AI. Chưa đo CDN production/cache hit hoặc thời gian cải thiện; không tuyên bố số liệu.
- Chuẩn hóa nhãn thương hiệu ở App/footer/home/social và HTML title. Không ghi đè nội dung đã lưu trong CMS.

## Kiểm tra

- Node.js 22: typecheck, production build, 167 tests. Bao gồm regression Node ESM native nạp backend và ba endpoint fixture, bảo toàn hotfix JSON.
- Browser local: hai card; bỏ qua tutorial để vào creator; nhập tên; vào bước chọn map rồi scene Hội An; mở menu; tắt phụ đề; chọn cỡ lớn; xem lại 1/4 → 4/4 và đóng về scene.
- Creator được đo DOM ở 1920, 1366, 1024, 768, 430, 390, 375, 320px: scrollWidth không vượt innerWidth, đúng một canvas. Đã chụp quan sát desktop và mobile. Sau quan sát, bỏ sticky action trên mobile và bỏ cuộn panel lồng nhau để tránh che form.
- HUD Hội An đã quan sát desktop, đo ở mobile; không suy rộng thành PASS mọi tổ hợp. Trang preview QA tạm đã xóa, không upload, không làm đường truy cập production bỏ maintenance.

## Chưa kiểm chứng

- Bàn phím điện thoại thật, touch joystick trên thiết bị, xoay màn hình, toàn bộ trạng thái quân bài/phụ đề/voice cùng lúc tại mỗi breakpoint.
- Voice LiveKit thật và hai client online, chụp photobooth hoàn chỉnh trên cả hai map, phụ đề đã duyệt phát trong ván có tài nguyên thật, CDN ảnh production và Vercel sau upload.
- Local Vite không có API nên trang đầy đủ giữ màn hình lỗi kết nối có thương hiệu. Kiểm tra scene thực hiện qua harness local độc lập; không đổi hoặc bỏ gate production. Không dùng Supabase production cho QA.

## Triển khai

Không package/env/SQL mới, không sửa backend, ảnh/audio, multiplayer protocol hoặc upload manifest runtime backend. Upload đúng danh sách đầu UPLOAD_TO_GITHUB.md. Không cần upload lại JSON/engine từ hotfix nếu đã cập nhật. Rollback đồng bộ những frontend thay đổi bằng bản sao trước khi upload; không rollback dữ liệu. Sau khi quản trị viên triển khai, kiểm tra các trạng thái chưa kiểm chứng ở trên và runtime logs. Build còn cảnh báo chunk lớn hiện hữu. Không có số liệu FPS/performance production được đo mới.
