# UPLOAD DUY NHẤT — SỬA QUẢN LÝ CẬP NHẬT + GIỮ PRIVACY/NAMEPLATE

Chốt 01/12/2026. GitHub main đã đọc lại trực tiếp trong phiên GitHub đăng nhập và vẫn ở **54ff6487428bcab12d4f6766b33943c60696ba5b**. Đối chiếu byte với ZIP `ChoiOiDungBai-main (3).zip` có comment commit trùng khớp; không cộng máy móc các danh sách cũ.

**23 file: 6 CREATE, 17 REPLACE, 0 DELETE.** Gói kết hợp giữ đủ 13 file privacy/nameplate chưa có trên main, dùng phiên bản mới nhất của mỗi file V2. Script QA và tài liệu bàn giao được cập nhật tiếp; không có file trùng.

| Thao tác | Đường dẫn đầy đủ từ gốc repository | Nhóm |
|---|---|---|
| REPLACE | `UPLOAD_TO_GITHUB.md` | Tài liệu |
| REPLACE | `docs/ANALYTICS_MEASUREMENT_AND_ROLLOUT.md` | Tài liệu |
| REPLACE | `docs/MULTIPLAYER_TRIAL_ACCESS_AND_QA.md` | Tài liệu |
| CREATE | `docs/WEBSITE_UPDATES_FIX_AND_VERIFICATION.md` | Tài liệu |
| REPLACE | `scripts/preview-multiplayer-local.ts` | QA local |
| REPLACE | `server/adminAccounts.ts` | Runtime/backend |
| REPLACE | `server/cloudStore.ts` | Runtime/backend |
| REPLACE | `server/websiteUpdates.ts` | Runtime/backend |
| CREATE | `server/websiteUpdatesAuth.test.ts` | Tests |
| CREATE | `server/websiteUpdatesCloud.test.ts` | Tests |
| REPLACE | `src/App.tsx` | Runtime/frontend |
| REPLACE | `src/components/Footer.tsx` | Runtime/frontend |
| REPLACE | `src/components/simulator/BaiChoiSimulator.tsx` | Runtime/frontend |
| CREATE | `src/components/simulator/nameplate.test.ts` | Tests |
| REPLACE | `src/components/views/AdminView.tsx` | Runtime/frontend |
| REPLACE | `src/components/views/WebsiteUpdatesPanel.tsx` | Runtime/frontend |
| REPLACE | `src/experience/PrivacyChoice.tsx` | Runtime/frontend |
| REPLACE | `src/experience/experience.css` | Runtime/frontend |
| REPLACE | `src/multiplayer/OnlineWorld.ts` | Runtime/frontend |
| REPLACE | `src/multiplayer/nameplate.ts` | Runtime/frontend |
| REPLACE | `src/utils/privacyAnalytics.test.ts` | Tests |
| CREATE | `src/utils/websiteUpdatesClient.ts` | Runtime/frontend |
| CREATE | `src/utils/websiteUpdatesPanel.test.ts` | Tests |

## Lỗi gốc và bản sửa
Middleware requiredPermissions thiếu endpoint cập nhật nên requireAdmin trả 403 ngay cả session Super Admin. Regression đã tái hiện đúng response trước sửa, sau sửa dùng đăng nhập/session thật vượt qua toàn bộ vòng đời cập nhật. Allowlist đã bổ sung GET/PUT/DELETE với quyền content tương ứng; kiểm tra publish/delete/origin/revision ở backend vẫn giữ nguyên. Không cấp thêm vai trò hoặc mở ghi cho khách.

CloudStore dùng nguyên khóa website-updates-v1 trong app_documents. CAS chuyển sang revision predicate ngắn để nội dung dài không vượt URI. Lỗi storage 403 được phân biệt với quyền tài khoản, phản hồi 503; document sai cấu trúc báo lỗi. UI phân biệt tải/error/empty, 401 yêu cầu đăng nhập lại, không báo danh sách trống khi API lỗi. Công khai chỉ thấy published.

