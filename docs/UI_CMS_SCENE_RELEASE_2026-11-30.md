# Bàn giao UI, CMS cập nhật và không gian Bài Chòi — 30/11/2026

## Source và phạm vi
Đối chiếu ZIP GitHub main commit `8c342733869f38e8922da511003569ab70330ffe` tải đọc từ repository. Không push, deploy, sửa biến môi trường, SQL hay Supabase Production. Không thêm dependency; package.json và pnpm-lock.yaml giữ nguyên.

## Thay đổi
- Hai thẻ vào hội gọn hơn, SVG người/nhóm; giữ flow tutorial và tạo nhân vật.
- Popup nhận thẻ rút gọn; vẫn khóa bắt đầu nếu tài nguyên chưa sẵn sàng.
- Menu SVG, phụ đề chưa có bản xác nhận dùng nút disabled, không checkbox giả. Rời chỗ và nút khám phá ẩn khi panel mở. Escape đóng panel trước fullscreen. Sửa vùng toolbar trong suốt chặn click danh sách multiplayer bằng pointer-events.
- CMS Quản lý cập nhật có nháp, xem trước, xuất bản, ẩn, ghim, sửa và xác nhận xóa. Public chỉ nhận published; bỏ lịch sử/version giả. Text hiển thị dạng text, không HTML.
- Backend GET /api/updates và CRUD /api/admin/updates dùng jsonDocuments hiện có, key website-updates-v1, revision/CAS. Giữ quyền module content: view/create/edit/delete/publish; chỉnh record đã public hoặc ghim cần publish. Không thêm bảng/migration. Test dùng kho tạm; chưa kiểm chứng ghi CloudStore Production.
- Mỗi map 9 cờ hội có cán/giá, dùng chung geometry/material/texture theo scene. Xóa khối cờ đỏ placeholder, giữ bảng sân khấu và vật thể gameplay.
- Pose ngồi xếp bằng giải theo chiều dài chân; đế giày phẳng, đầu gối/cạp nối kín, pelvis tiếp sàn; dùng chung rig local/NPC/remote, không dịch Y tùy nhân vật.
- Trống thùng có da, vành, giá và dùi nghỉ; nhị có bầu/cần/hai dây/cung/giá. Bỏ chiêng mặc định khỏi cảnh thiếu đối chiếu. Đây là mô hình minh họa đã nghiên cứu, chưa phải phục dựng được nghệ nhân địa phương duyệt. Xem BAI_CHOI_CULTURAL_ASSET_AUDIT.md.

## Kiểm thử
Node.js 22: npm run typecheck, npm run build, npm test đều PASS; 199/199 tests, 0 fail. Có regression Node ESM backend, API cập nhật auth/quyền/revision/persistence/draft, cờ 9+9/shared resource, pose giới tính/tỉ lệ/anchor, menu/flow. Build còn cảnh báo chunk lớn; không tuyên bố bundle giảm.

## Trình duyệt và bằng chứng
Ảnh WebGL gốc ở ../CHOIOI_VISUAL_QA_20261130 (thư mục Downloads, ngoài source), gồm QA_hoi_an_18_views.png và QA_binh_dinh_18_views.png: chính diện/ngang từng chòi, cùng ảnh ngồi chiếu và nhạc cụ. Scene review dựng bằng HoiAnWorld/ConceptPlayerRig thật, không thay thế kiểm thử multiplayer thực.
- Flow solo, tutorial 4 bước, creator, cả map, nhận thẻ, menu và pending captions đã mở kiểm tra.
- Mobile viewport 390×844 kiểm tra menu/flow cả hai map. Không chứng nhận mọi thiết bị vật lý.
- Hai client localhost/127.0.0.1 độc lập vào phòng Bình Định, 2 người + 1 bot, ready/start, nhận 3 thẻ, phát lượt hô chung; host audio ended 67.5s, chờ cả phòng. Giữ cơ chế bot tùy chọn hiện tại, không sửa protocol trong đợt UI này.
- CMS kho tạm: tạo nháp, tải lại, xuất bản, xem trước, ẩn; test API bao gồm xóa và quyền. Không tạo thông báo giả vào source/production.
- WebGL counters theo góc: Hội An front 468 calls/42114 triangles; side 703/93552. Bình Định side 518/64690. Phụ thuộc frustum và asset đã tải, không dùng so sánh hiệu năng trước/sau. Cờ tăng một mesh/hut so placeholder; hỗ trợ đã gộp geometry, vải dùng chung.
- Sau dispose cảnh kiểm tra: geometry 0, texture 1 còn nội bộ renderer; renderer.dispose khi thoát fixture. Không tuyên bố toàn bộ GPU texture bằng 0.

## Giới hạn còn lại
Chưa kiểm chứng voice LiveKit qua Internet, micro vật lý, reconnect nhiều thiết bị, trận online đủ 9 người ở cả hai map, native fullscreen trên mọi trình duyệt, hiệu năng mobile vật lý hoặc CloudStore Production. Không có phụ đề audio xác nhận mới trong đợt này. Nhạc cụ/cờ cần đối chiếu nghệ nhân theo địa phương trước khi gọi là phục dựng chính xác. Ảnh trước chỉnh sửa là ảnh người dùng cung cấp, không phải benchmark chụp tự động trước/sau.

## Sau khi upload
Upload đúng CREATE/REPLACE trong UPLOAD_TO_GITHUB.md, giữ đường dẫn/chữ hoa thường và CLOUD_UPLOAD_MANIFEST.json mới. Dùng cấu hình Vercel hiện có; không cần biến môi trường hay SQL mới cho updates. Sau deploy, kiểm tra health/site-content/site-operations, public updates chỉ published, đăng nhập các vai trò và CRUD một bản nháp, cùng solo/online/voice trên thiết bị thật. Không công bố bản cập nhật trước khi deployment Ready và kiểm tra runtime.
