# Multiplayer thử nghiệm có giới hạn truy cập — 01/12/2026

## Phạm vi và cấu hình

Chơi ngay giữ luồng hiện tại. Chơi với bạn bè mặc định khóa ở cả UI và backend; không đăng ký/cấp mã tự động công khai. Chỉ Admin/Super Admin có quyền operations.edit được quản lý mã. Đăng nhập, kiểm tra session, nguồn yêu cầu và phân quyền dùng hệ thống CMS hiện có.

Người vận hành tự cấu hình **MULTIPLAYER_ACCESS_SECRET** bằng bí mật ngẫu nhiên tối thiểu 32 ký tự trên backend. Không dùng VITE_*, không ghi vào repository, không dùng chung với secret analytics/LiveKit. Thiếu cấu hình sẽ từ chối multiplayer (503), không tự mở. MULTIPLAYER_ENABLED vẫn phải được người vận hành đặt đúng; đợt này không đổi bất kỳ biến môi trường Production nào. Đổi secret làm hết hiệu lực cookie và digest PIN cũ; cần tạo lại mã sau khi đổi.

Không thêm dependency trực tiếp, bảng SQL hay migration. Dữ liệu nằm trong document store hiện có: `mp-access-codes-v1`, `mp-limit:access:*`, `mp-limit:access-links:*`. Trên Vercel, dùng CloudStore/Supabase app_documents hiện hữu, không dùng RAM từng function. Cần xác minh quyền bảng chỉ backend service role được đọc/ghi và cleanup mp-limit đang hoạt động. Không cấp public SELECT cho registry; Codex chưa xác minh RLS Production.

Mã 6 số tạo bằng crypto.randomInt, gồm cả số 0 đầu. Mỗi đợt 1–50 mã, tối đa 500 mã lưu, không giới hạn số lần dùng hợp lệ. Chỉ trả plaintext ngay response tạo mã cho Admin; danh sách sau đó che mã. Sao chép và cấp riêng cho người được mời; không bỏ vào link/ảnh công khai. Quên mã thì tạo mã mới. Không cần và không có API giải mã PIN cũ.

Digest là HMAC-SHA256 có bí mật server: PIN có ít entropy nên không dùng SHA-256 trần. Registry/audit không lưu plaintext. Audit gồm thời điểm, tài khoản Admin, thao tác và ID mã; lượt dùng là số lần xác thực, không phải số người. Ghi chú không nên chứa dữ liệu cá nhân hay bản sao PIN. Tổng lượt dùng không phải analytics công khai và không tự bật tracking; cần đưa việc quản lý quyền thử nghiệm vào hồ sơ dữ liệu hiện hữu.

Xác thực tạo cookie HttpOnly, Secure trên Production, SameSite Strict, path `/api/multiplayer`, thời hạn tối đa 8 giờ và không vượt hạn mã. Payload được ký, có ID phiên ngẫu nhiên/version mã. Không lưu quyền bằng localStorage. Mọi API phòng, info/join/action/pose/voice-token/realtime-token kiểm tra chữ ký, hạn và trạng thái mã. Chỉ status/xác thực mã là public; cleanup nội bộ cần CRON_SECRET. Link mời giữ ID phòng, không có PIN, vẫn yêu cầu người nhận mở khóa.

Chống đoán mã: 20 lần/nguồn HMAC trong 15 phút và 120 lần tổng/15 phút, ghi store CAS dùng chung các instance. Không lưu IP thô trong bộ đếm. Không hạn chế số lượt sử dụng suốt đời. Đây là phòng thủ cho nhóm thử nghiệm nhỏ; người dùng chung NAT hoặc tấn công tổng có thể phải chờ. PIN dùng chung vẫn có nguy cơ bị chuyển tiếp: không coi mã là danh tính cá nhân hay bảo đảm tuyệt đối không chia sẻ.

