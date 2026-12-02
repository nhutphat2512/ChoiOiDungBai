# FINAL 6 — Bỏ cơ chế chặn phòng vì âm thanh

## Nguyên nhân và giới hạn bằng chứng
Ảnh người dùng ghi rõ phòng ở phase preparing, máy đang xem đã ready nhưng một thành viên nằm trong blocked. FINAL_5 vẫn còn barrier audio-ready và chờ ACK của mọi máy; chỉ bỏ barrier audio-scheduled nên một máy bị chặn/tải hỏng vẫn giữ toàn phòng. Kiểm thử nhiều AudioManager cùng một tab ở bản trước không đại diện đầy đủ cho autoplay và vòng đời từng máy. Không có quyền/log Production để xác định lỗi media gốc của thiết bị bị chặn là permission, đường truyền, file hay lỗi trình duyệt; không tự kết luận đã sửa Production.

## Mô hình cuối
- Sẵn sàng chỉ xác nhận tham gia và vào chỗ. Kết quả mở âm thanh không còn là điều kiện server bắt đầu ván. Lỗi/rejection khi unlock được xử lý cục bộ.
- Mỗi câu có lịch server cố định: bắt đầu sau 4 giây, thêm tiếng trống 4 giây trước lời hô đầu Tứ Cẳng ở Bình Định. Không chờ audio-ready/audio-scheduled hoặc hết audio của toàn bộ máy.
- Hết thời lượng bản thu đã kiểm chứng, server tự mở cửa sổ báo trúng 15 giây. ACK chỉ còn chẩn đoán; không phải điều kiện tiến ván.
- audio-blocked và reconnect không đổi call ID hoặc dời lịch cả phòng. Phòng cũ đang preparing tự chuyển về lịch mới khi được cập nhật, không cần SQL sửa dữ liệu.
- Client phát bằng playPublishedCall như solo, preload chỉ best effort. Không test autoplay/muted-play rồi chờ cả phòng qua từng câu. Máy nhận muộn bắt kịp vị trí hiện tại; không phát lại cho mọi người. Metadata streaming có timeout 12 giây riêng trên máy đó.
- Máy lỗi có nút Thử lại âm thanh cục bộ; việc này không gửi lệnh restart/phát lại phòng. Mỗi câu mới vẫn tự phát. Nếu trình duyệt chặn autoplay thật thì không thể ép vượt quyền trình duyệt; cần thao tác người dùng trên chính máy đó.
- Xóa dòng Đang chờ âm thanh: [người khác] khỏi HUD; không che lỗi bằng dữ liệu giả. Giữ mã Admin 6 số, auth, chỗ ngồi, thẻ thật, giới hạn thời gian claim, kiểm quân, phát cờ và thưởng. Voice không bị sửa.

## Tự động
Typecheck PASS, build PASS (cảnh báo chunk lớn hiện có), 269/269 tests PASS. Thay các test barrier cũ bằng yêu cầu mới: tải treo/autoplay thất bại không cản 8 listener khác; máy muộn không restart; retry cục bộ; hết lượt không phát lại từ đầu; tiếng trống Bình Định; HUD không liệt kê người chặn audio. Toàn ván 2/5/9 session HTTP không gửi audio-ready hoặc ACK vẫn báo trúng, phát cờ, đủ ba cờ và nhận thưởng. Giữ các regression khác.

## Browser
PASS trên source chốt: phòng local Hội An Qm4q4iQO8XJM; 2 tab độc lập và 2 cookie/session HTTP độc lập qua relay localhost. Mỗi tab có thao tác mở âm thanh riêng. Hai tab đều có 9 playing + 9 ended cho các câu 1..9, không lỗi API. Điểm cuối [2,3], cả hai status=finished và rewarded=true. Không phát nhanh, không tua để rút ngắn ván, không ép order/thẻ/điểm. QA chỉ tự gửi claim cho quân có trong tay, server quyết định cờ và thưởng.

Lần cuối chạy trên server đã nạp source chốt và không sửa module trong lúc ván chạy. Đây là kiểm audio/HTTP qua hai tab trên cùng máy, không phải hai thiết bị vật lý hay kiểm chứng toàn cảnh 3D/voice SFU. Chưa kiểm Production; cần xác nhận thực tế laptop/tablet sau khi người vận hành upload đồng bộ.
Trước ván cuối đã kiểm hai tab độc lập, mỗi tab tự click mở AudioContext: cả hai phát bản thu. Dừng tab 2 bằng nút pause trước cuối câu 1: tab 2 không có ended nhưng cả phòng vẫn mở claim; câu 2 tự phát lại trên cả hai, rồi tiếp tục đến câu 6. Preview HMR khi sửa phần catch làm tải lại tab và gián đoạn phép đo; kết quả đó không được gọi là một ván hoàn thành. Sau đó restart QA trên source chốt và chạy lại.

Không dùng hai thiết bị vật lý, không kiểm Production, voice SFU mạng thật hoặc full round Bình Định trong browser. Không suy diễn kết quả localhost thành bảo đảm mọi trình duyệt.

## Upload
Frontend và backend phải upload cùng nhau, Vercel build lại cả hai; tất cả máy tải lại trang trước khi tạo phòng mới hoặc reconnect. Không dependency, SQL, migration hoặc env mới. Các gói cũ giữ nguyên; gói này incremental theo V2 trước sửa. GitHub main chưa đối chiếu được nếu connector tiếp tục 404. Không push/deploy/Production.
