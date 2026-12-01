# Thống kê thật: phương pháp đo và đưa vào vận hành

> **Cập nhật mới nhất 01/12/2026:** Admin mặc định hiển thị bộ đếm tổng hợp tự động không gắn định danh, tách khỏi luồng tùy chọn mô tả bên dưới. Xem [AGGREGATE_TRAFFIC_AND_PERFORMANCE.md](AGGREGATE_TRAFFIC_AND_PERFORMANCE.md) cho endpoint, cách đếm lượt, default bật riêng, giới hạn, cache và kiểm chứng. Các đoạn browser/session/HMAC/consent dưới đây chỉ áp dụng luồng tùy chọn cũ; không áp vào bộ đếm tự động. Không gọi số lượt tổng hợp là số người/phiên duy nhất.

Bản triển khai 01/12/2026, policy `experience-analytics-v2-2026-11-30`. Không tự bật tracking Production. Đơn vị vận hành theo xác nhận người dùng: Chòi Oi Đúng Bài. Email có sẵn trong source: choioidungbai@gmail.com; cần xác nhận đây là đầu mối tiếp nhận quyền dữ liệu và người chịu trách nhiệm pháp lý.

## Kiến trúc và cấu hình

Client chỉ đọc cấu hình công khai, chưa tạo browser/session ID hoặc gửi event trước đồng ý đúng policy. Backend dùng `app_documents` hiện có (CloudStore qua service-role server), không có bảng thống kê demo, không thêm SDK tracking thứ ba. Daily CAS revision chống ghi đè đồng thời. Không cần schema mới cho đợt này. File SQL `server/migrations/003_experience_analytics_cleanup.sql` đã có từ trước; không chạy lại nếu đã triển khai đúng và không chạy Production tự động.

Điều kiện mở backend: `ANALYTICS_ENABLED=true`, `ANALYTICS_SALT` bí mật dài ít nhất 32 ký tự và **mới** `ANALYTICS_PRIVACY_REVIEWED=true`. Mặc định tất cả đều đóng nếu thiếu. Chỉ đặt chốt reviewed sau các việc còn mở ở LEGAL_PRIVACY_SECURITY_AUDIT_2026.md, đặc biệt hợp đồng/vùng dữ liệu, retention/backup/cron, trẻ em và thủ tục pháp lý. Không in salt vào tài liệu/log, không đặt VITE_ cho salt. Không đổi salt khi còn liên kết cũ cần xóa mà chưa có kế hoạch xử lý salt cũ.

Backend `/api/experience/config` chỉ trả boolean/policy, không xuất secrets. Public POST `/api/experience/analytics` yêu cầu consent=true, policy đúng, các ID UUID và event/map/mode trong allowlist; từ chối trường thừa. Origin guard và rate limiting theo HMAC IP; không xem chúng là chống bot hoàn hảo. `/api/admin/analytics` cần quyền backup.view theo hệ thống hiện có. Dashboard không cấp thêm quyền cho Editor/Viewer. `/api/experience/analytics/withdraw` vẫn hoạt động khi ngừng nhận mới nếu salt cũ còn dùng để tìm liên kết. `/api/experience/cleanup` cần CRON_SECRET và RPC cleanup đã sẵn sàng.

## Định nghĩa và giới hạn đo

