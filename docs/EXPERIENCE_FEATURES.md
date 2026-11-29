# Cá nhân hóa, phụ đề, tutorial và thống kê — 29/11/2026

## Kết quả và giới hạn

Tiếp tục trên bản multiplayer tối đa 9 vị trí/voice; không đổi luật chơi đơn, audio gốc, hai map, chòi/chiếu, photobooth, hoa đăng, tài khoản chủ gốc hoặc phân quyền. Không có package mới.

- Giai đoạn 1–2 giữ phòng/bot đã có và chạy lại integration tests. 9 người thật → 0 bot; người thứ 10 bị chặn. Chưa kiểm chứng hai browser WebGL.
- Giai đoạn 3 giữ LiveKit và hai công tắc độc lập; chưa cấu hình/kết nối dịch vụ thật, không báo nghe/nói PASS.
- Giai đoạn 4 thêm tóc gốc/ngắn/búi, màu tóc/áo/quần, tay dài/lửng, khăn, vạt áo, túi vải và biểu cảm mắt. Geometry/material thật trên hai rig nền; preview và local/remote cùng preset. Không tải asset mới hoặc sửa mặc định Anh/Chị Hiệu. Có tên và custom trước cả solo lẫn online.
- Giai đoạn 5 có CMS cue, runtime phụ đề theo audio, tutorial 6 bước độc lập với ván, tách luật/thao tác, Back/Next/Skip/reopen, mở lần đầu trước khi chơi. Không tự mở tutorial khi người mới vào giữa ván online.
- Giai đoạn 6 có API tổng hợp, opt-in/withdraw, tracking, KPI, biểu đồ ngày/map/phễu, solo/online, ngày/tuần/30 ngày/tùy chọn tối đa 90 ngày, CSV dữ liệu thật. Tracking mặc định tắt.

Không có câu thai mới được Codex xác nhận nguyên văn. Đối chiếu chuyên môn vẫn bắt buộc; unit test không thay được việc đó. Không có analytics hoặc truy cập production được Codex tự tạo.

## Phụ đề: quy trình và dữ liệu

1. Admin → Phụ đề câu thai đọc inventory chant/card/audio, trạng thái nguồn và phụ đề; thiếu cue hoặc audio đổi revision được đánh dấu chờ kiểm chứng.
2. Nghe audio gốc, nhập cue start/end theo giây, xem trước và nghe từ cue. Văn bản CMS tham khảo tách riêng, không tự đưa vào transcript.
3. Nhập nguồn nguyên văn, người kiểm chứng, ghi chú. Draft/review không xuất hiện ngoài website.
4. Chỉ quyền resources.publish được confirmed/published và phải xác nhận đã đối chiếu đúng audioRevision. Editor không duyệt/công bố hoặc sửa bản đang phát hành. Server kiểm tra lại quyền.
5. Cue không chồng/đảo chiều, không rỗng và nằm trong thời lượng khai báo. Người duyệt xác minh thời lượng/lời thực tế; backend không giả vờ tự chứng minh audio bằng metadata.
6. Runtime chỉ phục vụ confirmed + published khi audioRevision hiện tại và card/audio/chant vẫn published. Đổi audio hoặc gỡ liên kết phát hành khiến cue cũ ngừng phục vụ. Không ghi đè byte audio.
7. Overlay đọc thời gian audio thực, xóa cue khi đổi audio, không đoán theo đồng hồ ván. Có bật/tắt và chữ lớn; chưa có bản hợp lệ thì không hiện lời tự suy đoán.

Document mới experience-subtitles chứa revision registry và revision từng bản, CAS chống ghi đè. Registry lớn dùng predicate revision ngắn thay vì nhét toàn bộ JSON vào URL. Audit ghi thao tác và kết quả, không toàn bộ body. Verifier/account nội bộ không đưa vào analytics.

API: GET/POST /api/admin/subtitles; public GET /api/experience/subtitles/:audioId. [Inventory local](SUBTITLE_INVENTORY.md) gồm 21 liên kết, không phải chứng nhận production.

## Event đã nối trong source

Chỉ phát sau thành công khi sự kiện có kết quả:

| Event | Điểm phát |
| --- | --- |
| page_view | Mount trang chính hoặc đồng ý bắt đầu tracking |
| experience_start | Chọn chế độ trải nghiệm tại gateway |
| map_selected | Chọn map solo hoặc vào phòng thành công |
| game_start | Engine solo phát thẻ; snapshot online playing |
| game_complete | Solo xác nhận kết thúc/nhận thưởng; online finished |
| photobooth_enter | Nhân vật thực sự vào vùng photobooth |
| photo_success | Capture trả ảnh thành công |
| room_created | Tạo phòng thành công |
| room_joined | Join/create thành công cho người tham gia |
| multiplayer_complete | Chủ phòng quan sát ván finished |
| tutorial_open | Mở tutorial lần đầu hoặc xem lại |

Đây là các điểm phát được viết/kiểm thử, không phải lời khẳng định có từng loại event từ người dùng thật trên production. Fixtures không được cộng vào dashboard thật.

## Định nghĩa và độ tin cậy