Tắt/thu hồi/xóa tăng version hoặc loại bản ghi, từ chối cookie cũ. Bật lại mã không phục hồi cookie cũ. Thu hồi tìm các phòng đã liên kết, loại thành viên dùng mã và yêu cầu SFU ngắt cả identity voice và pose. Provider lỗi: slot/quyền đã bị thu hồi, lệnh removal lưu trong room và được thử lại, không báo giả ngắt thành công.

## Kick, slot, chia bài và audio

Tối đa 9 slot; **bot do chủ phòng chọn**, không tự bổ sung sau khi kick/rời. Chỉ host được kick người thật khác; backend chặn tự kick và quyền giả. Ban gắn player ID và access-session cũ; xóa cookie rồi xin một grant hoàn toàn mới không phải cơ chế xác minh danh tính ngoài đời. Không tuyên bố ngăn được người cố ý đổi danh tính nếu vẫn có mã dùng chung.

Bài do backend chia một lần. Chuẩn hóa bộ ba bằng sắp xếp ID rồi loại trùng; có thể trùng 1–2 quân giữa các bộ. Kiểm tra ảnh/audio/publication bằng bộ tạo deck hiện có. Với Bình Định chỉ dùng thẻ lớn có liên kết đã công bố; không tự chế thẻ mới. Client nhận duy nhất hand của mình; điểm/cờ tổng được đồng bộ riêng. Reconnect giữ bài, tạo lại barrier audio của lượt hiện tại, không đổi kết quả đã chốt.

