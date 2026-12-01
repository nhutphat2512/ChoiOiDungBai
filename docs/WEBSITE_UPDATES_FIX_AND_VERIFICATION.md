# Quản lý cập nhật — sửa phân quyền và xác minh

Ngày kiểm tra: 01/12/2026. Source ChoiOiDungBai_V2; GitHub main đối chiếu: `54ff6487428bcab12d4f6766b33943c60696ba5b`.

## Nguyên nhân đã chứng minh

Luồng production: `api/index.ts` → `createCloudApp` → `installCloudAdminAuth` → `installAccountAuth.requireAdmin` → `installWebsiteUpdates`. Local dùng cùng `installAccountAuth.requireAdmin`.

`requiredPermissions()` thiếu cả `/api/admin/updates` và `/api/admin/updates/:id`. `requireAdmin` từ chối endpoint không nằm trong allowlist **trước khi** kiểm tra quyền của Super Admin. Test đăng nhập qua API thật, xác nhận session có `user.role=super_admin`, sau đó gọi GET danh sách đã tái hiện **403** với đúng response `{"message":"Bạn không có quyền thực hiện thao tác này."}` trước khi sửa. Lỗi này xảy ra trước thao tác đọc/ghi lịch sử cập nhật; không có bằng chứng để quy lỗi gốc cho RLS.

Test cũ `server/websiteUpdates.test.ts` gắn identity trực tiếp và bỏ qua middleware thật nên không phát hiện lỗi tích hợp. Test mới dùng cookie/session, đăng nhập và phân quyền thật của ứng dụng.

Frontend trước đây khởi tạo `items=[]` và luôn hiển thị “Chưa có bản cập nhật.” khi mảng rỗng, kể cả tải API lỗi. Nay phân biệt loading / loaded / error; chỉ hiển thị thông báo trống sau response hợp lệ.

## Backend và quyền

| Endpoint | Quyền kiểm tra phía server |
|---|---|
| GET `/api/admin/updates` | `content.view` |
| PUT `/api/admin/updates`, không có ID | `content.create` |
| PUT `/api/admin/updates`, có ID | `content.edit` |
| Công bố, ẩn, ghim hoặc sửa bản đang công bố | Thêm `content.publish` |
| DELETE `/api/admin/updates/:id` | `content.delete`; bản công bố cần thêm `content.publish` |
| GET `/api/updates` | Công khai, chỉ trả `status=published` |

Admin/Super Admin hiện có đủ quyền nội dung được phép thao tác. Editor được tạo/sửa nháp; Reviewer/Viewer chỉ xem theo grants sẵn có. Không sửa vai trò, không cấp quyền mới cho tài khoản, không mở ghi cho khách. Origin guard, session/version và kiểm tra revision chống ghi đè đồng thời được giữ nguyên. Endpoint/method không hợp lệ vẫn bị từ chối, kể cả Super Admin.

## Kho lưu trữ và Supabase

CloudStore tiếp tục sử dụng `public.app_documents`, cột `key`, `value`, khóa chính xác **`website-updates-v1`**. Document có dạng `{revision: number, items: WebsiteUpdate[]}`. Không đổi schema, collection hay khóa; không dùng localStorage làm kho chính. Local dùng jsonDocuments trên ổ đĩa; Vercel dùng CloudStore/PostgREST với service role ở backend.

Đã bổ sung khóa này vào compare-and-set theo revision tăng đơn điệu. Trước đó toàn bộ JSON cũ bị đưa vào URL predicate khi sửa/xóa; nội dung dài có thể vượt giới hạn URI. Test nội dung trên 9.000 ký tự với HTTP adapter giới hạn URI 1.800 ký tự xác nhận PATCH mới có predicate revision ngắn dưới 200 ký tự. Dữ liệu lưu trong body; xung đột vẫn được kiểm tra.

CloudRequestError 403 từ storage không còn bị hiểu nhầm là tài khoản Admin thiếu quyền. Read/write lịch sử trả 503 `UPDATES_STORAGE_UNAVAILABLE`; lỗi storage khi xác thực đi qua cloud error handler trả 503. Dữ liệu document sai cấu trúc trả lỗi, không bị biến thành danh sách rỗng rồi ghi đè.

Migration hiện có `server/migrations/001_cloud.sql` đã định nghĩa bảng, bật RLS, thu hồi quyền anon/authenticated và cấp quyền cho service_role. **Không cần migration mới cho lỗi allowlist này. Không chạy SQL và không mở RLS cho khách.** Chưa kiểm tra cấu hình/grants/schema thực tế của Supabase Production.

## Trạng thái giao diện

- Danh sách hợp lệ và rỗng: “Chưa có bản cập nhật.”
- 403 quyền ứng dụng: “Tài khoản không có quyền quản lý cập nhật.”
- 401: “Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.”; nút đăng nhập lại mở luồng Admin hiện có. Nội dung chưa lưu có xác nhận trước khi đóng.
- Lỗi database/API/network: hiển thị tải/lưu thất bại, không báo danh sách trống hoặc lưu thành công giả.
- PUT/DELETE thành công nhưng tải lại thất bại: nói rõ thao tác đã lưu/xóa, đồng thời danh sách chưa tải lại được.
- Không công bố nháp/ẩn qua API công khai. Preview trong CMS chỉ phục vụ người đang quản trị.

