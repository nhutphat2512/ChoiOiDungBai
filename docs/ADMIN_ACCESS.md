# Người dùng, phân quyền và nhật ký CMS

## 1. Kiểm kê và ranh giới

- Entrypoint Vercel: `api/index.ts` → `server/cloudApp.ts`. Supabase `app_documents` lưu credentials, phiên, nội dung, tài nguyên và cấu hình bảo trì. Storage bucket `game` phục vụ upload có ký URL. Service role chỉ dùng ở server; bảng bật RLS, anon/authenticated không có quyền theo migration hiện hữu `001_cloud.sql`.
- Entrypoint local: `server.ts`. Trước đợt này có một credential file và phiên trong bộ nhớ. Hiện dùng cùng engine phân quyền với cloud; adapter local lưu phiên, giới hạn đăng nhập và registry bằng file atomic rename. Chỉ chạy một Node process cho adapter local; dùng CloudStore khi cần nhiều instance.
- Credentials gốc không bị migration, sửa hash, reset mật khẩu hay tạo bản sao. Chỉ thao tác đổi mật khẩu chủ động có xác thực mới thay credentials. Tests so sánh credentials trước/sau và kiểm thử đăng nhập, đổi mật khẩu, refresh, CSRF, hết hạn và logout.
- Google/Firebase là kênh đồng bộ cũ độc lập, dùng Google Auth và `firestore.rules` hiện hữu (email chủ hoặc tài liệu `admins`). Nó không phải tài khoản CMS mới. Không thay rules, danh sách Google Admin hoặc dữ liệu Firebase trong đợt này. Quyền CMS không phải Firebase custom claims; thu hồi tài khoản CMS không tự thu hồi một phiên Google riêng. Nếu dùng Firebase, quản trị viên phải kiểm tra riêng rules đang triển khai và danh sách Google Admin. Không cấp Google Admin cho Editor/Reviewer/Viewer để dùng như tài khoản CMS. Các thao tác API của CMS/Vercel/local đều qua engine quyền server.

## 2. Tài khoản gốc và dữ liệu mới

Không thêm Super Admin mặc định hoặc mật khẩu tĩnh. Khi server xác thực được credential hiện hữu, nó nhận diện tài khoản đó là `legacy-owner`, giữ quyền tương đương Admin toàn quyền trước đây. Đây là lớp tương thích runtime, không chuyển hash hoặc đổi username; các alias local cũ được giữ. Trước khi đăng nhập lần đầu, danh sách có thể biểu diễn chủ gốc từ credential đã có mà không bịa thời điểm tạo/đăng nhập.

Đăng nhập thành công mới ghi metadata và sự kiện từ thời điểm đó. Không khôi phục hoặc tạo nhật ký lịch sử giả.

Cloud thêm document `admin-access-v1`: schema, revision, tài khoản được tạo thật và nhật ký. Account gồm id, username chuẩn hóa, role, grants, status, version, createdAt/lastLoginAt nếu có, password scrypt cho tài khoản mới. Credential gốc vẫn ở document `credentials`. Local dùng `admin_access_v1.json` cạnh `admin_credentials.json`, mode 0600.

Không có SQL/schema table mới: reuse `app_documents` và compare-and-set hiện hữu. Không cần chạy script migration trên production. Lần đăng nhập/ghi hợp lệ sau khi **người quản trị tự triển khai** sẽ tạo metadata mới; Codex chưa chạy việc này với production.

## 3. Ma trận vai trò mặc định

Nguồn chuẩn: `src/utils/permissions.ts`; UI hiển thị cùng ma trận mà server sử dụng. Quyền chưa cấp bị từ chối. Có thể tùy chỉnh grants của tài khoản không phải Super Admin theo module nội dung; tài khoản, bảo mật và nhật ký chỉ Super Admin.

| Vai trò | Nội dung / social / media | Tài nguyên game | Bảo trì | Sao lưu | Tài khoản, bảo mật, nhật ký |
| --- | --- | --- | --- | --- | --- |
| Super Admin | Toàn quyền | Toàn quyền | Toàn quyền | Toàn quyền | Toàn quyền |
| Admin | Xem/tạo/sửa/xóa/công bố | Xem/tạo/sửa/xóa/công bố | Xem/sửa/công bố | Xem/xuất | Không |
| Editor | Xem/tạo/sửa | Xem/tạo/sửa bản nháp | Không | Không | Không |
| Reviewer | Xem | Xem, duyệt/công bố, trả hồ sơ đang review về nháp | Không | Không | Không |
| Viewer | Xem | Xem | Không | Không | Không |

