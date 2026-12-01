# UPLOAD DUY NHẤT — ĐẾM LƯỢT TỰ ĐỘNG VÀ TỐI ƯU HIỆU NĂNG

Chốt 01/12/2026. Đã đọc GitHub main và tải ZIP `ChoiOiDungBai-main (5).zip`, comment commit **2a9f5eaee858e6e50a5376643660c9c5e845ee57** khớp. Đối chiếu byte toàn bộ phạm vi source, chỉ đóng gói file còn khác main; không cộng lại các gói bàn giao cũ.

**20 file: 1 CREATE, 19 REPLACE, 0 DELETE.** Dùng phiên bản mới nhất của mỗi file trong V2.

| Thao tác | Đường dẫn đầy đủ từ gốc repository | Nhóm |
|---|---|---|
| REPLACE | `UPLOAD_TO_GITHUB.md` | Tài liệu |
| CREATE | `docs/AGGREGATE_TRAFFIC_AND_PERFORMANCE.md` | Tài liệu |
| REPLACE | `docs/ANALYTICS_MEASUREMENT_AND_ROLLOUT.md` | Tài liệu |
| REPLACE | `docs/PRIVACY_POLICY_REVIEW_2026-12-01.md` | Tài liệu |
| REPLACE | `server/cloudApp.ts` | Runtime/backend |
| REPLACE | `server/experienceApi.test.ts` | Tests |
| REPLACE | `server/experienceApi.ts` | Runtime/backend |
| REPLACE | `server/websiteUpdatesCloud.test.ts` | Tests |
| REPLACE | `src/App.tsx` | Runtime/frontend |
| REPLACE | `src/components/SiteOperations.tsx` | Runtime/frontend |
| REPLACE | `src/components/views/ExperienceAnalytics.tsx` | Runtime/frontend |
| REPLACE | `src/context/AppContext.tsx` | Runtime/frontend |
| REPLACE | `src/experience/PrivacyChoice.tsx` | Runtime/frontend |
| REPLACE | `src/experience/analytics.ts` | Runtime/frontend |
| REPLACE | `src/experience/analyticsReport.ts` | Runtime/frontend |
| REPLACE | `src/lib/firebase.ts` | Runtime/frontend |
| REPLACE | `src/utils/adminCms.test.ts` | Tests |
| REPLACE | `src/utils/analyticsReport.test.ts` | Tests |
| REPLACE | `src/utils/experience.test.ts` | Tests |
| REPLACE | `src/utils/privacyAnalytics.test.ts` | Tests |

## Thống kê chạy tự động
Thêm kênh đếm tổng hợp theo ngày/sự kiện/map/mode, không gắn identifier, không popup/banner/nút nổi hoặc buộc bấm Đồng ý. Body chỉ gồm số đếm theo allowlist; không tên/IP/URL/link phòng/browser ID/session ID, không hàng đợi bền vững hoặc lịch sử từng người. DNT/GPC được tôn trọng. Không đổi các cờ cho phép thống kê có định danh cũ; đã bỏ hoàn toàn khung lựa chọn/nút/trạng thái trong trang chính sách. trackExperience không gọi kênh có mã trình duyệt nữa, kể cả có đồng ý cũ. API/hàm rút đồng ý cũ giữ để xử lý yêu cầu dữ liệu trước đây qua email.

Kênh mới mặc định mở trong source trừ AGGREGATE_ANALYTICS_ENABLED=false. GET /api/experience/config có aggregateEnabled; POST /api/experience/aggregate lưu thật vào app_documents với khóa analytics-day:aggregate:YYYY-MM-DD. Admin cần quyền backup.view, đọc scope=aggregate. Dashboard/Excel/CSV dùng counts thật; không hiển thị số người/phiên giả khi không đo. Kho tùy chọn cũ tách biệt, không nhân đôi và không dựng lịch sử trước triển khai.

Bộ đếm best effort, không bảo đảm phát hiện mọi bot hoặc ghi mọi lượt mạng lỗi/đóng ngay; ghi nhận lượt hoạt động, không phải số người hay ván multiplayer duy nhất. Hạ tầng vẫn xử lý kết nối cần thiết; không tuyên bố mọi dữ liệu hạ tầng hoàn toàn ẩn danh hoặc mặc nhiên đủ điều kiện pháp lý. Chính sách Footer đã bổ sung giải thích, các thông tin vận hành còn thiếu vẫn ghi trong báo cáo privacy.

