# Bộ đếm truy cập tự động và tối ưu hiệu năng

> **Cập nhật giao diện cuối:** Đã xóa hoàn toàn khung lựa chọn thống kê, các nút và trạng thái. Luồng trackExperience không gọi kênh có mã trình duyệt nữa, kể cả có đồng ý cũ; chỉ đếm tổng hợp. Hàm/API rút đồng ý cũ giữ để xử lý dữ liệu đã gửi và quyền yêu cầu qua email trong chính sách. Không bật lại thu thập có định danh khi không có UI lựa chọn.

01/12/2026 — thay đổi source V2, không deploy hoặc đổi môi trường Production trong task này.

## Hai luồng thống kê được phân biệt

1. **Bộ đếm tổng hợp tự động:** khách vào trang hoặc thực hiện hoạt động thì ứng dụng cộng số lượt theo ngày/sự kiện/bản đồ/chế độ. Không popup, banner, nút nổi hoặc yêu cầu chọn trước khi đếm. Ứng dụng không tạo/lưu cookie, visitor ID, session ID, dấu vân tay, IP, URL/link phòng, tên hay lịch sử cá nhân cho luồng này. Không chuyển dữ liệu cá nhân cũ sang luồng không cần đồng ý.
2. **Thống kê tùy chọn có mã trình duyệt cũ:** tiếp tục đòi đồng ý đúng phiên bản và đầy đủ guard cũ. Không đổi ANALYTICS_ENABLED, ANALYTICS_SALT hoặc ANALYTICS_PRIVACY_REVIEWED, không tự công bố phần này đủ điều kiện pháp lý. Điều khiển nằm trong phần mở rộng của trang chính sách, không ở màn chơi/trang chủ.