Website/social/media hiện là CMS sửa trực tiếp, không có workflow nháp/duyệt mới; chỉnh sửa có quyền vẫn cập nhật trực tiếp như trước. Workflow review/published được áp dụng cho tài nguyên game hiện hữu. Upload/xóa tài nguyên đã công bố còn phải có quyền công bố, không thể dùng quyền edit/delete riêng để né kiểm tra này. Các danh sách hình ảnh/ấn phẩm/merchandise trong site-content được so với bản lưu để kiểm tra thêm quyền create/delete khi tăng/xóa phần tử.

API dùng allowlist route/method và trạng thái tài nguyên đọc ở server. Không nhận role/grants của client làm bằng chứng đăng nhập. Chỉ endpoint quản lý tài khoản, sau khi xác thực Super Admin, mới chấp nhận thay đổi quyền. Tài khoản không tự đổi vai trò/quyền hoặc khóa chính mình. Chủ gốc được bảo vệ mạnh hơn quy tắc “Super Admin cuối cùng”: luôn không thể bị xóa/khóa/hạ quyền, dù đã có Super Admin khác. Có thể chủ động thu hồi phiên chủ gốc rồi đăng nhập lại bằng mật khẩu cũ.

## 4. Phiên, thu hồi và bảo trì

- Giữ cookie `choioi_session`: HttpOnly, SameSite Strict, Secure ở cloud/production, token ngẫu nhiên 32 byte; server lưu digest, không lưu token thô. Phiên 8 giờ; kiểm tra origin và chống cross-site giữ nguyên.
- Session mới có accountId, version và credentialVersion. Mỗi request đọc trạng thái tài khoản hiện tại; khóa/đổi grants/đổi role/revoke tăng version. Phiên cũ trả 401, không tiếp tục dùng quyền đã thu hồi. Xóa tài khoản cũng khiến phiên mất hiệu lực. Client không được nâng quyền bằng localStorage/query/body.
- Phiên cloud chủ gốc cũ thiếu accountId/version vẫn được nhận diện an toàn bằng credential hash hiện hữu và version 0; khi thu hồi sẽ bị loại.
- UI tải quyền thật, cập nhật khi focus và mỗi 30 giây. Backend kiểm tra ở từng request, không phụ thuộc độ trễ UI. 401 là thiếu/phiên không còn hợp lệ; 403 là phiên hợp lệ thiếu quyền. Tài khoản đổi quyền phải đăng nhập lại.
- Khách vẫn qua kiểm tra bảo trì; chủ gốc đăng nhập từ URL trang chủ, Ctrl/⌘ + Alt + A và có thể tắt bảo trì bằng API cũ. Không đưa nút chuông công khai trở lại.
- Signed upload URL đã phát hành có thể còn dùng tới hạn của Storage; sau thu hồi, API complete/publish không chấp nhận phiên cũ. Không đồng nghĩa xóa dữ liệu bytes đã tải lên Storage.
- Request đã được xác thực và đang chạy có thể hoàn thành khi quyền vừa bị đổi; các request tiếp theo bị chặn. CAS kiểm tra lại quyền/version trong các thao tác tài khoản để chặn cập nhật đồng thời của người đã mất quyền.

## 5. API và nhật ký

API mới:

- `GET/POST /api/admin/users`: danh sách/tạo tài khoản thật, chỉ Super Admin. Tạo bằng mật khẩu riêng 12–256 ký tự, không có invite email hoặc mật khẩu cố định.
- `PATCH /api/admin/users/:id`: role/status/grants/revoke và version bắt buộc.
- `DELETE /api/admin/users/:id?version=...`: xóa có kiểm tra phiên bản.
- `GET /api/admin/audit?actor=&action=&from=&to=`: lọc nhật ký, tối đa 500 bản ghi/lần.
- `GET /api/admin/export`: xuất nội dung/posts/tài nguyên hiện đang lưu tại backend và ghi sự kiện export. Không xuất credentials/session/registry.
- `GET /api/admin/session` giữ response success, bổ sung user đã loại password; login giữ token marker `cookie-session` cũ.

Nhật ký không có endpoint sửa/xóa. Chỉ lưu actor id/username, timestamp, action, route không có query hoặc target id, kết quả; thay đổi tài khoản ghi thêm role/status trước và sau. Không lưu request body, mật khẩu, verifier, token, cookie hoặc secret. Login thất bại không lưu username tự nhập để tránh thu thập dữ liệu nhạy cảm tùy ý. Rate limit cũ 10 lần/IP/15 phút và 100 lần tổng/15 phút được giữ.