- Page view là event tải/mở trang được client báo, không phải React render. Event ID theo cửa sổ ngắn giảm đếm refresh bất thường.
- Session đổi sau 30 phút không có event được theo dõi; hoạt động voice/di chuyển không mặc định là analytics activity.
- Visitor là mã trình duyệt ngẫu nhiên sau opt-in, server lưu HMAC. Một người/nhiều thiết bị và nhiều người/chung thiết bị không thể phân biệt tuyệt đối. Không fingerprint.
- Khóa xác định của event room/ván được băm ở client giúp chống đếm lại refresh/reconnect. Không gửi room code hoặc player/Admin ID thô.
- Phễu là số event, không phải conversion của cùng cohort. Số ván online hoàn thành khác số phiên người chơi hoàn thành.
- Mẫu chỉ gồm người đồng ý; chặn mạng, quota, sự kiện client giả mạo có thể ảnh hưởng. Rate limit không phải chứng nhận chống bot tuyệt đối.
- Không có record ngày thì hiển thị chưa có dữ liệu, không gán số random hoặc dựng lịch sử. CSV chỉ ngày/event/map/mode/count; không ID.
- Bộ lọc chưa tải thành công không được giả vờ đã áp dụng; CSV khóa khi bộ lọc đang khác dữ liệu hiển thị.

## Dữ liệu và quyền riêng tư

analytics-day:YYYY-MM-DD lưu counts theo event/map/mode, event HMAC để dedupe, visitor/session HMAC cùng phiên bản/thời điểm đồng ý; ngày theo Asia/Ho_Chi_Minh. analytics-limit:* là quota kỹ thuật ngắn hạn theo HMAC, không lưu IP thô.

Không lưu URL tự do, tên, account Admin, cookie/token, nội dung voice hoặc ảnh. Fetch analytics dùng credentials omit và no-referrer, payload allowlist. Hết hạn 90 ngày; API từ chối ngày ngoài phạm vi. Housekeeping phải được cấu hình để xóa record quá hạn khỏi kho.

Rút đồng ý dừng gửi, xóa visitor/session trong các ngày còn retention và ID trên thiết bị sau khi server xác nhận. Bộ đếm tổng hợp không còn liên kết cá nhân được giữ lại. Nếu mạng lỗi vẫn dừng tracking và giữ khả năng thử lại xóa. Policy đổi thì cần đồng ý lại.

Tối đa 20.000 event mới/ngày và giới hạn request cơ bản; withdrawal có quota riêng để giảm abuse. Salt ít nhất 32 ký tự, chỉ ở server; có kế hoạch backup/rotation vì đổi salt làm đổi mapping, ảnh hưởng xử lý yêu cầu xóa trong retention.

API public: /api/experience/config, POST /api/experience/analytics, POST /api/experience/analytics/withdraw. Admin GET /api/admin/analytics?from=&to= cần backup.view. Không cấp quyền CMS cho người chơi.

Env mới, không có secret mẫu:

~~~dotenv
ANALYTICS_ENABLED=false
ANALYTICS_SALT=
~~~

Sau khi chuẩn bị chính sách, bên xử lý/vùng dữ liệu và housekeeping, quản trị viên mới xem xét bật ANALYTICS_ENABLED=true với salt đủ mạnh. Client vẫn không gửi trước đồng ý đúng phiên bản policy. Chơi không bắt buộc đồng ý.

Đã tham khảo nguồn chính thức [Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15](https://vanban.chinhphu.vn/?pageid=27160&docid=214590) khi chọn opt-in và rút đồng ý. Đây là cơ chế kỹ thuật, không phải chứng nhận tuân thủ pháp luật. Người vận hành cần rà chính sách, vùng dữ liệu/bên xử lý, đối tượng sử dụng và nghĩa vụ thực tế trước khi bật; không mặc định mã ngẫu nhiên luôn nằm ngoài phạm vi dữ liệu cá nhân.

Giữ env multiplayer/LiveKit của hướng dẫn trước; chưa cấu hình dịch vụ thật. Không dùng tên VITE_* cho analytics salt hoặc LiveKit secret.

## Triển khai, chi phí và rollback

Không thêm provider analytics/chart package. Có request event sau opt-in, lookup phụ đề khi đổi audio và đọc báo cáo khi Admin yêu cầu; không fetch mỗi frame hoặc theo từng cue. Avatar dùng geometry cache. Vẫn cần đo FPS, bandwidth, CAS conflict, dung lượng document và chi phí Supabase trên staging.

1. Snapshot source/dữ liệu an toàn, giữ nguyên hash/tài khoản. Upload đủ danh sách mới trên baseline multiplayer.
2. Chạy Node 22 typecheck/build/tests và staging; không dùng key production trong fixture.
3. Reuse app_documents/RLS service-role-only; không seed/migrate credential. SQL 003 chỉ tạo function cleanup, chưa thực thi. Quản trị viên tự xét duyệt và áp dụng.
4. Tự cấu hình lịch POST /api/experience/cleanup với Bearer CRON_SECRET; function chỉ service_role được gọi. Xác nhận xóa quá hạn hoạt động trước khi bật analytics. Local adapter cũng có cleanup. Codex không tạo cron.
5. Kiểm chứng browser/mobile: tất cả preset, tutorial không đổi ván, cue chính xác/không che nút, consent/withdraw, lọc/CSV; đối chiếu chuyên môn rồi mới công bố phụ đề.
6. Rollback analytics: tắt ANALYTICS_ENABLED trước, giữ withdraw/cleanup nếu còn dữ liệu cần xử lý; không xóa bảng. Hoàn nguyên UI/runtime đồng bộ. Có thể ngừng published phụ đề nhưng không sửa audio. Không reset Admin hoặc tài nguyên game.

Chưa push/deploy/chạy SQL hoặc ghi Supabase production. Chưa kiểm chứng browser hai người, voice thật, analytics thật, layout mobile thật hoặc xác nhận audio bởi chuyên gia. Tests code/HTTP/fixture không được tính là người dùng thật.