## Kiểm thử tự động

Node.js 22.23.5: `npm run typecheck` PASS; `npm run build` PASS; `npm test` **241/241 PASS**, 0 fail/skip. Build còn cảnh báo chunk >500 kB vốn có. Regression ESM/JSON Node 22 vẫn đạt; không sửa đường dẫn ảnh quân bài, dependency hoặc manifest runtime.

Tests mới:

- `server/websiteUpdatesAuth.test.ts`: đăng nhập thật → session Super Admin → nháp → refresh API → logout/401 → login → khởi động lại backend vẫn còn dữ liệu → công bố → ẩn → xóa; quyền Admin/Editor/Reviewer/Viewer; guest, hết hạn, cross-origin và method không hợp lệ.
- `server/websiteUpdatesCloud.test.ts`: actual createCloudApp + CloudStore gửi HTTP qua PostgREST contract adapter local có dữ liệu trên ổ đĩa; sửa nội dung dài, cookie đăng nhập lại, restart, công khai/ẩn, storage 403/503, document lỗi, xóa. Đây là kiểm thử contract HTTP **không phải ghi vào Supabase hosted/Production**.
- `src/utils/websiteUpdatesPanel.test.ts`: phân biệt loading/error/empty; 401/403/503, offline, response sai định dạng; không báo thành công giả.

## Kiểm tra trình duyệt thật trên localhost

QA chạy server local biệt lập, tài khoản thử có password ngẫu nhiên trong thư mục tạm, không dùng credential Production và không nằm trong gói upload. Trang QA dùng form đăng nhập, session và WebsiteUpdatesPanel thật.

Đã thực hiện tạo/lưu nháp; reload trang; logout/login; chọn bản đã lưu; công bố và kiểm tra trang khách khác origin thấy nội dung; ẩn và khách không còn thấy. Sau khi logout ở tab khác, tải danh sách nhận 401, có nút đăng nhập lại, không hiển thị “Chưa có bản cập nhật.” sai. Delete và các vai trò khác được kiểm tra bằng HTTP integration tests, chưa thao tác đầy đủ từng vai trò trên browser/mobile vật lý.

## Những gì chưa kiểm chứng trên Production

Chưa xác minh danh tính/role/session tài khoản đang đăng nhập thực tế trên Vercel, response bằng cookie Production, service-role key, grants/RLS/schema đang chạy hoặc ghi dữ liệu hosted Supabase qua refresh/logout/login. Không tuyên bố Production đã hoạt động trước khi người vận hành upload và kiểm tra. Bằng chứng hiện tại chứng minh lỗi trong source và bản sửa ở middleware/CloudStore thực của ứng dụng, cùng storage adapter local.

Sau khi người vận hành upload/deploy:

1. Kiểm tra deployment dùng đủ file runtime trong UPLOAD_TO_GITHUB.md; đăng nhập lại Admin qua form hiện có.
2. Kiểm tra GET `/api/admin/session` trong Network (không chia sẻ cookie/token), role/grants đúng tài khoản được cấp; GET `/api/admin/updates` phải 200 khi có quyền. 401 cần đăng nhập lại; 403 cần kiểm tra quyền tài khoản, không tự nâng quyền.
3. Tạo nháp, lưu, refresh, logout/login, công bố rồi kiểm tra `/api/updates` ở cửa sổ khách; ẩn và xác nhận không còn công khai. Đây là bước viết Production do người vận hành tự thực hiện.
4. Nếu còn 503, kiểm Runtime Logs và cấu hình backend hiện có `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`, bảng `app_documents` và migration đã áp dụng. Không dùng anon key thay service role, không gửi secret lên frontend/log hoặc tắt RLS. Chỉ sửa cấu hình/SQL sau khi xác định nguyên nhân và được chủ dự án cho phép; task này không thực hiện các thay đổi đó.
5. Xác nhận bản triển khai mới không còn 403 do endpoint thiếu allowlist. Không bật analytics hoặc thay đổi mã multiplayer để chữa lỗi cập nhật.

## Phạm vi bảo toàn

13 file privacy/nameplate của đợt trước vẫn có trong gói kết hợp. Đối chiếu SHA-256 trước đợt này: 12/13 file không thay đổi; chỉ script QA local bổ sung luồng đăng nhập/cập nhật thật. UPLOAD_TO_GITHUB.md được viết lại khi đóng gói. Các file runtime privacy, nameplate, analytics guard, multiplayer PIN 6 số, voice, gameplay và Excel/CSV không bị ghi đè bằng source cũ.

Không push GitHub, deploy Vercel, đổi env, chạy SQL hoặc sửa dữ liệu Production. Không thêm dependency; package.json/pnpm-lock.yaml giữ nguyên.