## Hiệu năng
JavaScript entry build giảm khoảng **1.180 kB → 490 kB** (gzip khoảng **353 kB → 152 kB**): khoảng **58% raw / 57% gzip**. Tải Admin và SDK Cloud khi cần; không kéo vào trang khách ngay đầu. Game vẫn lazy theo vùng nhìn. Khách refresh posts/content 60 giây thay vì 15; không gọi sync/status cho khách; tab ẩn ngừng polling. Logo hero được ưu tiên tải.

Public GET site-content/posts thành công có CDN TTL 15 giây, browser phải revalidate. Admin đọc fresh timestamp + no-store. Không cache Admin/session/analytics/bảo trì/lỗi; không nới guard bảo trì. Cache HIT và tốc độ thực tế cần đo sau deploy; không coi giảm bytes JS là giảm tương ứng mọi thời gian tải. SDK/Admin/3D/Excel vẫn tải khi sử dụng, còn chunk lớn trong build.

## Typecheck
Node.js 22.23.5: npm run typecheck PASS.

## Production build
npm run build PASS. Vẫn cảnh báo chunk >500 kB cho các chunk SDK/3D/Excel tải khi cần. Không mất hotfix JSON ESM, regression native Node runtime đạt.

## Tests
npm test **246/246 PASS**, 0 fail/skip. Kiểm aggregate khi optional vẫn tắt, schema không identifier, batch/dedupe/DNT, quyền đọc Admin, chống trường lạ/gói lớn/cross-origin, ghi đồng thời; CloudStore HTTP qua adapter local/file tồn tại sau restart, CAS và header cache/fresh/private. Workbook thật đủ 3 sheet và bỏ chỉ số người/phiên không đo; các kiểm thử auth/updates/PIN/voice/privacy/gameplay cũ đều đạt. Bộ kiểm dependency closure nay theo được cả dynamic import và vẫn kiểm đúng casing/file tồn tại.

## Browser thật và giới hạn
Local browser: vào trang khách không bấm đồng ý → báo cáo 1 lượt; reload → báo cáo 2 lượt, biểu đồ/KPI/Excel/CSV khả dụng. Admin lazy mở được với sidebar/nội dung sau session fixture thật. Không kết nối tài khoản Cloud Production. QA dùng file tạm, không hosted Supabase. Chưa xác minh số liệu Production, CDN HIT, LCP/INP trên điện thoại vật lý hoặc retest toàn bộ voice/game Internet trong lượt này.

## Dependency, database và việc sau upload
Không dependency mới; package.json/pnpm-lock.yaml không đổi. Không runtime file mới cần thêm manifest closure; các module mới đều ở file runtime sẵn có. Không cần schema/migration mới; cleanup analytics hiện có khớp prefix mới, người vận hành phải bảo đảm lịch dọn theo cấu hình đã có. Không chạy SQL/đổi env/push/deploy/sửa dữ liệu Production trong task.

Sau khi tự upload/triển khai: kiểm aggregateEnabled=true, mở trang bằng trình duyệt thường không bật DNT/GPC, chờ hơn 2 giây, vào Admin → Thống kê trải nghiệm → Hôm nay → Áp dụng. Không cần bật ANALYTICS_PRIVACY_REVIEWED hoặc cờ định danh cũ để đếm tổng hợp. Nếu aggregate bị cờ tạm dừng hoặc storage lỗi, kiểm Runtime Logs/cấu hình backend, không mở RLS cho khách hay đưa service key ra frontend. Chỉ có dữ liệu từ lúc bản mới hoạt động. Đo thêm vùng function/database/cold start và CDN sau deploy trước khi kết luận tốc độ mọi thiết bị.

## Tài liệu, gói và SHA-256
Chi tiết: docs/AGGREGATE_TRAFFIC_AND_PERFORMANCE.md; docs/ANALYTICS_MEASUREMENT_AND_ROLLOUT.md và báo cáo privacy phân biệt rõ hai kênh. ../GITHUB_UPLOAD_FINAL chứa đúng bảng trên, giữ cây thư mục; ../GITHUB_UPLOAD_FINAL_AUDIT.json ghi SHA-256 source/bản sao/baseline. Gói cũ đã backup. Không .env, secret, credentials, QA_LOGIN.json, dữ liệu riêng, node_modules hoặc dist. Không DELETE và không tự xóa file chỉ có trên main.
