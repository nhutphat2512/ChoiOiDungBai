# Multiplayer, bot tùy chọn và realtime — 30/11/2026

Tài liệu này thay quy tắc cũ tự lấp đủ 9 slot. Lịch sử 503/ASR ở MULTIPLAYER_503_AND_ASR.md chỉ là bằng chứng đợt trước; không dùng các con số bot lịch sử làm luật hiện tại.

## Slot và thẩm quyền

Phòng có tối đa 9 vị trí. Tạo phòng: 1 người thật, 0 bot. Host gửi action `bots` với số lượng nguyên trong 0..(9−người thật), chỉ ở lobby. Server tự chọn các chỗ trống và tạo ID bot duy nhất; không tin danh sách nhân vật do browser gửi. Bớt bot giữ nguyên những bot/chỗ còn lại. Phòng 2 người + 3 bot có 5 vị trí, được bắt đầu khi mọi người thật sẵn sàng; không cần đủ 9.

Người mới chỉ vào chỗ trống trong lobby, không đuổi bot hoặc người thật. Phòng đầy có bot: host bớt bot rồi mời lại. Người thứ 10 bị từ chối. Rời/timeout lobby để trống chỗ, không sinh bot. Không thêm/xóa bot giữa ván. `validateSlots` chỉ kiểm tra sức chứa và ID/seat duy nhất, không tạo bot.

Trong ván, người mất kết nối giữ nguyên ID, chỗ và hand/matched; sau grace 45 giây đánh dấu departed, không biến thành bot. Chủ phòng chuyển cho người còn hoạt động. Rejoin bằng guest cookie cũ phục hồi vị trí/góc từ checkpoint server khi dựng lại local player và giữ cùng hand, không chia lại bài; người mới chờ ván sau. Không còn người thật hoạt động thì đóng phòng; không khôi phục phòng đã đóng. Ván mới bỏ các vị trí departed. Thời hạn phòng/session vẫn do backend kiểm tra.

Quân bài, lượt hô, claim/cờ, người thắng, host, bot và giai đoạn ván vẫn đi qua backend + CAS. Không đưa logic thắng/thua vào data channel. Audio gốc và quy tắc nhập môn hiện có được giữ nguyên. Đây là mô phỏng nhập môn, không khẳng định là toàn bộ luật địa phương đã xác minh.

## Chuyển động

Luồng cũ: PUT pose → đọc session/giới hạn/room/presence → CAS PostgREST → GET room/presence của người khác. Một pose phải qua nhiều vòng database; PUT còn khóa chờ request trước, poll tiếp theo chờ response trước. Vì vậy không có giới hạn độ trễ render theo interval 250/500ms. Chưa có trace production đủ để phân rã chính xác 30–60 giây thành từng truy vấn; không coi giả thuyết này là số đo server.

Luồng mới: `MotionTransport` dùng LiveKit Data Channels, topic choioi.pose.v1, gói lossy <512 bytes, tối đa 10 lần/giây. Local player phản hồi ngay. Remote rig dùng nội suy vị trí/góc ngắn nhất và hoạt ảnh từ snapshot mới. Không gọi React setState theo từng packet. Bỏ gói ngoài phòng/không thuộc thành viên, sai tọa độ, sequence cũ, quá nhanh hoặc vượt bước di chuyển; gói trễ không kéo nhân vật ngược lại. Mất packet giữ snapshot gần nhất, idle sau khi stale; reconnect xóa buffer. Server pose checkpoint tối đa mỗi 2 giây vẫn kiểm tra biên và vận tốc; không ghi mỗi frame. Poll room hiện có chỉ giữ đồng bộ game/presence và fallback chậm khi mất realtime, không là transport nhanh.