- **Lượt xem trang** là số lần nhận `page_view` hợp lệ, đã chống trùng theo browser + session + nhóm đường dẫn home/room, trong ngày Việt Nam. Đây là lượt xem đã khử trùng, không phải số HTTP request. React render/StrictMode, reload và nhiều tab cùng nhóm trong phiên không tăng lại. Không gửi pathname, query, hash, title hoặc room ID lên API thống kê.
- SPA chuyển giữa section trên cùng trang không tính thêm page view; thao tác chọn map/chơi/tutorial có event riêng. popstate theo nhóm trang được quan sát. Việc replaceState vào phòng không tự tính thêm page view; mở trực tiếp/reload route room sau đó có thể ghi lượt nhóm room lần đầu trong phiên. Đây là định nghĩa riêng, không đồng nhất với page view mặc định của công cụ khác.
- **Phiên** là ID ngẫu nhiên trong localStorage dùng chung tab của một origin, kết thúc sau 30 phút không có event được phép hoặc khi rút đồng ý/xóa storage. Web Locks serialize các tab khi được hỗ trợ; fallback không đảm bảo hết race tạo ID. Nhiều thiết bị, trình duyệt/private mode, xóa storage hoặc subdomain khác có thể tạo mã khác.
- **Trình duyệt ước tính** là số HMAC browser ID còn liên kết trong khoảng ngày. Không phải người duy nhất tuyệt đối. Rút đồng ý làm giảm chỉ số này/phiên liên kết, không làm giảm bộ đếm tổng hợp trước đó. Không cộng unique theo ngày để ra unique cả khoảng.
- **Bắt đầu trải nghiệm**: click Chơi ngay/Chơi với bạn bè; phân loại bằng mode single/multiplayer. Không đếm như ván đã bắt đầu. `game_open`: gateway mount khi khu vực game được tải; nếu chưa đồng ý lúc đó, không ghi bù chỉ số này.
- **Tạo phòng/tham gia thành công**: chỉ sau API thành công và có room view. Shared event ID chống hai client cùng ghi một thành công; tự thân API request/heartbeat/poll không phải lượt truy cập. Browser quay lại cùng phòng trong 90 ngày không nhất thiết tạo thêm một lượt tham gia mới do ID shared ổn định; chỉ số này đếm lượt membership thành công theo định nghĩa đó.
- **Ván bắt đầu/hoàn thành**: hook trạng thái game thật hiện có; shared ID cho multiplayer. Không giả lập chiến thắng hay tăng bằng cách mở HUD. UI chọn bài, báo sai hoặc rời phòng không phải hoàn thành. Chưa chứng minh hoàn thành một ván bằng browser trong đợt QA này; regression engine/API đã chạy.
- **Map**: event map_selected có Hội An/Bình Định; mode single/multiplayer được giữ trong counts. Photobooth enter và photo_success chỉ ghi từ callback thực hiện có. Chưa click/chụp photobooth trong đợt QA analytics này, không tuyên bố Production đã có số liệu.
- **Chất lượng**: room_create_failed chỉ khi yêu cầu tạo phòng thực sự lỗi. multiplayer_api_error quan sát lỗi HTTP/network/JSON của wrapper multiplayer, không đại diện mọi API toàn website. asset_load_error quan sát error từ img/script/media, không bao phủ tất cả loader WebGL/fetch. page_load_fast/slow là mẫu Navigation Timing dưới/từ 3 giây, không phải trung bình ms, không phải thời gian tải map; chỉ đọc/gửi khi đã đồng ý, không ghi URL. Throttling/dedup cùng loại trong 10 giây có thể gộp nhiều lỗi; không dùng như log đầy đủ.
- Các event khác dùng ID ổn định theo `once` hoặc bucket 10 giây, dimension event/map/mode; dedup trên máy chủ. Giới hạn 20.000 event ID/ngày và rate 240/phút mỗi mã IP có thể bỏ sự kiện. Không bổ sung số bị bỏ bằng ước lượng.
- Dùng ngày server theo Asia/Ho_Chi_Minh; lọc tối đa 90 ngày. Không ghi lịch sử lùi ngày và không bịa hàng ngày rỗng trước khi bắt đầu đo.
- Bot/crawler/headless/lighthouse/pagespeed rõ trong user agent bị bỏ tại client/server; navigator.webdriver bị bỏ tại client. Không chứng minh loại hết bot giả user agent, proxy/VPN hay lưu lượng tấn công. QA local được giữ riêng kho tạm, không trộn Production; công cụ test tự động/headless bị loại theo chính quy tắc này, không bypass để làm đẹp số liệu.
- Từ chối/ad blocker/offline/no JS sẽ làm thiếu dữ liệu. Đơn vị vận hành không được gọi chỉ số này là toàn bộ số khách thật. Từ chối không khóa đọc trang/game.

## Rút đồng ý, lưu trữ

Client cập nhật lựa chọn false ngay trước request, phát event đồng bộ các tab; xóa session, giữ browser ID để retry nếu mạng lỗi. Server đặt marker thu hồi trước khi xóa visitor links từng daily record; ingestion kiểm tra trước/sau CAS để việc rút thắng race. Đồng ý lại sau một yêu cầu xóa đang chờ phải hoàn tất xóa rồi mới sinh ID mới.

Server không giữ IP thô trong daily stats; có HMAC IP rate key (cũng cần được bảo vệ), HMAC event ID, HMAC visitor/session và consent policy/time. Marker thu hồi là metadata ngăn tái nhận, hết hạn 90 ngày, không phải “xóa mọi dữ liệu”. Tổng hợp giữ không gắn liên kết visitor; cần xem xét khả năng nhận diện gián tiếp nếu traffic rất nhỏ. Logs/CDN/backups không nằm trong phạm vi xóa của endpoint này. Trình vận hành phải có lịch cleanup thực tế và kiểm tra retention; chốt reviewed không thay thế tác vụ xóa.

