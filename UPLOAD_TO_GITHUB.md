# UPLOAD DUY NHẤT — CHÍNH SÁCH, NÚT LỰA CHỌN VÀ NHÃN BƯỚC

Chốt 01/12/2026. Đối chiếu với bản GitHub main đã xác minh ở lượt trước, commit **76f405b56e61a1e88761658d94b17e10025247e4**; ZIP `ChoiOiDungBai-main (4).zip` có comment trùng commit và được so sánh byte với V2. Không dùng lại baseline 54ff648 hay cộng các gói 13/23 file trước.

**6 file: 1 CREATE, 5 REPLACE, 0 DELETE.** Chỉ phiên bản mới nhất của từng file còn khác main trong bảng dưới. Các hotfix cập nhật, privacy/nameplate trước đây được giữ trong source; file đã khớp main không đóng gói lại.

| Thao tác | Đường dẫn đầy đủ từ gốc repository | Nhóm |
|---|---|---|
| REPLACE | `UPLOAD_TO_GITHUB.md` | Tài liệu |
| CREATE | `docs/PRIVACY_POLICY_REVIEW_2026-12-01.md` | Tài liệu |
| REPLACE | `src/App.tsx` | Runtime/frontend |
| REPLACE | `src/experience/PrivacyChoice.tsx` | Runtime/frontend |
| REPLACE | `src/experience/experience.css` | Runtime/frontend |
| REPLACE | `src/utils/privacyAnalytics.test.ts` | Tests |

## Bổ sung giao diện mới nhất
Nút chỉ còn “Đồng ý” và “Từ chối”. Đồng ý lưu lựa chọn ngay cả khi thống kê chưa hoạt động; hiển thị trạng thái chính xác. Không thay đổi backend hoặc tự bật tracking: analytics guard vẫn chặn gửi khi cấu hình chưa cho phép. Test mới xác nhận lưu đồng ý/từ chối khi config tắt không gửi sự kiện hoặc tạo định danh visitor. Browser local đã kiểm đồng ý → reload giữ lựa chọn → từ chối. Bỏ số trang trí 01/02/03/04 ở thẻ luật chơi, giữ Bước 1–4. App.tsx chỉ đổi phần hiển thị thẻ.

## Nội dung chính sách
Viết lại trang /quyen-rieng-tu theo mục đích đồ án truyền thông, nghiên cứu và giới thiệu văn hóa Bài Chòi. Đúng tiêu đề, phần giới thiệu và 10 mục, email mailto nhấn được. Không tên nhà cung cấp, database, thuật toán, cấu hình hoặc debug trong nội dung cho khách. Nêu trung thực chức năng nhân vật/phòng/voice/photobooth, dữ liệu cần thiết so với thống kê tùy chọn, quyền rút đồng ý và quyền dữ liệu. Không hứa xóa dữ liệu vật lý sau đúng 90 ngày hoặc giấu khả năng kết nối/xử lý ở nước ngoài.

Giữ trang riêng và Footer hiện có; không tạo nút nổi hay popup. CSS chỉ định dạng trang privacy và các nút của trang. Analytics, server, cookie, gameplay, multiplayer PIN, voice, photobooth, Admin, Excel/CSV và hotfix JSON ESM không bị thay đổi trong lượt này; không bật tracking hoặc ANALYTICS_PRIVACY_REVIEWED. Consent version không đổi do không mở rộng mục đích dữ liệu.

## Rà soát pháp luật và thông tin cần hoàn thiện
Đã đối chiếu Luật 91/2025/QH15, Nghị định 356/2025/NĐ-CP và sửa đổi 392/2026/NĐ-CP có hiệu lực 15/11/2026; Luật An ninh mạng 116/2025/QH15 và nguồn liên quan. Không chứng nhận tuân thủ 100%. Nguồn chính thức, phạm vi rà soát và điểm chưa xác minh nằm trong docs/PRIVACY_POLICY_REVIEW_2026-12-01.md.

Cần người vận hành xác nhận danh tính pháp lý chịu trách nhiệm, pháp nhân nhận/xử lý dữ liệu, quốc gia, hợp đồng và hồ sơ xuyên biên giới, lịch dọn/backup/log/email, cấu hình voice thực tế và biện pháp bảo vệ trẻ em. Nếu thông tin bắt buộc phải công khai, bổ sung rõ tại mục 6 hoặc tài liệu liên kết phù hợp sau xác minh; không bỏ vì yêu cầu tránh tên công nghệ. Không dùng trang chính sách mới để tự bật thống kê khi còn thiếu cơ sở hợp pháp. Chưa kiểm tra tài khoản/cấu hình Production, không tự bịa thời hạn hay đơn vị bảo trợ.

## Typecheck
Node.js 22.23.5: npm run typecheck PASS.

## Production build
npm run build PASS; còn cảnh báo chunk >500 kB vốn có.

## Tests
npm test **243/243 PASS**, 0 fail/skip. Regression mới kiểm lưu lựa chọn khi thống kê chưa mở không gửi dữ liệu, cùng đủ 10 mục, đúng định vị đồ án, email, không tên hạ tầng/debug, không hứa ẩn danh/xóa tuyệt đối. Kiểm thử consent/withdraw, không popup, quyền Admin cập nhật, runtime ESM, gameplay/voice, Excel/CSV cũ đều đạt.

## Kiểm tra desktop/mobile
Đã xem browser localhost desktop và viewport 390×844; văn bản dễ đọc, 10 mục phân cấp, không tràn ngang, không dialog/nút nổi; mailto đúng. Nút từ chối/rút đồng ý phản hồi đúng. QA local có analytics mở riêng để kiểm nút, không sửa cấu hình Production. Chưa kiểm điện thoại vật lý và chưa kiểm bản đã deploy.

## Dependency và triển khai
Không dependency mới; package.json và lockfile không đổi, chỉ upload nếu bảng so sánh thực tế có liệt kê. Không migration, SQL, env hay DELETE. Người vận hành tự upload đúng bảng và triển khai; kiểm /quyen-rieng-tu, link Footer và trạng thái lựa chọn thống kê trên môi trường thật. Không tự bật analytics.

## Gói và audit
../GITHUB_UPLOAD_FINAL giữ cấu trúc repository và chỉ chứa bảng trên. ../GITHUB_UPLOAD_FINAL_AUDIT.json ghi SHA-256 source/bản sao/baseline; gói cũ được backup trước khi thay. Không .env, credentials, QA_LOGIN.json, dữ liệu riêng, node_modules hoặc dist. Không push GitHub/deploy Vercel/SQL/đổi Production. File chỉ có trên GitHub không bị tự xóa; template Docker/Render/README ngoài phạm vi không được đóng gói.
