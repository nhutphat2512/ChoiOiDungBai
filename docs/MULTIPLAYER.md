# Multiplayer 9 slot và voice tùy chọn — 29/11/2026

Cập nhật điều tra 503 và idempotency: xem [MULTIPLAYER_503_AND_ASR.md](MULTIPLAYER_503_AND_ASR.md). Response production đã xác định nhánh MULTIPLAYER_ENABLED tắt; chưa thay env/deploy. Code mới có khóa click và createRequestId, HTTP local và hai client browser đã tạo/join/start cùng phòng.

## Tình trạng thực tế của đợt này

- Giai đoạn 1–2: đã viết backend phòng bền vững, guest session, liên kết mời, đồng bộ chuyển động và ván chơi, quản lý chủ phòng/reconnect, cùng bot có thẩm quyền. Đã kiểm thử bằng HTTP với các client có cookie riêng và hai Express instance dùng chung kho thử. Chưa chạy hai trình duyệt WebGL hoặc hai thiết bị thật.
- Giai đoạn 3: đã nối LiveKit client/server SDK, cấp token giới hạn đúng phòng và microphone, hai công tắc độc lập, âm lượng, người đang nói, mute từng người, cleanup track và yêu cầu ngắt người đã rời phòng ở dịch vụ. Chưa có LIVEKIT_URL/API_KEY/API_SECRET trong cấu hình được kiểm tra, nên chưa kết nối dịch vụ voice thật. Không tạo credential hay báo đã nghe/nói thành công.
- Giai đoạn 4: đã bổ sung tóc, tay áo, quần, túi và biểu cảm mắt cùng preview/đồng bộ. Xem cập nhật EXPERIENCE_FEATURES.md.
- Giai đoạn 5–6: đã bổ sung công cụ phụ đề/runtime cue, tutorial và analytics opt-in/dashboard. Nguyên văn vẫn chờ kiểm chứng, analytics chưa bật thật; không báo cả sáu giai đoạn đã kiểm chứng production.

**Mặc định tính năng online bị khóa bằng cấu hình**, tránh bật dịch vụ mới và phát sinh ghi/chi phí khi chỉ upload source. Chơi đơn vẫn có thể được chọn mà không cần tài khoản hoặc kết nối phòng.

## 9 slot: nguồn chuẩn duy nhất

`REQUIRED_PLAYERS = 9` trong `src/multiplayer/protocol.ts`, dựa trên 9 chòi hiện có. ID slot là chỉ số 0–8 (UI hiển thị Chòi 1–9); ID người chơi/bot là định danh khác, không được tạo trùng.

| Người thật | Bot | Tổng |
| --- | --- | --- |
| 1 | 8 | 9 |
| 2 | 7 | 9 |
| 3 | 6 | 9 |
| 4 | 5 | 9 |
| 5 | 4 | 9 |
| 6 | 3 | 9 |
| 7 | 2 | 9 |
| 8 | 1 | 9 |
| 9 | 0 | 9 |

`fillBots` chạy trên server, giữ người thật trước, chỉ tạo bot cho slot thiếu và bỏ bot dư. Browser chỉ dựng nhân vật từ snapshot được server gửi, không tự phát sinh danh sách bot. Người thứ 10 bị từ chối. Người mới thay một bot; vào lại bằng cùng guest cookie không lấy thêm slot. Chủ phòng có thể đổi hai chỗ trước ván.

Người rời phòng chờ được thay bằng đúng một bot. Trong ván, thẻ/matched/kết quả của slot được giữ khi mất kết nối và khi chuyển bot. Grace 45 giây, được đánh giá trên server khi có request; browser foreground gửi heartbeat liên tục, background giảm tần suất. Chủ phòng mất kết nối quá grace được chuyển cho người thật còn lại có chỉ số slot nhỏ nhất. Chủ cũ trở lại không tự giành quyền. Nếu không còn người thật, phòng đóng an toàn; phòng đã đóng không tự chuyển thành chơi đơn. Phòng hết hạn sau 2 giờ.

Người mới vào giữa ván chỉ nhận một slot bot sẵn có cùng thẻ và cờ hiện tại, không chia lại ván. Người reconnect giữ lại slot/cùng hand theo ID guest cũ, kể cả khi bot đã tạm điều khiển. Không reset kết quả để ưu tiên người thật. Tất cả 9 nhân vật game xuất hiện ở chòi tương ứng khi ván bắt đầu; NPC văn hóa/khán giả ngoài ván không được tính là các slot này. Chiếu và khán giả Hội An vẫn giữ; Bình Định không thêm chiếu.

## Kiến trúc và bảo mật

