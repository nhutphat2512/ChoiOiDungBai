# Hotfix gameplay multiplayer — 30/11/2026

## 1. Fullscreen mất HUD

Viewport simulator và HUD multiplayer là các phần tử anh em. Fullscreen/position fixed trên riêng viewport khiến HUD nằm ngoài fullscreen root hoặc bị phủ. `fullscreenRoot.ts` chọn ancestor `data-game-root` chứa cả hai; CSS fullscreen/expanded áp dụng root, viewport bên trong dùng relative. Escape thoát expanded và không gọi reset game.

## 2. Quân bài và hành động

`OnlineGameHud` luôn hiển thị ba ảnh quân, tên, cờ, giai đoạn lượt, quân vừa gọi, nút Báo trúng và đếm ngược cửa sổ server. Nút chỉ mở khi đúng phase, còn thời gian, có quân và chưa claim. Server kiểm tra lại toàn bộ; click sớm, claim trùng, quá hạn và Hô Tới sai điều kiện bị từ chối. Người đủ ba cờ có Hô Tới, server ghi nhận announced. Không đổi luật phân phối/cấp cờ hoặc nội dung quân.

## 3. Nguyên nhân audio lệch

Luồng cũ phát từ đầu lúc mỗi client nhận poll, tải và autoplay riêng; không có barrier chuẩn bị hoặc thời lượng đã kiểm tra. Client chậm có thể bắt đầu sau client nhanh nhiều giây. Timestamp nhận event không phải mốc phát chung. Chưa có trace từ hai máy production để phân rã thời gian tải, mạng và autoplay của sự cố đã báo.

## 4. Đồng bộ audio và quyền báo trúng

- Backend tạo UUID lượt, audio ID/revision, thời lượng được đo từ MP3 gốc. `chantAudioTiming.json` gồm 21 bản ghi duration/revision/SHA-256; đo lại bằng PyAV với `scripts/inspect-chant-timing.py`. Không đọc lời ASR làm transcript chính thức; không sửa byte audio.
- Client preload toàn bộ file, chờ canplay, kiểm tra duration, AudioContext và thử autoplay muted rồi gửi audio-ready. Chưa đủ người thì giữ preparing, hiển thị người chưa phát được và nút thử lại.
- Tất cả người đang hoạt động sẵn sàng: server hẹn giờ phát chung sau 4 giây. RoomClient ước lượng server clock từ RTT, tiến bằng performance.now; sửa đồng hồ máy không cấp quyền.
- Client dùng offset từ server để khởi phát và hiệu chỉnh drift. Nhận lượt muộn hơn 250 ms, lỗi phát hoặc buffering thật kéo dài hơn 350 ms: xin giữ/replay cả lượt với UUID mới, không âm thầm cắt nửa câu cho riêng người chậm. Waiting ngắn do seek đầu không restart lượt.
- Reconnect giữa câu giữ hand/cờ và replay lượt chưa giải quyết cho cả phòng. ACK cần đúng UUID và chỉ gửi sau media ended; backend còn kiểm tra đã qua duration và đủ ACK người hoạt động. Sau đó mới mở cửa sổ chung 5 giây bằng server time. Không có timeout 10 phút tự ép mở claim khi người khác chưa nghe xong.
- Audio revision chưa có timing hợp lệ bị chặn rõ ràng, không đoán duration. Phòng cũ thiếu metadata bị giữ, tạo lại phòng mới sau cập nhật. Cần cập nhật timing khi quản trị đổi bản thu/revision.
- Readiness/ACK là điều phối phát, không chứng minh vật lý người dùng đã nghe; trình duyệt độc hại có thể gửi readiness/ACK nhưng vẫn không thể claim trước server deadline hoặc tự cấp quân/cờ. Người giữ autoplay blocked có thể làm phòng chờ; host/leave/grace giải phóng người không hoạt động.
- LiveKit vẫn phục vụ motion/voice. Giai đoạn ván qua backend/CAS/poll; lịch hẹn 4 giây hấp thụ poll RTT. Không dùng lossy packet quyết định thắng.

## 5. Đo audio browser local

Hai phiên cookie độc lập: 127.0.0.1 và localhost, cùng backend kho tạm. Host tạo phòng 0 bot, khách join, host thêm 1 bot và bắt đầu 3/9. Cả hai thấy ba quân của mình. QA monitor quan sát actual media playing/currentTime/ended, không giả lập play hoặc clock.

