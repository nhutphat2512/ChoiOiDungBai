# Chính sách quyền riêng tư — đối chiếu nội dung và việc cần hoàn thiện

> **Cập nhật giao diện cuối:** Đã xóa hoàn toàn khung lựa chọn thống kê, các nút và trạng thái. Luồng trackExperience không gọi kênh có mã trình duyệt nữa, kể cả có đồng ý cũ; chỉ đếm tổng hợp. Hàm/API rút đồng ý cũ giữ để xử lý dữ liệu đã gửi và quyền yêu cầu qua email trong chính sách. Không bật lại thu thập có định danh khi không có UI lựa chọn.

> **Bổ sung 01/12/2026:** Có thêm kênh cộng số lượt theo ngày, không cookie/ID/IP/URL/tên hoặc lịch sử cá nhân trong nội dung ứng dụng lưu. Trang chính sách mục 4 đã cập nhật; lựa chọn cho luồng có định danh nằm trong phần mở rộng. Xem [AGGREGATE_TRAFFIC_AND_PERFORMANCE.md](AGGREGATE_TRAFFIC_AND_PERFORMANCE.md). Các kết luận guard/consent dưới đây vẫn áp luồng tùy chọn; không coi bản rà soát trước là xác nhận pháp lý cho mọi xử lý của hạ tầng. Các mục danh tính/bên nhận/quốc gia/log/backup/trẻ em còn cần hoàn thiện.

Rà soát ngày 01/12/2026, source ChoiOiDungBai_V2. Đây là ghi nhận rà soát source và nguồn luật, không phải chứng nhận tuân thủ hoặc xác nhận cấu hình Production. Nội dung công khai nằm tại `/quyen-rieng-tu`, email `choioidungbai@gmail.com` do chủ dự án cung cấp. Không tự điền tên trường, tổ chức bảo trợ, pháp nhân hoặc cá nhân chịu trách nhiệm chưa được xác nhận.

## Nguồn pháp luật đã đối chiếu