- Cloud: `app_documents`, các key `mp-room:*`, `mp-session:*`, `mp-presence:*`, `mp-limit:*`. Không dùng bộ nhớ của Function để giữ trạng thái quan trọng, không dùng localStorage làm database phòng.
- Phòng chứa deck/thứ tự hô/thẻ/cờ/kết quả có thẩm quyền. Compare-and-set theo revision (predicate ngắn, không nhét snapshot lớn vào URL) serialize các thao tác ready/start/next/claim/reward/host/bot. Hai request đồng thời không được chia một slot hoặc rút hai quân cho cùng lượt. Thứ tự tương lai không gửi về client.
- Presence/pose nằm ở document riêng cho từng người, tránh mọi người tranh ghi cả ván. GET chỉ commit document ván khi state machine/host/slot thực sự đổi. CloudStore có bulk read để gom các presence vào một request tới PostgREST. Poll không ghi lại nguyên ván chỉ để cập nhật heartbeat.
- Local: adapter file atomic rename trong `data/multiplayer` hoặc PERSISTENT_DATA_DIR tương ứng, chỉ hỗ trợ **một Node process**. Dùng CloudStore cho nhiều serverless instance. Tests chứng minh phòng/guest session còn đọc được sau khi tạo adapter và HTTP server mới.
- Guest dùng cookie riêng `choioi_player`, random 32 byte, HttpOnly/SameSite Strict/Secure trên production, 8 giờ. Token thô không lưu trong database, chỉ lưu digest. Không tạo tài khoản Admin, không nhận role từ người chơi và không gửi credentials/session CMS ra snapshot.
- Room code 12 ký tự base64url, entropy 72 bit, không có directory liệt kê phòng. Mã/link là quyền mời vào phòng riêng; ai có link có thể xin vào nếu còn bot/slot. Không phải cơ chế mật khẩu riêng hoặc đăng nhập cá nhân.
- Kiểm tra origin/cross-site; giới hạn tạo session/phòng, join, poll, pose, action, voice token. Vị trí kiểm tra finite, biên map, trần độ cao, enum animation, sequence và tốc độ tối đa. Client không gửi kết quả thắng hoặc cấp cờ.
- Đây chưa phải hệ thống chống gian lận vật lý đầy đủ: server không chạy toàn bộ collider Three.js. Xe và teleport nhanh tắt trong multiplayer để tránh hiển thị vị trí không được chấp nhận; chơi đơn giữ nguyên các tính năng này. Có thể đi bộ tới photobooth/bến để dùng thao tác gốc. Việc thả đèn/chụp ảnh là tương tác tại thiết bị, chưa broadcast toàn bộ đạo cụ thế giới.

### Đồng bộ và băng thông

Snapshot qua HTTPS mỗi 500 ms khi đang mở, 5 giây khi tab ẩn. Gửi pose tối đa 4 Hz, giảm còn khoảng 5 giây khi đứng yên và không tạo request chồng từ cùng pose sender. Remote rig nội suy vị trí/hướng quay, dừng animation di chuyển khi presence cũ. Không truyền geometry. Danh mục hình quân bài lấy khi join/action, poll dùng `cards=0` và tái sử dụng danh mục đã nhận; không gửi toàn bộ văn bản/variant câu thai trong snapshot chuyển động.

Đây là transport HTTP cho quy mô thử nghiệm nhỏ, có độ trễ tối thiểu khoảng chu kỳ poll cộng mạng/database. Không tuyên bố đã đạt FPS, độ trễ hoặc chịu tải production. Khi 9 người đều di chuyển, trần từ cấu hình client là khoảng 3.240 HTTP request/phút/phòng (pose + poll), chưa tính action, voice signaling và retry; mỗi API có thể phát sinh nhiều thao tác database. Khi đứng yên lưu lượng giảm rõ rệt. Cần đo trên staging cùng vùng Supabase/Vercel, theo dõi bandwidth, request rate, CAS conflict và hóa đơn trước khi mở công khai.