## Dashboard và báo cáo

Dashboard nhận đúng GET API, hiện trạng đang tiếp nhận/chưa mở, khoảng đã tải và phương pháp ngắn. API lỗi xóa snapshot hiển thị và báo lỗi, không vẽ số 0 giả. API trả thành công nhưng không có daily record thì báo “Chưa có dữ liệu thống kê.” KPI 0 chỉ là giá trị 0 trong snapshot có dữ liệu, không phải chứng cứ tất cả khách không dùng tính năng.

Xuất XLSX bằng ExcelJS 4.4.0 lazy load, 3 sheets Tổng quan / Thống kê theo ngày / Thống kê theo trải nghiệm; CSV giữ nguyên. Chỉ xuất fields allowlist và số numeric, không xuất visitor/session/token/IP. Đổi ngày chưa Apply khóa cả hai nút, không xuất snapshot cũ. Chưa có filter map/mode trên UI; workbook phân nhóm theo map/mode của dữ liệu đã tải, không giả vờ có filter chưa tồn tại. Không công thức website ngoài; CSV neutralize formula prefix, XLSX strings là text.

## Bằng chứng QA local

Ngày 30/11 đã thao tác browser khách thật không đăng nhập trên QA server localhost, code API/PrivacyChoice/Dashboard thật, adapter JSON lưu file tạm thật (không mock event):

1. Từ chối: dashboard empty, export disabled.
2. Đồng ý: page_view=1, sessions=1, uniqueBrowsers=1.
3. Reload và mở tab thứ hai: page_view vẫn 1; game_open=1, session/unique vẫn 1.
4. Click online → tutorial → creator → Tạo phòng thành công: experience_start=1, room_created=1, room_joined=1, map_selected Hội An=1.
5. Tải XLSX và CSV từ dashboard: mở workbook lại bằng ExcelJS xác nhận đủ 3 sheets và các số khớp snapshot. Đổi preset Hôm nay chưa Apply: cả hai export disabled.
6. Rút đồng ý, reload tab khác: không thêm event, visitor/session liên kết=0, counts đã tổng hợp giữ nguyên. File daily sau thao tác được đọc lại để đối chiếu; không sao chép raw mã vào bàn giao.

Đây là bằng chứng local. Production read-only cho thấy analytics vẫn false/policy v1; không có quyền/ủy quyền deploy hay chỉnh env để kiểm chứng Production tăng số. Chưa kiểm thử hoàn thành ván/voice Internet end-to-end trong đợt này. Không gọi test fixtures, counter QA hay kết quả export local là traffic Production.

## Thứ tự người vận hành triển khai

1. Review audit pháp lý, đóng các điều kiện trên; triển khai source theo danh sách GitHub và pnpm-lock frozen. Chưa bật tracking trong lúc chờ review.
2. Kiểm tra health và config policy v2, dashboard lỗi/empty phân biệt đúng; session quyền CMS giữ nguyên.
3. Kiểm tra RPC/cron/retention trên staging, hợp đồng và vùng dữ liệu, notice đầy đủ. Không cần SQL mới nếu migration 003 đã có và đúng; chỉ người có quyền duyệt mới thực hiện nếu còn thiếu.
4. Sau khi đủ điều kiện, người vận hành tự đặt các biến trên; không chia sẻ secret. Refresh client để nạp config mới. Consent v1 không hợp lệ cho v2, không tự đồng ý.
5. Đo một lượt có đồng ý/từ chối/rút trên staging và sau deploy theo cùng quy tắc; phân biệt test traffic. Nếu lỗi, tắt ANALYTICS_ENABLED trước, giữ salt và endpoint withdraw để phục vụ quyền chủ thể; không xóa bảng tài nguyên/game hoặc secret Admin.

## Cập nhật giao diện 01/12/2026
Không có nút nổi, banner hoặc popup xin thống kê trên trang chủ/game. Footer chỉ có liên kết chữ “Quyền riêng tư” đến /quyen-rieng-tu. Tái sử dụng nội dung PrivacyChoice hiện có thành trang riêng, có Đồng ý và Từ chối/rút đồng ý. ExperienceTracking chỉ là lifecycle không render DOM; trackExperience vẫn kiểm consent version và config backend trước gửi. Không đặt đồng ý mặc định và không đổi ANALYTICS_PRIVACY_REVIEWED. Backend/Excel/CSV không thay đổi trong lượt sửa này.