Chi tiết bằng chứng, quyền, storage, test và checklist người vận hành: docs/WEBSITE_UPDATES_FIX_AND_VERIFICATION.md.

## Bảo toàn đợt privacy/nameplate
Giữ trang /quyen-rieng-tu qua liên kết nhỏ ở Footer, không nút nổi/popup; consent/thu hồi và guard analytics giữ nguyên, không bật ANALYTICS_PRIVACY_REVIEWED. Nameplate chỉ chữ nhỏ không box, ổn định theo camera, hai map và self/remote. SHA của 12/13 file gói trước không đổi trước đóng gói; chỉ script QA local bổ sung đăng nhập thật. Tài liệu upload này được viết lại. Không đổi gameplay, voice, mã multiplayer 6 số, Excel/CSV, ảnh quân bài hoặc nội dung chính sách bằng source cũ.

## Typecheck
Node.js 22.23.5: npm run typecheck PASS.

## Production build
npm run build PASS; còn cảnh báo chunk >500 kB vốn có. Hotfix JSON ESM Node 22 và manifest runtime giữ nguyên.

## Tests
npm test **241/241 PASS**, 0 fail/skip. Có kiểm thử auth thật trước/sau fix, role/guest/401/403, storage 403/503, restart và persistence, CAS nội dung dài, công bố/ẩn/xóa và lỗi UI. Regression Node ESM, multiplayer, voice, analytics consent, privacy/nameplate và Excel/CSV cũ đều đạt.

## Browser và giới hạn xác minh
Browser localhost thật đã kiểm tra đăng nhập → tạo/lưu nháp → reload → logout/login → công bố → trang khách thấy → ẩn → trang khách không thấy; logout ở tab khác rồi reload nhận đúng 401 và nút đăng nhập lại, không báo danh sách rỗng sai. Dữ liệu QA local lưu trên ổ đĩa và còn sau restart. CloudStore HTTP được kiểm thử qua adapter PostgREST local, không phải Supabase hosted. Delete và các vai trò khác đã kiểm bằng HTTP tests, chưa đầy đủ browser/mobile vật lý.

Chưa xác minh role/session thật trên Vercel hay thực hiện ghi Supabase Production. Không tuyên bố Production đã sửa xong. Giới hạn voice Internet, các đợt gameplay/QA trước vẫn ghi trong docs/MULTIPLAYER_TRIAL_ACCESS_AND_QA.md; không coi lượt sửa cập nhật là kiểm tra lại toàn bộ game trên thiết bị thật.

## Dependency và triển khai
Không dependency mới; package.json và pnpm-lock.yaml khớp main, không upload lại. Không file DELETE. Không cần migration/env mới cho lỗi allowlist. Không SQL, không đổi RLS hoặc mở quyền anon/authenticated. Vercel vẫn dùng app_documents và service-role ở backend theo cấu hình cũ.

Người vận hành tự upload bảng trên rồi triển khai. Sau đó đăng nhập lại, kiểm GET /api/admin/session và /api/admin/updates; tạo nháp, refresh, logout/login, công bố và ẩn kiểm bằng cửa sổ khách. Nếu storage còn 503, kiểm Runtime Logs và cấu hình backend/grants hiện có theo tài liệu xác minh; không tự nâng vai trò hoặc tắt RLS. Kiểm cả /quyen-rieng-tu và nameplate sau deploy. Task này không push, deploy, đổi env hay sửa dữ liệu Production.

## Gói và SHA-256
../GITHUB_UPLOAD_FINAL chứa đúng các file trong bảng và cây thư mục repository. ../GITHUB_UPLOAD_FINAL_AUDIT.json ghi SHA-256 source, bản sao và baseline. Mỗi file copy phải trùng source; gói cũ được backup trước khi thay. Không chứa .env, credentials, QA_LOGIN.json, node_modules, dist, dữ liệu riêng hoặc secret test. Không tự xóa file chỉ có trên GitHub. Các template Docker/Render/README ngoài phạm vi giữ nguyên ngoài gói.