Kho tài nguyên local hiện tại: Hội An 11 quân/165 bộ ba khác nhau, đủ 9 slot. Bình Định 6 quân/**1 thẻ lớn hợp lệ**, chỉ đủ 1 bộ khác nhau. Phòng Bình Định nhiều vị trí sẽ nhận lỗi có kiểm soát; nhóm phải bổ sung/công bố thẻ thật trong CMS trước khi chơi nhiều người tại map này. Không sửa dữ liệu/audio/đường dẫn ảnh để giả đủ tài nguyên.

Nút Sẵn sàng mở khóa AudioContext và media từ hành động người dùng, gửi xác nhận audio rồi backend đặt đúng chòi. Khi mọi người sẵn sàng/đúng vị trí, tự chia bài và chuẩn bị lượt. Client preload audio đúng URL/revision, tất cả xác nhận xong thì server hẹn trước 4 giây. Nghe hết và ACK toàn phòng mới mở cửa sổ báo trúng 5 giây; tự chuyển lượt sau khi giải quyết cờ. Không còn cần nút Start/Next trong luồng bình thường. Endpoint cũ vẫn có kiểm quyền/idempotency để tránh chia lại hoặc rút hai lượt.

Audio chưa sẵn sàng/autoplay lỗi: barrier giữ công bằng, không âm thầm bỏ người chậm. Sau 30 giây có thông báo và thao tác thử lại; thiếu thời lượng/tài nguyên báo lỗi thay vì phát nhầm hoặc tự cấp cờ. Server scheduler được kích hoạt bởi các poll/action CAS, không dùng timer RAM bắt buộc trên Vercel. Không có client thì không ép tiến lượt. Voice là kênh riêng, kết nối chủ động mặc định nghe bật/mic tắt, không xin mic trước khi người dùng bật, không ghi âm.

## Giới hạn thu hồi token LiveKit

JWT voice/pose giảm còn 2 phút. Removal gửi revokeTokenTs rõ ràng; trên **LiveKit Cloud** có cơ chế token revocation của provider, tránh khoảng đệm thời gian. Với **LiveKit self-hosted**, removeParticipant không mặc nhiên vô hiệu JWT đã cấp: người cố tình giữ JWT có thể thử nối lại tới khi token hết hạn. Backend không cấp token mới cho phiên bị kick/thu hồi và client chính thức tự ngắt, nhưng không tuyên bố thu hồi tức thời mọi cached JWT trên self-hosted. Cần SFU có kiểm tra admission/revocation tương ứng hoặc xác minh LiveKit Cloud trước yêu cầu thu hồi provider nghiêm ngặt.

Nguồn chính thức đã đối chiếu: [Token grants](https://docs.livekit.io/frontends/reference/tokens-grants/), [Participants](https://docs.livekit.io/intro/basics/rooms-participants-tracks/participants/), [RoomService API](https://docs.livekit.io/reference/other/roomservice-api/). Không thực hiện removal hay đổi cấu hình SFU Production.

## Hiệu năng, mobile và tên

Giữ điều khiển local trong render loop, data channel tối đa 10 Hz, HTTP pose khoảng 2 giây và heartbeat, không ghi mỗi frame vào DB. Poll phòng bình thường 1 giây, chuẩn bị 400 ms, báo trúng 250 ms, tab ẩn 5 giây. Bỏ cấp Vector3 mới cho remote lerp mỗi frame; giải phóng material/held-card/label khi remote rời, giữ geometry dùng chung; remote không đổ shadow động riêng. DPR thấp và preset low mặc định cho coarse pointer hoặc bộ nhớ được trình duyệt báo <=4GB; lựa chọn người dùng đã lưu được giữ. Không tắt các thành phần gameplay để tăng FPS.

Nameplate chỉ có chữ kem và nét tối mảnh, không nền/khung. Glyph khoảng 14 CSS px, sizeAttenuation tắt và scale theo FOV/chiều cao viewport nên camera gần không phóng đại; tên quá 20 ký tự hiển thị dấu …, không sửa tên gốc. Dùng 1 sprite mỗi tên, depthTest bật, thu nhỏ/fade theo khoảng cách. Self theo đầu rig, thấy ở góc 3, ẩn ở góc 1; Unicode NFC. Gợi ý xoay ngang chỉ trong game, tự ẩn khi landscape, đóng được và lưu dismiss trong session; reduced-motion được tôn trọng. Không dùng API ép xoay. Nút HUD coarse-pointer tối thiểu 44px và safe area; bảng bài compact ở viewport hẹp.

## Bằng chứng QA local và những gì chưa xác minh

Node 22.23.5: chạy typecheck, build và toàn bộ tests; kết quả cuối ghi trong UPLOAD_TO_GITHUB.md. Native ESM regression vẫn thực sự emit backend, bỏ loader tsx, tái hiện ERR_IMPORT_ATTRIBUTE_MISSING của bản cũ rồi xác nhận 3 endpoint trả 200 sau sửa. Tests mới gồm PIN/roles/CSRF/brute force/expiry/revoke/tamper/API gate, provider retry, kick, tự bắt đầu/audio barrier, 50 lượt chia mỗi cấu hình 1–9 slot cho mỗi map, bài riêng và reconnect.

Browser thật hai origin local `127.0.0.1` và `localhost` với cookie riêng, backend kho JSON tạm và file media thật chỉ đọc. Không mock media playback/clock. Đã đi qua: tạo PIN tại CMS; cùng PIN dùng 2 lần; invitation bị chặn trước unlock; giữ room ID/avatar; tự chia 2 bộ khác nhau; phát hết Hương 48s, mở cửa sổ báo trúng, tự phát lượt tiếp 44.3s và các lượt sau. Quan sát báo trúng UI hết cửa sổ trước lúc thao tác; không tính click đó là PASS. Claim/Hô Tới/bot thắng được integration tests kiểm tra.

Đợt đo liên tục thứ hai: lệch đầu phát 1.874 ms (48s) và 0.501 ms (44.3s). Đợt đầu đo 3.185 ms nhưng bị HMR khi đang sửa source nên không dùng để chứng minh nghe hết. RTT phòng UI 3–5 ms. Mẫu rAF hai scene: p50 ~16.7 ms, p95 ~16.9–17.1 ms, trung bình ~16.67–17.14 ms (~58.4–60 FPS) ở các khoảng 20 giây; không dùng mẫu khi dialog chặn JS hoặc lúc tải mới. Không có số đo trước sửa tương đương để khẳng định phần trăm cải thiện.

Kick UI có xác nhận: client kia mất quyền, slot còn 1 người/0 bot, link/session cũ báo đã mời ra. Thu hồi mã CMS đưa client đang chơi về modal quyền hết hạn. Solo vào không cần PIN, tên Nguyễn An QA hiện ở góc 3; viewport 390px có gợi ý và đóng hoạt động sau sửa pointer-events. Đây là kiểm tra responsive trên máy tính, **không phải iPhone/Android vật lý**.

SFU local được thử với LiveKit server localhost: signaling có phản hồi nhưng ICE không thiết lập kết nối (host loopback/candidate filtering trong môi trường browser); không giả lập PASS. Vì vậy chưa đo được latency chuyển động qua data channel hay end-to-end voice audio/mic trong đợt này. Voice mặc định và cleanup có unit tests; không dùng chúng thay bằng chứng voice qua Internet. Không có 5 người thật/5 thiết bị/3G/4G, không khẳng định đã hết lag trên Production. Cần nhóm test lại cả 5 người với TURN/ICE/provider thực tế, iOS Safari và Android Chrome, rồi đo FPS, RTT, jitter/motion và audio skew. Không đổi cấu hình bảo mật browser để ép thử thành công.

Bằng chứng không chứa PIN/token/credentials nằm ngoài source tại `../CHOIOI_MULTIPLAYER_QA_20261201` (audio/frame observations). Không upload thư mục QA vào Production.

## Pháp lý và bảo toàn đợt analytics

Đây chỉ là phạm vi mời thử nghiệm, không quảng bá multiplayer đại trà, không cho khách công khai xin mã. PIN **không thay thế** giấy phép, đăng ký/thông báo hoặc nghĩa vụ pháp lý nếu thuộc diện điều chỉnh. Đánh giá kỹ thuật: multiplayer có nhiều người tương tác qua server nên cần đối chiếu nhóm G1; solo hiện chủ yếu tính ván trên trình duyệt, backend phục vụ tư liệu/CMS/analytics, cần xác định có tương tác gameplay với server không trước khi kết luận G2 hay nhóm khác. Chữ “solo”, “nghiên cứu”, miễn phí hoặc khóa mã không tự quyết định phân loại.

[Nghị định 147/2024/NĐ-CP trên Chính phủ](https://vanban.chinhphu.vn/?classid=0&docid=211654&pageid=27160) xác nhận ban hành 09/11/2024, hiệu lực 25/12/2024; [Công báo gốc](https://congbao.chinhphu.vn/tai-ve-van-ban-so-147-2024-nd-cp-43155-52693?format=pdf#page=71) và [CSDL toàn văn Điều 37](https://vbpl.moj.gov.vn/bovanhoathethao/Pages/vbpq-toanvan.aspx?ItemID=171689) là nguồn để nhóm/chuyên gia đối chiếu. CSDL trả 502 trong lần đọc trực tiếp này, PDF Chính phủ là scan; không tuyên bố đã xác minh toàn bộ chuỗi sửa đổi và thủ tục hiện hành. Cần chuyên gia/cơ quan có thẩm quyền chốt phân loại, tư cách cung cấp và thủ tục trước phát hành; không kết luận sản phẩm đủ điều kiện.

Giữ nguyên docs/LEGAL_PRIVACY_SECURITY_AUDIT_2026.md, consent v2, default tracking off, privacy review gate, Excel/CSV, nội dung thương hiệu và Firebase lazy load của đợt trước. Chưa có email tiếp nhận dữ liệu do người vận hành cung cấp; không tự bịa. Chưa bật ANALYTICS_PRIVACY_REVIEWED và không coi PIN là giải quyết các mục pháp lý/privacy đang mở.