Token do API `/realtime-token` cấp sau kiểm tra guest session/thành viên/grace, identity `pose-<guest-id>`, room `choioi-<room-id>`, hạn 5 phút. Không tin ID do packet tự khai; receiver lấy identity đã xác thực từ LiveKit. Token cần publisher grant để LiveKit thông báo participant/data connection; motion client không gọi getUserMedia hoặc publish media. Media grant chỉ microphone như voice, không camera/screen; không dùng token này cho quyết định game. Đây là kiểm tra giảm gian lận ở lớp hiển thị, không phải server relay xác nhận từng packet. Leave/close thu hồi cả identity voice và pose qua RoomServiceClient, client tự disconnect; token ngắn hạn không bảo đảm thu hồi tức thì nếu provider đang lỗi.

Không dựng WebSocket server dài hạn bên trong Vercel Function. LiveKit là SFU/dịch vụ realtime bên ngoài. Không có credential thì game vẫn hoạt động qua API, nhưng hiển thị “Chuyển động trực tiếp chưa sẵn sàng”; không hứa realtime khi chưa cấu hình.

## Voice

VoiceController kết nối khi người dùng bấm nút, micro mặc định tắt. Nút micro và nút nghe độc lập, volume riêng; không đụng âm thanh hô thai. Có trạng thái connecting/connected/error và reconnect. Rời khi token còn pending sẽ hủy kết nối, không mở micro muộn; dispose dừng track và audio elements. SDK active speakers cập nhật nhãn người nói. Không có recorder/egress trong ứng dụng.

Voice dùng identity guest gốc, motion dùng identity pose riêng để bật/tắt voice không cắt chuyển động. Khi voice bật sẽ có hai participant LiveKit cho một người thật; phòng 9 người có thể dùng tới 18 participant. Cần tính cả hai trong participant-minutes/quota. Tắt nghe chỉ mute output voice, không tắt hô thai hoặc micro.

## Cấu hình LiveKit Cloud và Vercel — quản trị viên tự làm

