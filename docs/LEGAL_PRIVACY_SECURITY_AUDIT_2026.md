# Rà soát pháp lý, quyền riêng tư và bảo mật — Chòi Oi Đúng Bài

Ngày thực hiện: 30/11–01/12/2026, Asia/Ho_Chi_Minh. Phạm vi source V2 và đọc công khai `https://choioidungbai.vn`, `https://www.choioidungbai.vn`. Không pentest gây tải, không đổi môi trường, không đăng nhập/ghi dữ liệu Production, không chạy SQL. Đây là rà soát kỹ thuật có đối chiếu nguồn pháp luật, không phải chứng thư tuân thủ hay ý kiến pháp lý có thẩm quyền.

## Kết luận vận hành

Đã triển khai code thống kê có đồng ý theo policy v2, dashboard dùng API thật, chống trùng, xuất XLSX/CSV, rút đồng ý, tên thương hiệu và nội dung hiển thị. Không chọn phương án thống kê tự động không cần đồng ý: request qua hạ tầng có IP, mã ngẫu nhiên có thể liên kết và mã IP băm để hạn chế lạm dụng; chưa có cơ sở để khẳng định dữ liệu hoàn toàn không định danh.

Production quan sát 30/11: `/api/health` báo storage Supabase; `/api/experience/config` trả analyticsEnabled=false và policy v1. Không đọc được giá trị bí mật hay trạng thái bảng/quyền/cron từ API này. Không được suy diễn rằng salt thiếu, RLS sai hoặc database hỏng. Frontend cũ còn khóa cứng `publicTrackingSuspended() => true` và không mount PrivacyChoice, đủ giải thích việc không gửi thống kê từ client này. Không có lịch sử nào được tạo bù.

Code mới chỉ mở tiếp nhận khi ANALYTICS_ENABLED=true, ANALYTICS_SALT đủ 32 ký tự và ANALYTICS_PRIVACY_REVIEWED=true. Chốt cuối phải do đơn vị vận hành đặt sau khi xác nhận chủ thể vận hành, bên xử lý/vùng dữ liệu, quy trình quyền chủ thể, trẻ em, đánh giá tác động/chuyển dữ liệu khi áp dụng và tác vụ xóa hoạt động. Codex không bật những biến này. Consent không thay thế các nghĩa vụ tổ chức khác.

## Căn cứ và tình trạng xác minh