Giới hạn 5.000 sự kiện gần nhất; sự kiện cũ nhất được xoay vòng phía server, không do người dùng sửa/xóa. Đây là nhật ký vận hành CMS, không phải kho lưu trữ kiểm toán bất biến dài hạn. Không ghi GET/polling, tránh log trùng khi nhiều middleware cùng xác thực. Thao tác tài khoản và sự kiện thành công nằm cùng CAS registry; thao tác nội dung ghi kết quả trước khi trả JSON. Nếu ghi nhật ký thất bại sau khi nội dung đã commit, trả 503 và yêu cầu tải lại để tránh bấm lặp; không giả vờ rollback nội dung.

Registry có giới hạn 100 tài khoản quản trị. CAS có giới hạn retry, trả conflict khi cạnh tranh; không ghi đè âm thầm. Không gửi email, không tự tạo tài khoản phụ, không mở đăng ký công khai. Dữ liệu quyền và audit cùng document nên nên theo dõi dung lượng/độ trễ nếu tần suất quản trị tăng; không thêm polling ghi nhật ký.

## 6. Triển khai an toàn do quản trị viên thực hiện

1. Lưu bản source hiện tại và snapshot an toàn của `credentials`, các key `session:*`, `admin-access-v1` (nếu có), nội dung và cấu hình bảo trì qua công cụ quản trị Supabase. Với local, sao lưu thư mục auth và CMS/game. Không commit/download các secret vào repository. Ghi nhận môi trường hiện tại, không đổi ADMIN_USERNAME.
2. Upload **đồng bộ toàn bộ file đợt này** trong `UPLOAD_TO_GITHUB.md`, gồm backend shared engine, frontend shared permissions và `CLOUD_UPLOAD_MANIFEST.json`. Không chỉ upload frontend. Không có dependency/SQL mới; không chạy các script migrate-cloud/setup-admin cũ để triển khai tính năng này.
3. Trên staging có dữ liệu thử, chạy typecheck/build/tests; đăng nhập bằng bản sao credential thử, kiểm tra các role, bảo trì và upload. Không dùng credential production để seed test.
4. Trước khi tự triển khai production, quản trị viên xác nhận snapshot, đủ đường khôi phục, cùng thứ tự upload và không có deployment đang nhận chỉ nửa tập file. Giữ bản hash gốc. Codex không push/deploy/chạy SQL hay gọi production.
5. Sau deployment Ready, chủ gốc đăng nhập từ trang chủ, thử refresh, mở mọi tab, bật/tắt bảo trì có kiểm soát. Sau đó mới tạo tài khoản cần thiết. Kiểm tra bằng tài khoản Viewer/Editor gọi API trực tiếp và kiểm tra UI responsive.
6. Khi cần rollback: đưa **toàn bộ** frontend/backend về bản source đã lưu, không trộn hai engine auth. Tạm dừng các phiên quản trị khác. Với backup tin cậy, quản trị viên loại/revoke các session mới sau thời điểm snapshot rồi phục hồi snapshot cần thiết; không sửa hash/mật khẩu chủ gốc. Bản backend cũ không hiểu version thu hồi mới, nên không được giữ lại các `session:*` đã thu hồi khi rollback. Registry có thể được giữ offline phục vụ kiểm tra; tài khoản phụ sẽ không hoạt động trên backend một tài khoản cũ. Không xóa dữ liệu nội dung để rollback quyền. Việc sửa dữ liệu Supabase này phải do người quản trị xem xét và thực hiện, chưa được Codex chạy.

## 7. Kiểm chứng

Node 22: typecheck, production build và toàn bộ tests. Integration tests dùng Express thực + HTTP localhost với memory CloudStore hoặc thư mục local tạm; không kết nối production. Các tests bao phủ 5 vai trò, 401/403, quyền upload/công bố/xóa, cấm tự nâng quyền, bảo vệ chủ gốc, phiên cũ sau đổi role/grants/lock/revoke, đăng nhập lại, CAS/CSRF kế thừa, bảo trì, logout và nhật ký không lộ secret. Test import manifest kiểm tra đúng casing/dependency Linux.

Chưa kiểm tra browser responsive/focus thật, deployment Vercel, độ trễ/chi phí Supabase thực, quyền Google/Firebase đang triển khai hoặc thao tác tài khoản production. Build còn cảnh báo bundle lớn đã có. Không tuyên bố đã kiểm chứng các phần này chỉ từ unit/integration tests.