1. Đăng nhập [LiveKit Cloud](https://cloud.livekit.io/), tạo/chọn project. Trong project Settings/API keys lấy WebSocket project URL (`wss://…livekit.cloud`), API key và API secret của cùng project. Không dùng secret mẫu local.
2. Vercel → đúng Project → Settings → Environment Variables, thêm `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` ở Environment cần triển khai (Production/Preview). Không thêm tiền tố VITE_, không đưa key/secret vào source, ảnh chụp hoặc frontend. Redeploy sau khi cấu hình. Codex không thực hiện những thay đổi này.
3. Backend multiplayer còn cần `MULTIPLAYER_ENABLED=true`, SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY server-only, app_documents/CAS hiện có. Không cần migration hoặc schema mới cho bản này.
4. Kiểm tra API create/join và `/realtime-token`; trong panel thấy “Chuyển động trực tiếp”. Bật voice, trạng thái connected, micro vẫn tắt; hai người tự bật mic để kiểm tra nghe hai chiều, mute mic/voice riêng, volume, denied permission và reconnect/leave.
5. Kiểm tra hai thiết bị qua Internet/TURN ở vùng gần nhau; đo từ thao tác đến frame remote, không dùng số đo localhost thay cho production. Mục tiêu thông thường 200–300ms chỉ được xác nhận sau đo. Nếu lỗi, xem status/body và Runtime Logs, không hiển thị secret.

Chi phí/giới hạn: LiveKit Cloud có quota theo gói, participant-minutes và data transfer; hai connection/người có thể tăng usage. Không đăng ký gói, tạo project hoặc phát sinh thanh toán trong đợt sửa này. Kiểm tra quota và giá hiện hành tại [LiveKit pricing](https://livekit.io/pricing) trước mở công khai; không ghi một giá cố định chưa xác minh. Tự host cần máy chạy SFU, TLS/TURN/cổng media và vận hành, không dùng Vercel serverless làm SFU.

Nguồn chính: [Data packets](https://docs.livekit.io/transport/data/packets/), [Projects](https://docs.livekit.io/reference/developer-tools/livekit-cli/projects/). Chọn lossy vì pose mới thay pose cũ; không dùng lossy để gửi kết quả ván.

## HUD và camera

`GamePanels` giữ một active panel: room/menu/help/rules/settings. M/H mở menu/hướng dẫn, Esc đóng và trả focus; không kích hoạt M/H khi đang nhập. Mở panel mới thay panel cũ, click ngoài đóng popover. Panel phòng desktop tối đa 350px, mobile bottom drawer, giới hạn chiều cao/cuộn nội bộ. Không có dropdown lặp cho từng bot, chỉ host có stepper bot. Các nút hô/claim theo ngữ cảnh vẫn dùng được khi roster đóng.

Camera chỉ ẩn headGroup/neck của rig local ngay trước render; tóc/phụ kiện đầu nằm dưới group này, không thay NPC/remote. Prop cầm tay thu nhỏ ở camera mắt, trở lại tỷ lệ đầy đủ ở góc ba/photobooth. Khi vào ghế online, camera lấy yaw ghế thay vì giữ góc orbit cũ. Label remote dùng sprite canvas tái sử dụng, chữ nhỏ không bảng nền, ẩn khi xa 22m, không có label self.

## Bằng chứng kiểm thử và giới hạn

- Unit/API: slot 1–9 người đều 0 bot ban đầu, host bot/giới hạn/quyền, join/leave không tự sinh bot, bắt đầu chưa đủ 9, reconnect giữ hand, token scope và voice optional. CloudStore chạy qua HTTP contract fixture, không phải Supabase production.
- Backend local thật: kho đĩa tạm, nguồn media local, lifecycle có bot do host thêm rõ ràng. Không đọc/ghi dữ liệu production.
- LiveKit Server 1.13.11 biên dịch từ source chính thức, chạy local; hai rtc-node 1.2.3 client thật và phòng thứ ba: 60/60 packet hai chiều, p50 1.70ms, p95 3.33ms, max 4.63ms, phòng khác 0 packet; reconnect giữ 2 thành viên server. Số đo packet sau warmup, cùng máy, không gồm interpolation/khung hình/browser/mạng Internet. `scripts/check-livekit-local.ts` có thể chạy lại, kết quả không phải SLA.
- Browser local: đã tạo 0 bot, client khác join, host thêm 3 bot, bắt đầu 5/9; menu thay roster. Đã quan sát camera mắt không đầu khi ngồi/cầm bài và khôi phục đầu ở góc ba, tên remote trong scene. Drawer ở viewport 390px đo DOM left24/right366, rộng342, cao439, cuộn nội bộ602/437px. Chưa hoàn tất mọi tổ hợp hai map/solo/mobile touch/photobooth trực quan.
- IAB WebRTC tới SFU local chưa kết nối thành công; không ghi PASS browser realtime hoặc độ trễ hiển thị. Thử Chrome native bị gián đoạn bởi thao tác người dùng. Không tự suy ra lỗi production đã hết từ transport native.
- **CHƯA KIỂM CHỨNG** voice người thật/micro hai thiết bị qua LiveKit Cloud, realtime/latency production hoặc Supabase production. Chưa có credential Cloud được sử dụng; không deploy/thay env/SQL. Giữ tách bạch các mức PASS.

QA local: `scripts/preview-multiplayer-local.ts` chỉ bind localhost, kho tạm; có thể truyền LIVEKIT_* của SFU localhost qua process env, không đọc .env production. Công cụ rtc-node chỉ cài bên ngoài source để chạy script QA, không thêm dependency của app/Vercel. Dùng SDK/transport thực nhưng không giả vờ đã kiểm tra lời nói qua microphone.

## Hotfix gameplay/audio 30/11/2026

Chi tiết nguyên nhân, protocol chuẩn bị → lịch server → actual ended/ACK → cửa sổ claim, timing manifest, HUD/fullscreen root, leave/seat và giới hạn QA tại [GAMEPLAY_HOTFIX_2026-11-30.md](GAMEPLAY_HOTFIX_2026-11-30.md). Tài liệu hotfix thay mô tả audio/ACK cũ nếu khác nhau; số đo LiveKit ở trên thuộc lần QA trước, không phải phép thử production trong đợt hotfix. Bản cuối có 194 tests; không nâng ASR nháp thành phụ đề công bố.
