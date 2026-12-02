# FINAL 5 — Multiplayer audio và vị trí vào phòng

## Nguyên nhân có bằng chứng
1. Vị trí lobby cũ idlePose đặt người thứ 5 tại (0, 0, 4.5), trùng NPC ngồi ở Hội An. Kiểm tra HoiAnWorld.isColliding trả true cho vị trí thứ 4, 5, 8; ảnh người dùng cũng cho thấy avatar đứng giữa NPC trên chiếu. Không phải giới hạn sức chứa 4 người. Chuyển cả 9 vị trí vào vùng sân trống z=-2..0; thêm test PlayerController thật đi ngang ít nhất 0.8m từ từng vị trí trên cả hai map. Khi reload phòng cũ, vị trí khôi phục đang va chạm cũng được chuyển về vị trí lobby trống theo seat.
2. Audio có hai barrier: audio-ready rồi audio-scheduled của toàn bộ phòng. Ảnh người dùng hiển thị đang chờ barrier thứ hai. Đây là một điều kiện có thể chặn toàn phòng dù mọi người đã chuẩn bị audio. Không có log Production để chứng minh chính xác thiết bị/request nào thiếu confirmation. Trên local trước sửa, 5 bộ phát thật vẫn qua câu đầu; không tuyên bố đã tái hiện mất tiếng Production.

## Sửa đổi
Chỉ giữ barrier tải/kiểm tra audio một lần cho mỗi câu: đủ audio-ready thì server chốt một lịch phát chung sau 4 giây (Bình Định có tiếng trống 4 giây trước lời hô đầu). Bỏ gửi/chờ audio-scheduled trong client, bỏ điều kiện handshake trong server; endpoint cũ vẫn chấp nhận để tương thích tab cũ nhưng không được dời startedAt. Xóa scheduleConfirmed đã lưu trong phòng khi cập nhật trạng thái. Lần tiếp theo tự tải và phát, không yêu cầu người dùng sẵn sàng lại sau mỗi câu.

Không bỏ xác thực, mã Admin 6 số, xác minh hết audio, cửa sổ báo trúng 15 giây, kiểm tra quân sở hữu, phát cờ hoặc trao quà. Không thay đổi voice chat. Trình duyệt chặn autoplay hoặc tải file lỗi vẫn phải hiển thị Thử lại âm thanh; không giả vờ phát và không tự cấp cờ.

## Kiểm thử tự động
npm run typecheck PASS; npm run build PASS (còn cảnh báo chunk lớn); npm test 270/270 PASS, 0 fail/skip. Bao gồm 18 vị trí spawn và khả năng di chuyển bằng PlayerController/HoiAnWorld thật, 2/5/9 phiên HTTP hoàn thành ván, audio-ended/ACK, báo trúng hợp lệ, cờ, người thắng đủ 3 cờ và thưởng. Chín snapshot client độc lập phát mà không cần xác nhận lịch lần hai; request audio-scheduled từ client cũ không dời lịch đã chốt.

Test 5 người trước đây đôi lúc trả 403: fixture nhảy thời gian qua nhiều đợt trao cờ nhưng chỉ poll cho một vài người, khiến người khác quá GRACE_MS=45 giây và bị coi mất kết nối. Test hoàn thành ván nay gửi heartbeat cho toàn bộ client mỗi bước tối đa 10 giây khi nhảy thời gian. Đây là sửa fixture, không phải nới kiểm tra backend. Bộ test dùng thời gian giả để kiểm luật; kiểm audio thật được báo riêng bên dưới.

## Kiểm thử trình duyệt audio thật
PASS: phòng local Hội An tD482ToAv6VF có 9 phiên độc lập chạy đến hết 7 câu thai, mỗi câu có 9 sự kiện playing và 9 sự kiện ended thật (tổng 63 ended), không đổi tốc độ/seek để rút ngắn. Độ lệch playing giữa 9 bộ phát theo câu: 11, 12, 11, 9, 13, 9, 15 ms. Điểm cuối: [2,1,1,1,2,2,1,2,3], người thứ 9 đủ 3 cờ. Báo cáo finished=true và rewarded=true chỉ khi cả 9 phiên đều nhận kết thúc/đã thưởng; errors=[]. Tự chuyển từ câu đầu đến câu 7 không popup ready. Trước sửa đã kiểm 5 bộ phát qua câu đầu; sau sửa full round dùng 9 bộ phát. Các thời lượng thực tế: 48 / 44.3 / 36.3 / 27 / 30 / 42.9 / 28.7 giây.

Chưa kiểm trọn ván Bình Định bằng 9 bộ phát thật trong đợt này; không suy diễn kết quả Hội An thành kết quả mọi map. Đã kiểm hình học/di chuyển của cả hai map bằng test thật. Công cụ localhost dùng nhiều AudioManager và các session HTTP/cookie độc lập trên cùng một trình duyệt. Không dùng 9 thiết bị vật lý, không phải kiểm chứng Production hoặc voice SFU qua mạng thật. Auto-claim trong QA chỉ gửi claim khi quân nằm trong tay; điểm/cờ/thưởng do server bình thường quyết định. Không chỉnh tốc độ playback, seek để rút ngắn bài hay sửa kết quả.

## Triển khai thủ công
Upload đồng bộ frontend và server trong gói, để Vercel build lại cả hai. Sau khi bản mới lên, tải lại trang trên tất cả thiết bị, tạo phòng mới hoặc reconnect; không trộn frontend/server khác phiên bản. Không cần dependency mới, SQL, migration hoặc thay biến môi trường. Chưa xác minh GitHub main mới nhất vì connector 404; CREATE/REPLACE của gói là theo V2 trước đợt sửa. Không push, deploy hoặc thao tác Production.