Hương 48 giây: timeline-zero suy từ observedAt − currentTime là 1796020840658.031 và 1796020840658.478 ms, lệch **0.447 ms**. Hai ended ghi nhận 1796020888683.7/1796020888683.5 ms, duration đều 48. Lượt kế Đấu 22.4 giây: observed playing 1796021068725.7 tại currentTime .047935 và 1796021068733.8 tại .036864, timeline-zero lệch **19.171 ms**. Hai bên vào cùng phase claim, khách có Đấu thấy nút mở, host không có Đấu vẫn disabled. Click QA sau đó đã quá cửa sổ 5 giây nên không ghi nhận claim thành công bằng browser; claim hợp lệ/cờ được xác minh qua HTTP regression.

Đây là hai phiên browser **trên cùng máy**, không đo acoustic output/loa, không phải hai thiết bị Internet. Không tuyên bố đạt mục tiêu 150–250 ms trên production. QA observations chỉ bounded RAM của script localhost, không thêm endpoint production hoặc tracking người dùng.

## 6. Ghế và va chạm

Remote trước dùng animation ngồi ghế trong khi local ngồi sàn; nay cùng sit_floor. Khi vào ván lưu điểm đứng trước ghế; kết thúc đứng dậy phục hồi điểm đó. Solo tìm điểm thoát an toàn qua collision/ground hiện có. NPC nền dưới raised seat được chuyển tới điểm mặt đất không collision, tránh đứng ngay dưới người ngồi. Slot/ID duy nhất vẫn do server kiểm tra; không tạo avatar self remote. Không tắt collider hoặc đổi hình học chòi/thang.

Regression thực thi hai world Hội An/Bình Định và helper seat exit. Browser đã dựng phòng Bình Định 1 người+1 bot, bắt đầu 2/9 và quan sát ba quân/HUD/scene. Chưa kiểm tra trực quan mọi chòi, đứng dậy sau thắng và mọi transform remote hai map; không ghi PASS toàn bộ collision trực quan.

## 7. Thoát phòng

Menu có Rời phòng và Rời trải nghiệm. Rời phòng về sảnh online; rời trải nghiệm về chọn chế độ. Có xác nhận/chuyển chủ, ngắt motion/voice, pause audio, dọn world/listener. Nếu API leave lỗi, giao diện nói chưa xác nhận cập nhật phòng, thay vì báo đã giải phóng slot. Lobby giải phóng chỗ; giữa ván giữ hand/seat để reconnect theo quy tắc hiện có, không chia lại bài.

Browser local đã rời phòng về sảnh và vào lại cùng cookie: giữ 8 Tiền/Ba/Đấu và 0 cờ. Voice/SFU local không cấu hình trong phép thử này nên không coi đây là kiểm chứng microphone/LiveKit Cloud; cleanup được regression riêng.

## 8. Phụ đề

Menu hiển thị disabled, unchecked “Phụ đề — Đang triển khai” khi audio hiện tại chưa trả cue hợp lệ. Chỉ mở khi public API trả cue đã duyệt/công bố đúng revision. Overlay bám media time cho solo/online. Giữ nguyên 21 draft ASR/266 cue và quy trình CMS, không tự công bố hoặc tạo lời giả.

## 9. Kiểm thử cuối

Node.js 22: `npm run typecheck`, `npm run build`, `npm test` PASS **194/194**. Gồm ESM JSON/import closure, Excel/CSV/tracking, permission/slot, slow preload, autoplay, buffering/seek, clock, reconnect, UUID stale, early ACK/claim, deadline, winner, HUD/fullscreen helper, caption gating và world collision. Build còn cảnh báo chunk >500 kB; không thêm dependency ứng dụng.

## 10. Những phần chưa xác minh

Native Fullscreen API bị IAB từ chối/không hỗ trợ: đã quan sát CSS expanded chứa đủ ba quân và menu, Escape giữ nguyên bài, nhưng document.fullscreenElement không được cấp. Đã đo HUD ở viewport 390×844: left24/right356/top462.72/bottom776.72, đủ ba quân; expanded ngang 844×390: left12/right506/top69/bottom378, nằm trong viewport. Chưa kiểm tra native fullscreen trên Safari/Chrome thật, tablet, mọi kích thước và thao tác cảm ứng. Chưa có hai thiết bị Internet, mic/loa LiveKit Cloud hoặc production sau upload. Không deploy, push, SQL, thay env hoặc ghi Supabase production.

Sau upload: dùng Node22, kiểm tra runtime API; tạo **phòng mới** cho protocol audio mới, kiểm tra hai máy với media thực, throttle tải một máy, chặn autoplay/retry, reconnect, claim/cờ/Hô Tới, fullscreen/Escape, cả hai map và leave/voice. Không dùng số đo local thay production acceptance.