Đã khảo sát [Supabase Realtime authorization](https://supabase.com/docs/guides/realtime/authorization): Broadcast/Presence private cần policy và xác thực channel riêng; không thể chỉ dùng mã phòng như quyền client ghi kết quả. Có thể thay transport pose bằng private Broadcast sau này nhưng vẫn giữ server-authoritative gameplay. [Tài liệu Vercel](https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections) mô tả WebSocket/instance/reconnect và nhu cầu shared state; kiến trúc này không dựa vào giả định một instance có bộ nhớ dùng chung cho tất cả người chơi.

## Luật và audio

Không đổi `BaiChoiGameEngine` chơi đơn, quân bài hoặc audio gốc. Online đọc `deckFromResources`/`plaquesFromResources` từ thư viện đã xuất bản. Nếu không đủ dữ liệu, trả lỗi rõ ràng; không âm thầm dùng ván solo hoặc lời hô giả. Tư liệu DEMO được ghi nhãn, không gọi là câu thai truyền thống. Bình Định có tư liệu thật phải có thẻ lớn đủ liên kết 3 quân như chế độ hiện hữu.

Chia 3 quân theo cách xoay vòng/bộ thẻ hiện có; bộ tư liệu nhỏ có thể dùng trùng thẻ. Thứ tự hô và variant audio được server chọn một lần. Hương Hội An vẫn ưu tiên bản mở hội liên tục nếu có. Các client dùng cùng URL và server timestamp; có nút cho phép/nghe lại nếu autoplay bị chặn. Audio không bị ghi đè, cắt hoặc thay bằng TTS.

ACK audio của người thật là tín hiệu pacing từ browser, không phải bằng chứng kiểm chứng lời hô. Sau khi các người thật ACK, server mở cửa sổ báo trúng 5 giây; có giới hạn chờ 10 phút để không treo ván vô hạn. Client không thể ACK để tự nhận cờ. Chỉ claim quân hiện tại có trên thẻ mới hợp lệ; server cấp cờ duy nhất/lượt. Giữ cơ chế pacing NPC nhập môn của source: ưu tiên bot đang gần đủ cờ, phần slot bot được cấp tối đa còn lại trong nhịp hai cờ sau các người thật báo đúng. Người đủ 3 cờ được xét thắng; nếu cùng đủ trong một nhịp, ưu tiên người thật rồi chỉ số slot để chốt một kết quả nhất quán. Đây là quy tắc mở rộng của **mô phỏng nhập môn**, không được trình bày là luật địa phương đã xác minh. Không ép thứ tự hô để chủ phòng tự thắng.

Host quyết định bắt đầu, gọi lượt tiếp sau khi đóng cửa sổ claim, trao thưởng minh họa và ván mới; không quyết định nội dung quân hoặc tự khai thắng. Cờ trên remote rig, thẻ HUD và phần thưởng đều đọc cùng snapshot.

### Phụ đề: không công bố lời chưa đối chiếu

Kiểm kê local (không phải Supabase production): 118 resource, có 11 chant Hội An published, 9 chant Bình Định published và 1 chant Bình Định review. 21 chant có text/source/verification, nhưng các trường này không tự chứng minh đó là transcript khớp từng đoạn audio. Chưa đối chiếu chuyên môn nên **không công bố phụ đề mới, không khẳng định chính xác 100%**. Công cụ cue/kiểm chứng phụ đề và tutorial đã được bổ sung ở đợt tiếp theo; xem EXPERIENCE_FEATURES.md. Không gửi transcript chưa xác minh trong snapshot online để dùng nhầm như phụ đề.

Analytics opt-in/dashboard đã có trong source ở đợt tiếp theo nhưng chưa bật production; không tạo lịch sử giả. Fixtures không được tính là người dùng thật.

## Voice độc lập với audio game

Dependencies: `livekit-client` 2.25.0 và `livekit-server-sdk` 2.20.1, khóa bằng `pnpm-lock.yaml`. Chỉ import server SDK ở backend. Không có secret trong frontend.

- Không tự connect voice và không tự xin quyền microphone khi vào phòng.
- Nút **Kết nối voice** cho phép nghe, microphone vẫn **Tắt**. Nút **Micro: Bật/Tắt** chỉ điều khiển publish microphone. Nút **Voice: Bật nghe/Tắt nghe** chỉ mute đầu ra voice tại máy này. Hai trạng thái không kéo theo nhau.
- Volume voice riêng, local mute từng người và nhận diện speaking từ SDK. Voice nhỏ hơn trong lúc hô để nghe câu thai; không thay gain/mute của AudioManager game.
- Từ chối microphone, thiếu env hoặc đứt voice chỉ hiển thị lỗi voice; không đổi ván/gameplay. Có thể thoát voice riêng.
- Leave/unmount/đóng phòng dừng track microphone, disconnect SDK, tháo audio elements và xóa listener/output thuộc controller cũ. SDK event đến muộn không được gắn audio từ phòng cũ vào phòng mới.
- `POST /api/multiplayer/rooms/:id/voice-token` cần guest cookie và membership đang sống. JWT 5 phút, opaque participant UUID, grant chỉ room `choioi-<id>`, microphone, subscribe; không camera, không publish data, không record/admin. Bot không nhận token.
- Khi leave, bị thay bot sau grace hoặc đóng phòng, backend yêu cầu removeParticipant/deleteRoom đúng phòng khi LiveKit được cấu hình. Không tìm thấy participant không xem là lỗi. Nếu dịch vụ không xác nhận thu hồi, báo 503 dù state slot đã cập nhật; client vẫn tự stop track. Không cam kết thu hồi provider thành công trong outage.
- Token expiry kiểm soát tham gia ban đầu, không tự đảm bảo ngắt phiên đang kết nối: xem [LiveKit token lifecycle](https://docs.livekit.io/frontends/reference/tokens-grants/). Cần kiểm chứng token revocation/reconnect/removeParticipant với cấu hình LiveKit thật, đặc biệt nếu tự host.
- Không gọi recording/Egress. Quản trị viên phải giữ recording/auto-Egress tắt tại provider. LiveKit xử lý metadata mạng theo chính sách riêng, không đồng nghĩa không có log hạ tầng. Chưa có voice theo khoảng cách.

## Cấu hình, triển khai và rollback — do quản trị viên thực hiện

Không có key nào được tạo tự động. Những env mới hiện chưa có trong file/process được kiểm tra:

```dotenv
MULTIPLAYER_ENABLED=true
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
CRON_SECRET=
```

`MULTIPLAYER_ENABLED` bật API phòng. Ba biến LiveKit lấy từ dịch vụ thật, chỉ đặt ở server; URL wss và HTTPS cho production. `CRON_SECRET` là secret riêng cho housekeeping, không dùng lại password Admin hay service-role key. Không đặt những secret này dưới tên `VITE_*` và không upload `.env`.

1. Sao lưu source và dữ liệu CMS/credentials an toàn. Cài đúng lockfile bằng pnpm 10.28.0/Node 22; không trộn lockfile npm mới. Upload đồng bộ các nhóm runtime trong `UPLOAD_TO_GITHUB.md`.
2. Staging: bật MULTIPLAYER_ENABLED với Supabase thử hoặc chạy local một Node process với thư viện thử. Không nhập credential production vào fixtures. Core không cần table/schema mới; bảng app_documents/RLS hiện có phải vẫn chặn anon/authenticated và chỉ service_role được ghi.
3. SQL `002_multiplayer_cleanup.sql` chỉ bổ sung function housekeeping, không seed/xóa dữ liệu khi tạo function. Chỉ người quản trị tự xem xét và chạy ở môi trường phù hợp. Endpoint `POST /api/multiplayer/cleanup` yêu cầu `Authorization: Bearer <CRON_SECRET>`. Tự đặt lịch gọi định kỳ từ dịch vụ cron nếu cần. Không có cron được Codex tự tạo. Local adapter có cleanup tương ứng. Room/session/presence/rate-limit hết hạn sẽ được xóa; không chạm credentials/CMS/tài nguyên văn hóa. SQL chưa được thực thi ở production.
4. Thiết lập LiveKit thật, kiểm tra HTTPS/mobile, allow microphone theo thao tác người dùng, auto-Egress tắt, billing/quota và firewall. Không bắt buộc cấu hình voice để chơi nếu chỉ bật rooms.
5. Trước khi mở production, tự xác nhận hai trình duyệt/thiết bị khác nhau: link mời, 2 người + 7 bot, đủ 9 người → 0 bot, người thứ 10 bị chặn, cùng quân/cờ/kết quả, host mất mạng/reconnect, leave/close, room isolation, microphone bị từ chối, mute riêng, tắt nghe không mất hô và giải phóng mic. Đo FPS/latency/bandwidth/CAS conflicts, không thay bằng unit tests.
6. Rollback: tắt MULTIPLAYER_ENABLED, thông báo các phòng đang chơi dừng, giữ solo/CMS. Hoàn nguyên cùng tập frontend/backend/package/lock/manifest về snapshot trước; ngắt room LiveKit đang tồn tại theo quy trình quản trị. Có thể drop riêng function cleanup nếu cần; không xóa app_documents hoặc reset hash Admin. Không xóa CMS/Storage văn hóa để rollback multiplayer.

**Codex chưa deploy, push GitHub, chạy SQL/migration hay thay đổi dữ liệu Supabase thật.**

## Kiểm thử và phần chưa kiểm chứng

Typecheck, production build, toàn bộ tests được chạy trên Node 22. Integration tests dùng HTTP thật với cookie riêng, hai Express instance và kho tạm; kiểm tra 1–9 người, vào đồng thời, bot nhường/refill, người thứ 10, reconnect, host, cùng call/flags, bot thắng, duplicate action, room/voice authorization và lưu bền sau restart. Voice unit tests dùng SDK adapter giả lập, không mở microphone thật. Grant JWT được ký/xác minh bằng secret fixture và không kết nối provider.

Chưa kiểm chứng: hai browser WebGL/thiết bị thật, âm thanh qua LiveKit, mobile mic permission, token revocation thực, Supabase/Vercel production, SQL cleanup trên Supabase, FPS và tải/chi phí thực tế. Không đánh dấu những phần này PASS. Build có cảnh báo bundle lớn; LiveKit client nằm cùng chunk lazy game nên cần đo tải lần đầu khi triển khai.