Việc nhận kết nối HTTP vẫn để hạ tầng nhìn thấy thông tin kết nối phục vụ truyền tải. Không khẳng định toàn bộ hạ tầng hoàn toàn ẩn danh hoặc được miễn nghĩa vụ pháp lý. Chính sách Footer giải thích bộ đếm và khả năng xử lý kết nối ở mục 6. Danh tính pháp lý, bên nhận, quốc gia/hợp đồng/log/backup và trẻ em vẫn phải hoàn thiện theo docs/PRIVACY_POLICY_REVIEW_2026-12-01.md. [Luật 91/2025/QH15](https://vanban.chinhphu.vn/?classid=1&docid=214590&pageid=27160&typegroupid=) phân biệt dữ liệu có thể xác định cá nhân với dữ liệu không thể nhận dạng; task chỉ giới hạn nội dung ứng dụng lưu, không chứng nhận mọi xử lý của nhà cung cấp nằm ngoài phạm vi luật.

## Cách ghi và xem dữ liệu thật

- GET `/api/experience/config` có `aggregateEnabled`. Luồng tổng hợp mặc định mở trong source mới trừ khi **AGGREGATE_ANALYTICS_ENABLED=false**. Đây là nút tạm dừng riêng; không cần bật các cờ thống kê có định danh cũ. Không sửa biến môi trường trong task này.
- Client gửi POST `/api/experience/aggregate` với body duy nhất `{counts:{"page_view|none|none":1}}` hoặc các nhóm hợp lệ. `credentials:omit`, `referrerPolicy:no-referrer`, không gửi cookie/referrer trong request từ ứng dụng. Payload không có mã/link/tên/IP; dữ liệu chỉ gồm các nhãn trong allowlist và số đếm.
- Gom lượt trong RAM trong 2 giây; tối đa 32 nhóm/gói, 20 lượt/nhóm, 100 lượt/gói. Flush khi rời/ẩn trang với keepalive. Không lưu hàng đợi bền vững và không tự retry gói đã có thể được giao, tránh tăng số giả khi mất phản hồi. Ghi nhận là best effort, có thể thiếu khi đóng ngay, mạng lỗi/chặn script hoặc hệ thống quá tải.
- Dedupe trong RAM của trang để tránh effect/handler gọi lặp cùng một hoạt động; không tạo dấu nhận dạng gửi lên server. Mỗi reload có thể là lượt xem mới. `shared`/`once` chỉ dùng nội bộ trong RAM, không đưa vào body.
- Browser gửi Do Not Track/Global Privacy Control thì không gửi thống kê. Bộ lọc crawler quen thuộc được áp dụng, nhưng không khẳng định chặn được mọi bot hoặc gian lận.
- Server chỉ chấp nhận nhóm/đếm hợp lệ, chặn request có trường thừa, kiểm origin, tổng trần 200.000 lượt/ngày. Đó là giới hạn chống gói lớn/lạm dụng ở mức toàn cục, không chống giả mạo số lượt bằng định danh cá nhân.
- Lưu **`analytics-day:aggregate:YYYY-MM-DD`** trong app_documents hiện có; document chỉ `{revision,date,counts,expiresAt}`. CAS revision chống mất cập nhật. Không có bảng/schema SQL mới, không credential mới.
- Kho báo cáo Admin dùng GET `/api/admin/analytics?scope=aggregate&from=...&to=...`, middleware và quyền `backup.view` giữ nguyên. Dashboard và Excel/CSV đọc số đếm đã lưu thật. `sessions` và `uniqueBrowsers` là null và được bỏ khỏi giao diện/workbook; không giả làm số người duy nhất hay trình duyệt bằng số 0.
- API báo cáo cũ không có scope vẫn trả số liệu tùy chọn cũ để không phá contract. Hai kho không cộng chồng; số liệu lịch sử cũ không biến thành lượt tự động. Các hoạt động bắt đầu/hoàn thành trong multiplayer là lượt ghi nhận trên thiết bị tham gia, không phải số ván duy nhất toàn hệ thống.
- Báo cáo giới hạn 90 ngày như trước. Cleanup hiện có khớp prefix analytics-day và áp expiresAt, cần người vận hành bảo đảm lịch chạy; không tuyên bố mọi backup tự xóa đúng hạn.

## Hiệu năng đã thay đổi

- AdminView dùng lazy import + Suspense; chỉ tải khi mở Admin, kể cả truy cập Admin trong bảo trì. Giữ middleware/session thật, không cấp quyền từ frontend.
- Firebase SDK app/auth/firestore dùng dynamic import chỉ khi thực sự gọi tính năng Cloud của Admin. Promise khởi tạo được dùng chung, reset khi lỗi; subscription hủy được dù module chưa tải xong. Không thay flow đăng nhập hoặc cấu hình Cloud.
- Khách: posts và site-content refresh mỗi **60 giây** thay vì 15, sync/status không còn được gọi cho khách. Admin vẫn refresh 15 giây. Tab ẩn dừng các lượt refresh. Bảo trì vẫn kiểm tra 15 giây ở tab đang xem, không dùng config cache cũ để vượt gate.
- Cloud API GET site-content và posts thành công có `Cache-Control: public, max-age=0, s-maxage=15`. Chỉ dữ liệu vốn đã công khai, cùng một response cho mọi khách. Query `fresh` bỏ cache; Admin thêm timestamp và dùng no-store để đọc mới. Không cache Admin/session/analytics/bảo trì, không cache lỗi. [Vercel cache-control documentation](https://vercel.com/docs/caching/cache-control-headers) hướng dẫn cache CDN cho nội dung chung và giữ dữ liệu theo phiên private. Chưa xác minh CDN HIT trên bản đã deploy.
- Logo hero có fetchPriority high. Game 3D vẫn tải khi gần vùng game như trước, không xóa nội dung/giảm logic gameplay để lấy số đo đẹp.

## Kết quả đo và giới hạn

Build trước: JavaScript entry khoảng **1.180 kB** (gzip khoảng 353 kB), sau tách tải **khoảng 490 kB** (gzip khoảng 152 kB), giảm khoảng **58% raw / 57% gzip**. SDK/Admin chuyển sang chunk tải khi cần, không biến mất. Excel/3D vẫn còn chunk lớn khi sử dụng. Xem build log cuối để lấy tên hash/bytes thực tế.

Đo đọc API Production bằng curl trước thay đổi có phản hồi JSON hợp lệ nhưng thời gian dao động khoảng 1,8–3,1 giây từ máy kiểm tra; HTML một mẫu khoảng 0,63 giây. Đây không phải benchmark LCP/INP, không đại diện mọi thiết bị hoặc xác định nguyên nhân duy nhất. Vùng function/database, cold start và đường truyền cần được đo lại trên Production sau upload. Không tự đổi vùng Vercel/database hoặc hứa website “nhanh nhất”.

## Xác minh đã thực hiện

- API integration: luồng tổng hợp ghi khi luồng tùy chọn vẫn tắt; document không có identifier; guest không đọc Admin; sai trường, số đếm, group, origin bị từ chối. API cũ vẫn giữ consent gate.
- Actual CloudStore/createCloudApp qua PostgREST HTTP adapter local và file tạm: đếm còn sau restart, lần ghi tiếp dùng CAS, báo cáo khớp; kiểm header cache public/fresh/private. Đây không phải ghi hosted Supabase Production.
- Client unit: batch nhiều hoạt động, dedupe, không lưu localStorage, không gửi URL/room/session/person, DNT chặn. Optional channel giữ test đồng ý/rút lại riêng.
- Excel/CSV: workbook thật 3 sheet, số khớp API, số người/phiên không được dựng cho report tổng hợp; các test injection/filter cũ giữ nguyên.
- Browser local thật: vào trang chủ không bấm đồng ý → báo cáo có 1 lượt; reload → báo cáo có 2 lượt. Không bảng quyền riêng tư ngoài màn hình chính. Admin lazy mở được và hiện sidebar/nội dung sau đăng nhập thật của fixture tạm. Không bấm kết nối Cloud bên thứ ba hoặc đăng nhập tài khoản Production.
- Typecheck/build/toàn bộ tests: kết quả cuối ghi trong UPLOAD_TO_GITHUB.md. Chưa đo LCP/INP trên điện thoại vật lý, chưa retest toàn bộ ván/voice Internet. Không tuyên bố Production đang chạy bản mới trước khi upload/deploy.

## Sau khi người vận hành upload

Kiểm config `aggregateEnabled:true`, không cần đổi cờ thống kê có định danh. Mở trang bằng trình duyệt thường không bật DNT/GPC, chờ hơn 2 giây, vào/refresh Admin → Thống kê trải nghiệm → Hôm nay → Áp dụng. Lượt mới phải xuất hiện; không có lịch sử tự động trước thời điểm triển khai. Nếu 503/storage lỗi, kiểm Runtime Logs và quyền backend hiện có, không mở RLS cho khách hoặc đưa service key ra frontend. Đo CDN HIT và chỉ số tải trên nhiều thiết bị sau deploy; nếu database xa function, rà soát vùng triển khai trước khi chỉnh có chủ đích.