- [Luật 91/2025/QH15, trang Chính phủ](https://chinhphu.vn/?docid=214590&pageid=27160&typegroupid=3), [bản Công báo](https://congbao.cdnchinhphu.vn/CongBaoCP/VanBan/2025/6/45578/57730-1-2025971-97291-2025-qh15.pdf): hiệu lực 01/01/2026. Đã đọc nội dung định nghĩa, quyền chủ thể, nguyên tắc, đồng ý và rút đồng ý (đặc biệt Điều 2–4, 9–14). Thiết kế chọn đồng ý riêng cho mục đích cải thiện website, không coi im lặng là đồng ý. Không đồng nhất băm/mã hóa với khử nhận dạng không thể liên kết.
- [Nghị định 356/2025/NĐ-CP](https://vanban.chinhphu.vn/?docid=216387&pageid=27160), [Công báo và tệp gốc](https://congbao.chinhphu.vn/van-ban/nghi-dinh-so-356-2025-nd-cp-468371.htm): xác minh metadata hiệu lực 01/01/2026. Bản PDF tải được là 71 trang scan, không trích được toàn văn; cổng CSDL/toàn văn và bản DOCX có lỗi truy cập. Chưa xác nhận toàn bộ thủ tục/thời hạn chi tiết hay mọi sửa đổi từ nguồn đọc được; cần chuyên gia đối chiếu bản hiện hành trước bật Production.
- [Luật 116/2025/QH15](https://vanban.chinhphu.vn/?classid=1&docid=216499&pageid=27160&typegroupid=3): metadata Chính phủ xác nhận hiệu lực 01/07/2026. [Bộ Công an](https://vanban.bocongan.gov.vn/co-so-du-lieu-van-ban/luat-an-ninh-mang-1768902649) ghi còn hiệu lực, trong khi [CSDL Bộ Tư pháp](https://vbpl.moj.gov.vn/botuphap/Pages/vbpq-thuoctinh.aspx?ItemID=187039) hiển thị hết hiệu lực một phần. Chưa giải quyết được phạm vi điều khoản sửa đổi, không kết luận bản gốc còn nguyên vẹn.
- [Nghị định 333/2026/NĐ-CP](https://vanban.chinhphu.vn/?docid=219244&pageid=27160): hướng dẫn Luật An ninh mạng, hiệu lực 19/08/2026; cần đối chiếu nghĩa vụ theo loại hình. [Thông tin Bộ Công an](https://mps.gov.vn/chinh-sach-phap-luat/bai-viet/chuan-hoa-cong-tac-quan-ly-xac-thuc-tai-khoan-va-bao-ve-an-ninh-mang-tren-khong-gian-so-1788941772) hỗ trợ xác định các nhóm vấn đề xác thực, nội dung và lưu trữ; không phải căn cứ ép khách đọc website đăng ký tài khoản.
- [Nghị định 343/2026/NĐ-CP](https://chinhphu.vn/?classid=1&docid=219391&pageid=27160): metadata hiệu lực 03/09/2026, phạm vi Bộ Quốc phòng/ngăn chặn xung đột thông tin; không tự áp nghĩa vụ chuyên ngành cho mọi trang văn hóa.
- [Nghị định 147/2024/NĐ-CP](https://vanban.chinhphu.vn/?classid=0&docid=211654&pageid=27160), [CSDL văn bản gốc](https://vbpl.moj.gov.vn/bovanhoathethao/Pages/vbpq-van-ban-goc.aspx?ItemID=171689): mốc hiệu lực 25/12/2024. Multiplayer có tương tác giữa người chơi thông qua máy chủ, nên phải được đánh giá riêng về phân loại trò chơi điện tử trực tuyến; chữ “nghiên cứu”, miễn phí hoặc không giải thưởng không tự tạo miễn trừ. Social Hub hiện dẫn/nhúng nội dung chính thức, chưa thấy chức năng người dùng công khai đăng bài; chưa có căn cứ tự coi toàn site là mạng xã hội.
- [Nghị định 356/2026/NĐ-CP](https://vanban.chinhphu.vn/?classid=1&docid=219465&pageid=27160&typegroupid=4): bãi bỏ một số nghị định, hiệu lực 01/12/2026; khác Nghị định 356/2025 về dữ liệu cá nhân. Không nhập nhằng hai số hiệu. Chưa đối chiếu toàn bộ chuỗi tác động từ phụ lục.
- [Cục Công nghiệp văn hóa và Bản quyền tác giả](https://cov.gov.vn/van-ban-phap-luat.html?id=14) có Nghị định 134/2026 sửa Nghị định 17/2023; [Luật sửa đổi SHTT trong CSDL](https://vbpl.moj.gov.vn/TW/Pages/vbpq-toanvan.aspx?ItemID=187492&Keyword=). Bản quyền tác phẩm, người biểu diễn, bản ghi và quyền hình ảnh phải kiểm tra riêng. Chưa xác minh đầy đủ chuỗi sửa đổi/hợp đồng cấp quyền cho toàn bộ tài sản.

## Phân loại mô hình

Hiện quan sát: trang truyền thông văn hóa, nội dung do quản trị viên công bố, catalog vật phẩm, mô phỏng solo và phòng multiplayer có voice. Không phát hiện checkout, thanh toán, ví/đổi thưởng hay marketplace trong source đã quét; không vì tên “Merchandise” mà tự xếp thành sàn TMĐT. Chưa đủ hồ sơ pháp nhân, giấy phép trò chơi/đăng ký chuyên ngành để kết luận miễn hay bắt buộc thủ tục nào. Cần luật sư phân loại phần multiplayer và đối tượng trẻ em trước mở rộng công khai. Không thu CCCD/số điện thoại để “cho chắc” khi chưa xác định nghĩa vụ.

## Luồng dữ liệu

| Thành phần | Dữ liệu website xử lý | Bên hạ tầng và điều chưa xác minh |
|---|---|---|
| Đọc trang | Yêu cầu HTTP, ngôn ngữ/giao diện lưu thiết bị; dữ liệu CMS cache | Vercel/CDN có IP, user agent, URL/log kết nối; chưa kiểm tra tài khoản quản trị, vùng và retention logs |
| Thống kê tùy chọn | Event enum, map/mode, event ID, browser/session ngẫu nhiên; server lưu HMAC, tổng theo ngày, consent policy/time | Supabase app_documents; không gửi IP thô trong body, nhưng server nhận IP và lưu HMAC rate bucket. Không khẳng định ẩn danh |
| Multiplayer | Tên hiển thị, avatar, phòng, lượt/bài/trạng thái, cookie cho phiên người chơi | Kho Supabase; room ID trong URL cần cho mời, không gửi analytics; API xác thực membership |
| Voice/realtime | Token theo phòng, kết nối, âm thanh khi tự bật micro | LiveKit nhận metadata mạng/media. Source không có ghi âm/Egress; chưa đọc setting/retention provider Production |
| CMS | Tài khoản, hash mật khẩu, cookie phiên, phân quyền, audit, upload | Supabase; tùy chọn Firebase/Google Admin thủ công; không log thông tin tài khoản ra console sau sửa |
| Photobooth | Canvas và file tải local | Source không upload ảnh để thống kê; các asset vẫn tải từ host/storage |
| Social/font | URL bài, ảnh từ bên ngoài, embed khi mở | Facebook/TikTok, Google Fonts nhận request. Không được coi đồng ý thống kê là đồng ý chung cho bên thứ ba |

## Danh sách phát hiện

| ID / nơi | Vấn đề và rủi ro | Căn cứ/nguồn | Trạng thái, file và khuyến nghị |
|---|---|---|---|
| P01 analytics frontend — cao về tính đúng | Khóa cứng và không có lựa chọn, dashboard thiếu dữ liệu | Source analytics/App; quy tắc consent Luật 91 | Đã sửa analytics.ts, PrivacyChoice.tsx, App.tsx. Không tự mở Production |
| P02 privacy — cao | Chưa có hồ sơ bên xử lý/vùng dữ liệu, pháp nhân và đánh giá tác động phù hợp | Luật 91, NĐ356/2025 | Chưa đóng pháp lý. Có notice tên người dùng xác nhận “Chòi Oi Đúng Bài”, email liên hệ từ source. Cần bổ sung thông tin pháp nhân/cá nhân chịu trách nhiệm, địa chỉ và nhà cung cấp thực tế |
| P03 retention — cao | Xóa 90 ngày phụ thuộc RPC/cron đã triển khai; source có SQL nhưng không chứng minh lịch chạy Production | Nguyên tắc giới hạn lưu; server/migrations/003_experience_analytics_cleanup.sql | Chưa kiểm chứng Production. Không bật privacy-reviewed trước xác nhận housekeeping, backup và logs; không hứa xóa toàn hạ tầng chỉ vì API withdraw thành công |
| P04 consent — trung bình | Cho phép mã cũ tiếp tục gửi sau rút/ghi đồng thời | Luật 91, quyền rút đồng ý; source | Đã thêm marker thu hồi, kiểm tra trước/sau daily CAS, dừng đồng bộ tab trước request, giữ mã khi lỗi để retry. Chỉ giữ marker chống tái nhận 90 ngày, không phải xóa sạch mọi metadata |
| P05 session/page views — trung bình | Render/reload/tab dễ làm tăng sai; session trước đây riêng tab | Source và định nghĩa đo | Đã dùng session chung 30 phút, Web Locks nếu hỗ trợ, event ID ổn định; test/browser thực. Không coi số ước tính là người tuyệt đối |
| P06 dashboard/export — trung bình | API lỗi không được hiển thị số 0 giả, bộ lọc mới không xuất bản cũ | Tính chính xác | Giữ setData(null)+alert khi lỗi; export khóa khi dirty filter, dữ liệu thật, 3 sheets, số dạng numeric, chống formula injection. ExperienceAnalytics/analyticsReport |
| S01 Firebase — trung bình | Boot probe tạo request tới Google ngoài nhu cầu khách; lỗi chứa uid/email/provider | Luật 91 minimization; source src/lib/firebase.ts | Đã bỏ probe, lazy initialize khi Admin dùng Cloud, auth observer chỉ mount khi Admin; lỗi chung không identity/payload |
| S02 dependency — cao/trung bình | grpc-js và uuid gián tiếp có advisory | GHSA bên dưới | Đã pin grpc-js 1.13.6 và exceljs>uuid 11.1.1 qua pnpm overrides; không đổi exceljs 4.4.0. Audit sau sửa: 0 lỗ hổng được registry báo, không đảm bảo không có lỗi chưa biết |
| S03 headers — trung bình | Source cấu hình Vercel thiếu một số headers | Phòng vệ trình duyệt | Đã thêm nosniff, referrer policy, SAMEORIGIN, chặn camera/geolocation, giữ microphone/fullscreen self trong vercel.json; chưa xác nhận headers mới trên Production vì chưa deploy |
| S04 auth/CSRF — cao nếu sai | Admin phải kiểm quyền backend, origin và cookie | Source adminAccounts/adminSecurity và tests | Kiểm tra có HttpOnly/Secure/SameSite, origin guard, quyền theo route; analytics cần backup.view, không cấp quyền mới. Chưa kiểm tra toàn bộ tài khoản/rules Production |
| S05 XSS/CORS — trung bình | Nội dung CMS/URL/nhúng có nguồn ngoài | Source React/socialExtractor/cloudSocial | Không thấy dangerouslySetInnerHTML trong source. Text React escape; social fetch giới hạn host/redirect/kích thước. Chưa pentest toàn bộ URL/asset nhập; tiếp tục allowlist và kiểm chứng MIME |
| S06 Supabase — cao nếu sai | Service-role là quyền máy chủ; RLS/storage grants thực tế không đọc được qua public API | server/cloudStore và migration hiện có | Không thấy secret service-role trong frontend khi quét chuỗi; cấu hình Firebase public không tự là secret. Chưa kiểm chứng RLS/bucket/backup Production; không tự sửa |
| S07 uploads/private — trung bình | Resource chưa publish cần auth; CMS images có URL public theo thiết kế | cloudResources/cloudCmsImages/gameResources | Có metadata/revision và kiểm signature khi hoàn tất upload. Không đưa tài liệu riêng tư vào thư mục ảnh công khai; cần audit quyền bucket trên hạ tầng |
| S08 voice — trung bình | Phải giới hạn token/membership và không ghi âm ngầm | multiplayer.ts, LiveKit SDK | Source kiểm người trong phòng, token room-bound và mic mặc định tắt; không đổi protocol. Không chứng nhận media routing/ghi âm provider Production |
| C01 nội dung/brand — thấp | Chuỗi cũ/thuật ngữ không mong muốn còn ở footer/loading/CMS cũ và alt chứa literal JSX | Yêu cầu biên tập | Đã sửa source, metadata; publicContent hiển thị tương thích CMS/cache mà không ghi/xóa Production, giữ URL/id/citation/source. Test NFC/case; App alt JSX sửa đúng |
| C02 logo — trung bình | Logo raster và khung photobooth có chữ cách điệu cần duyệt dấu OI ở artwork | Kiểm ảnh Logo.png; yêu cầu nhận diện | Không sửa ảnh gốc. Cần designer duyệt Logo.png, các bản logo và khung ảnh có chữ; không tuyên bố OCR toàn kho ảnh đã sạch |
| C03 bản quyền — cao nếu thiếu quyền | Có nguồn/verification không phải giấy phép dùng bản ghi/ảnh/người biểu diễn | Luật SHTT và quyền hình ảnh; nguồn Cục bản quyền | Local có 118 record (57 card,19 plaque,21 audio,21 chant), published không thiếu source/verification; chưa thấy hồ sơ license đầy đủ cho 157 file media public. Không tự gỡ hàng loạt; chủ dự án lập ledger quyền theo asset và giấy đồng ý người xuất hiện |
| C04 văn hóa — trung bình | Câu mô tả nhạc cụ/cách chơi dễ bị hiểu là quy chuẩn chung | docs/BAI_CHOI_CULTURAL_ASSET_AUDIT.md | Giữ phạm vi minh họa và đề nghị nghệ nhân rà soát; không xóa tài liệu nghiên cứu gốc hoặc sửa tên sách/trích dẫn |
| C05 dữ liệu công khai — trung bình | Bài social có điện thoại/người liên hệ sự kiện, khuôn mặt trong ảnh | Đọc trang Production | Có thể là liên hệ dự án đã chủ động công bố; chưa có căn cứ xác định rò rỉ nghiêm trọng để tự xóa. Cần xác nhận người có số/ảnh đồng ý, có kênh yêu cầu gỡ |
| L01 phân loại online — cao về thủ tục | Multiplayer/voice có thể phát sinh nghĩa vụ khác trang văn hóa tĩnh | NĐ147 và NĐ333; loại hình thực tế | Chưa kết luận giấy phép/đăng ký/xác thực/tuổi. Cần tư vấn theo mô hình; không tự bắt khách đăng ký/thu CCCD hoặc tuyên bố miễn trừ |
| L02 trẻ em — cao khi nhắm nhóm này | Consent dữ liệu trẻ em cần điều kiện riêng; source chưa có quy trình người đại diện kiểm chứng | Luật91/NĐ356 | Notice yêu cầu người chưa đủ điều kiện không bật; đây không thay thế parental consent. Giữ gate Production đến khi xác định audience và cơ chế phù hợp |

Advisory gốc: [uuid GHSA-w5hq-g745-h8pq](https://github.com/uuidjs/uuid/security/advisories/GHSA-w5hq-g745-h8pq), [grpc-js GHSA-m9gg-hp2v-232j](https://github.com/advisories/GHSA-m9gg-hp2v-232j), [grpc-js GHSA-f596-whhp-79r4](https://github.com/advisories/GHSA-f596-whhp-79r4). uuid được ExcelJS dùng v4, cảnh báo liên quan buffer ở v3/v5/v6; vẫn cập nhật bản CJS tương thích và kiểm tra workbook thực. Đây là đánh giá reachability theo source, không bỏ qua advisory chỉ vì chưa thấy exploit.

## Nghĩa vụ còn phải đóng trước Production analytics

1. Xác nhận danh tính/pháp lý đơn vị vận hành và email cho yêu cầu; người dùng đã xác nhận tên dự án, chưa cung cấp hồ sơ pháp nhân.
2. Lập bản đồ nơi lưu/chuyển dữ liệu thực tế của Vercel/Supabase/LiveKit/Firebase; ký/kiểm tra điều khoản bên xử lý; chuyên gia xác định hồ sơ đánh giá tác động và chuyển dữ liệu nếu áp dụng.
3. Xác nhận Cron cleanup 90 ngày, RPC và backup/log retention; thử trên staging có quyền phù hợp. Không chạy SQL Production trong đợt này.
4. Duyệt cách xử lý trẻ em và thời hạn phản hồi yêu cầu theo NĐ356 bản hiện hành. Có quy trình thủ công email cho truy cập/xóa/khiếu nại, không đòi thêm dữ liệu nhạy cảm quá mức để xác minh.
5. Duyệt phân loại multiplayer, quyền audio/ảnh, logo; không xem tests PASS là chứng minh hợp pháp.

## Phạm vi QA và giới hạn

Đã kiểm tra browser khách không đăng nhập → từ chối (không có thống kê) → đồng ý → API/kho JSON thật → dashboard → tải Excel/CSV. Refresh/nhiều tab giữ 1 page view và 1 session trong phiên; tạo phòng local thành công ghi room_created và room_joined đúng 1; rút đồng ý xóa visitor links, bộ đếm giữ lại. Workbook đã mở lại bằng ExcelJS, có ba sheet và số khớp dashboard. Đổi filter chưa Apply khóa export. Không seed số demo vào Production.

Đã kiểm tra browser title, các heading/alt/footer mới, mobile viewport; phát hiện/sửa lớp nền che privacy. Trình duyệt Production chỉ dùng để đọc: vẫn thấy chuỗi cũ, vì source mới chưa deploy. Không kiểm chứng một ván hoàn thành end-to-end hoặc voice Internet trong đợt này; tests gameplay/multiplayer/voice hiện có được chạy lại. Không xác nhận số liệu Production đã tăng. Không chứng nhận mọi dữ liệu trong CMS/media/embedded provider hợp pháp; bản ghi chưa đủ căn cứ gỡ được giữ nguyên.

## Kết quả chốt bản source

Node.js 22.23.5: typecheck PASS, production build PASS, 204/204 tests PASS. Regression ESM backend trên Node22 vẫn qua. `pnpm audit --prod --json` sau bản vá báo 0 info/low/moderate/high/critical tại thời điểm chạy; không phải cam kết tuyệt đối không còn lỗ hổng. Build vẫn cảnh báo chunk lớn và pnpm báo peer esbuild/Vite có từ trước; chưa mở rộng nâng cấp build stack ngoài phạm vi bản vá.

Có bộ bằng chứng tổng hợp ngoài source `../CHOIOI_PRIVACY_QA_20261201`: JSON chỉ có counts sau rút đồng ý và XLSX/CSV tái tạo từ chính bản ghi daily thật đó. Không chứa UUID/IP/room ID/session/token. File browser tải lần đầu đã được đọc và đối chiếu trực tiếp trước đó; bộ lưu bàn giao phản ánh trạng thái sau rút đồng ý, vì vậy session/unique là 0 còn counts giữ nguyên.