- [Luật 91/2025/QH15 — bản Công báo chính thức](https://congbao.cdnchinhphu.vn/CongBaoCP/VanBan/2025/6/45578/57730-1-2025971-97291-2025-qh15.pdf): hiệu lực 01/01/2026. Điều 3–4, 9–10, 20–21, 24: mục đích, minh bạch, lựa chọn tự nguyện, quyền dữ liệu, chuyển xuyên biên giới và bảo vệ trẻ em. Không coi mục đích đồ án là miễn nghĩa vụ; không diễn giải mọi xử lý dữ liệu trẻ em đều chỉ cần người đại diện. Công bố/tiết lộ riêng tư của trẻ từ đủ 7 tuổi cần đồng ý phù hợp của cả trẻ và đại diện.
- [Nghị định 356/2025/NĐ-CP](https://vanban.chinhphu.vn/?docid=216387&pageid=27160), hiệu lực 01/01/2026; [bản Công báo](https://congbaocdn.chinhphu.vn/180507251028987904/2026/1/17/cong-bao-so-18-ngay-18-01-46924signed-1768637757042330005940.pdf). Đối chiếu cơ chế đồng ý, yêu cầu của chủ thể, hồ sơ và trách nhiệm xử lý. Không đưa hướng dẫn triển khai kỹ thuật vào chính sách cho khách.
- [Nghị định 392/2026/NĐ-CP](https://chinhphu.vn/?classid=1&docid=220055&orggroupid=2&pageid=27160), ban hành 20/10/2026, hiệu lực **15/11/2026**, sửa đổi cả Nghị định 356 (Chương VII). [Thông cáo văn bản tháng 10/2026 của Chính phủ](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/11/tcbcvbqppl10.2026bh.signed.pdf). Không dùng nguyên hướng dẫn thủ tục cũ khi lập hồ sơ; người vận hành cần đối chiếu toàn văn sửa đổi cho thủ tục cụ thể. Đã đọc Chương VII trên [bản scan chính thức](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/10/392_2026_nd-cp_20102026-signed.signed.pdf), dùng nhận dạng chữ và xem trang 31: Điều 42–47 sửa các Điều 17–20, 25–26 của Nghị định 356, liên quan phối hợp quản lý, nộp/thẩm định/cập nhật hồ sơ và thủ tục chứng nhận. Khi có nghĩa vụ nộp hồ sơ, áp dụng biểu mẫu, đầu mối và thời hạn mới theo trường hợp cụ thể; không coi thay đổi chính sách là đã hoàn tất hồ sơ.
- [Luật An ninh mạng 116/2025/QH15 — bản chính thức](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/01/luat116-2025.pdf), hiệu lực 01/07/2026; xem Điều 16 về bảo vệ trẻ em và Điều 44 về hiệu lực. [CSDL quốc gia](https://vbpl.moj.gov.vn/botaichinh/Pages/vbpq-vanbanlienquan.aspx?ItemID=187039&Keyword=) hiện gắn nhãn hết hiệu lực một phần nhưng phần lịch sử/liên quan chưa trả đủ thông tin khi kiểm tra, trong khi cổng Bộ Công an ghi còn hiệu lực. Vì vậy không tuyên bố toàn bộ bản gốc còn nguyên; cần làm rõ phần thay đổi khi thẩm định pháp lý trước triển khai các hoạt động liên quan.

Các quyền hình ảnh, đời sống riêng tư và trẻ em còn cần được xem xét theo [Bộ luật Dân sự 91/2015/QH13](https://vanban.chinhphu.vn/?classid=&docid=183188&pageid=27160) và [Luật Trẻ em 102/2016/QH13](https://chinhphu.vn/default.aspx?docid=184566&pageid=27160); mục đích truyền thông không tự cho phép công bố ảnh/giọng nói/thông tin riêng của người khác. Không tự kết luận về giấy phép trò chơi: việc phân loại pháp lý chức năng tương tác cần dựa hoạt động vận hành thực tế, không chỉ nhãn “đồ án”. Không có mua bán/đặt cược trong phần code được rà soát và không áp mẫu doanh nghiệp trò chơi thương mại. Cần phân loại riêng chức năng nhiều người theo [Nghị định 147/2024/NĐ-CP và lịch sử sửa đổi 116/2026/NĐ-CP](https://vbpl.moj.gov.vn/bothongtin/Pages/vbpq-lichsu.aspx?ItemID=171689&Keyword=), xem [thủ tục/điều kiện trò chơi G1 của cơ quan quản lý](https://www.abei.gov.vn/thu-tuc-hanh-chinh-ttdt/thu-tuc-cap-quyet-dinh-phat-hanh-tro-choi-dien-tu-g1-tren-mang/118664). Không tự kết luận miễn trừ vì miễn phí hoặc đồ án; chưa xác định điều kiện vận hành thực tế nên không tự thêm xác thực tuổi/tài khoản hay cam kết giấy phép vào trang.

## Dữ liệu thực tế trong source

| Hoạt động | Bằng chứng source | Nội dung chính sách |
|---|---|---|
| Nhân vật cá nhân | ExperienceGateway lưu tên/ngoại hình vào `choioi-avatar-v1` trên trình duyệt | Không cần tài khoản chơi cá nhân; ghi nhớ lựa chọn; tránh thông tin nhạy cảm |
| Multiplayer | server/multiplayer.ts, protocol.ts: tên, avatar, vị trí/pose, trạng thái sẵn sàng, ván; người cùng phòng nhận bản room view | Có chia sẻ thông tin nhân vật cho cùng phòng; link có thể chuyển tiếp; không hứa phòng là bí mật tuyệt đối |
| Phiên/cookie | Phiên người chơi 8 giờ; cookie cùng site; session Admin tối đa 8 giờ; access PIN có phiên riêng theo hạn code | Cookie cần cho phiên, không đồng nhất với thống kê tùy chọn |
| Phòng hết hạn | TTL phòng 2 giờ và gia hạn khi hoạt động; API từ chối phòng hết hạn; migration 002 cleanup tùy vận hành | Không nói “xóa ngay sau 2 giờ”; hết hạn truy cập khác xóa vật lý |
| Voice | VoiceController: mic=false, bật có chủ động; disconnect dừng track; server cấp quyền theo phòng | Không ghi âm trong ứng dụng; phân biệt tắt mic/tắt nghe; không bảo đảm người nghe không tự ghi |
| Photobooth | photobooth.ts/capturePhoto: WebGL/canvas → PNG download; không camera thật, không API upload ảnh người chơi | Ảnh tạo trên thiết bị, không tự tải lên; thông tin thống kê photo_success có thể gửi nếu đồng ý |
| Analytics | analytics.ts + experienceApi.ts: client đòi đồng ý đúng phiên bản; server đòi enabled+privacyReviewed+salt; event/map/mode/visitor/session, không tên/voice/photo | Không ẩn danh tuyệt đối, không bắt đồng ý để chơi, không coi số trình duyệt là số người |
| Rút đồng ý | chooseAnalytics(false): dừng gửi đồng bộ, gọi withdraw nếu có visitor; API bỏ liên kết visitors trong 90 ngày, giữ số đếm và marker chống gửi lại | Không nói rút đồng ý xóa mọi bản ghi hoặc toàn bộ số đếm; lỗi mạng thông báo thử lại |
| Hạn lưu analytics | Báo cáo chỉ 90 ngày, expiresAt gắn document; migration 003 + cleanup cần được vận hành | 90 ngày là phạm vi dữ liệu báo cáo hiện tại, không hứa mọi backup tự xóa đúng hạn |
| Bên thứ ba | index.html dùng font từ xa; SocialPostCard ảnh từ URL ngoài, iframe khi mở; cloud/auth/voice phụ thuộc nhà cung cấp | Nêu nhóm nhận, mục đích, kết nối ngoài và khả năng xử lý ở nước ngoài; không phủ nhận việc nhận IP/thông tin kết nối |

Tên nhà cung cấp/cấu hình/chìa khóa/database/thuật toán không xuất hiện trong nội dung trang chính sách dành cho khách. Tài liệu nội bộ này giữ thông tin kỹ thuật cần thiết cho người vận hành. Không có secret trong tài liệu hoặc gói.

## Thông tin người vận hành cần hoàn thiện

Các mục dưới đây **chưa được chứng minh từ source**; không coi chính sách mới đủ để bật tracking hoặc chứng minh mọi luồng xử lý hợp pháp:

1. Xác nhận tên pháp lý, tư cách và địa chỉ liên hệ của tổ chức/cá nhân thực sự quyết định hoạt động xử lý. “Dự án Chòi Oi Đúng Bài” và email là thông tin đã được cung cấp, chưa thay thế danh tính bắt buộc khi pháp luật yêu cầu.
2. Lập danh sách bên xử lý/nhận dữ liệu theo pháp nhân thực tế, địa chỉ/quốc gia, vai trò, mục đích, loại dữ liệu, thời hạn, bên xử lý phụ; hợp đồng và nơi đặt dịch vụ. Source có Vercel, Supabase, LiveKit, Firebase/Google cho Admin, font Google và ảnh/nội dung Facebook/TikTok có thể nhận kết nối. Tên sản phẩm trong code không xác nhận được pháp nhân ký hợp đồng hoặc vùng triển khai. Công khai phần danh tính/nơi xử lý bắt buộc trong thông tin bổ sung ngay mục 6 hoặc văn bản liên kết dễ truy cập sau khi xác minh; không dùng yêu cầu “ẩn tên nhà cung cấp” để bỏ thông tin bắt buộc. Hiện mục 6 nói rõ chi tiết chưa xác nhận, không bịa tên hay quốc gia.
3. Xác định luồng chuyển dữ liệu ra nước ngoài, cơ sở áp dụng, đánh giá tác động/hồ sơ và thủ tục theo 91/356 đã sửa bởi 392; kể cả các chức năng cần thiết, không chỉ analytics. Không giả định sự đồng ý thống kê bao trùm mọi luồng này.
4. Xác nhận việc chạy housekeeping, thời gian lưu nhật ký, backup, thư liên hệ và phản hồi quyền dữ liệu. Chưa xem tài khoản/hợp đồng/cấu hình Production, không tự đặt hạn xóa hoặc SLA giả.
5. Xác minh dịch vụ voice thực tế không bật ghi âm bên ngoài ứng dụng; chính sách chỉ khẳng định ứng dụng không có chức năng ghi âm. Kiểm tra cả nhật ký bên cung cấp.
6. Đánh giá đối tượng trẻ em, yêu cầu đồng ý/đại diện và biện pháp phù hợp trước khi cho trẻ sử dụng chức năng có xử lý/chia sẻ dữ liệu; source chưa có xác minh tuổi/đại diện. Lời khuyến nghị không thay thế biện pháp cần thiết. Không tự thu thêm ngày sinh/giấy tờ trong task này.
7. Thông báo thay đổi quan trọng, thực hiện lại đồng ý nếu đổi mục đích/phạm vi; trang có ngày cập nhật và hướng dẫn, chưa tạo bài trong Lịch sử cập nhật Production. Không tự bật `ANALYTICS_PRIVACY_REVIEWED` hoặc biến môi trường nào.

## Phạm vi chỉnh sửa và kiểm tra

Chỉ sửa nội dung/render PrivacyChoice, CSS trang privacy và regression nội dung; giữ nguyên analytics.ts, server analytics, cookie/session, voice, multiplayer, photobooth, Admin và hotfix cập nhật. Không thay đổi phiên bản consent để tái sử dụng cho mục đích rộng hơn. Footer/route hiện có được giữ, không tạo trang trùng, nút nổi hoặc popup.

Kết quả typecheck/build/tests và đối chiếu main cuối cùng nằm trong UPLOAD_TO_GITHUB.md và audit. Browser localhost đã xem desktop và viewport mobile 390×844: đủ 10 mục, không tràn ngang, email mailto đúng, từ chối/rút đồng ý phản hồi đúng; chưa kiểm điện thoại vật lý. QA local có analytics được mở riêng để kiểm nút; việc này không thay đổi source guard hoặc cấu hình Production.

## Đối chiếu main mới

Main `76f405b56e61a1e88761658d94b17e10025247e4` có đầy đủ gói 23 file trước. Ngoài phạm vi policy, main rút gọn title và description trong index.html; đã đồng bộ chính xác hai giá trị này vào V2 để không upload ghi đè metadata mới bằng bản cũ. Test metadata dùng title hiện tại trên main; index.html khớp byte main và không nằm trong gói upload. Không thay đổi cơ chế tải font, analytics hay nội dung game.
