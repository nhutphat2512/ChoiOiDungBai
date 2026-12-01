# Kiểm thử multiplayer hoàn chỉnh — 01/12/2026

## Môi trường và phạm vi
Hai phiên trình duyệt in-app độc lập trên 127.0.0.1 và localhost, server QA 4182 dùng tài liệu JSON tạm. Dùng thư viện quân bài và audio đã có của V2, không thay clock, không tua audio, không gán cờ hoặc người thắng bằng công cụ. Tên QA Laptop/QA Tablet là nhãn kiểm thử, không chứng minh đã kiểm trên laptop/tablet vật lý. Không ghi Production, không bật micro hay thử voice Internet trong lượt này.

## Ván kiểm tra lỗi kẹt sau câu đầu
Phòng a4RENy83NwdF đã chơi hết 8 câu: Hương, Ầm, Ngũ, Đấu, 8 Tiền, Dọn, Gối, Xe. Hai client phát đủ 16 lượt audio thật; thời lượng lần lượt 48; 28,7; 44,3; 22,4; 51; 24; 32,8; 27 giây. Sai lệch thời điểm bắt đầu ước tính từ sự kiện playing trừ currentTime tối đa 34,7 ms trong môi trường local; đây không phải cam kết độ trễ Internet.

Kết thúc: QA Tablet 3/3 cờ, QA Laptop 2/3 cờ; cả hai cùng báo QA Tablet thắng. Hô Tới và trao thưởng thủ công ở bản trước thay đổi nghi thức được xác nhận qua giao diện và tài liệu QA: status=finished, announced có một người, rewarded=true. Không thấy console error ở hai client trong ván này.

## Sửa nối tiếp theo phản hồi về cờ và quà
- Chuẩn bị audio bình thường tự chạy, không có nút sẵn sàng lặp lại. Chỉ lỗi audio thật mới hiện nút thử lại ngay trong HUD; không popup giữa câu.
- Multiplayer dùng chung FestivalPresentation với solo, bao gồm chính mình và bạn cùng phòng. Cờ vàng đặt tại chòi, kích thước lớn hơn và nằm trên phần lan can; điểm số vẫn do server cấp.
- Server dành thời gian có giới hạn cho người Hiệu trao cờ rồi tự chuyển câu; không thêm vòng xác nhận người chơi. Chặn thao tác next sớm để không cắt nghi thức.
- Tự trao quà sau cờ cuối, không bắt chủ phòng bấm Trao thưởng. Dùng chung RewardPresentation và nhạc thắng với solo. Hội An có đèn lồng; Bình Định có khay thưởng/chén nước chúc mừng, Bàu Đá chỉ là bối cảnh giới thiệu văn hóa, không mô phỏng uống rượu.
- Người Hiệu có đoạn tiếp cận ngắn trước hoạt cảnh dâng quà. HUD thu gọn lúc trao cờ/quà để không che cảnh.
- Reload/reconnect trong phòng PUZr9LWN7kca giữ nguyên bộ ba và cờ đã nhận. Lượt này có gián đoạn công cụ trình duyệt do chạy nhiều worker test đồ họa, không tính là ván thắng; đã giới hạn npm test còn hai worker.

## Ván cuối sau sửa cờ/quà tự động
Phòng BdWhmeyoEPED: hai phiên độc lập chơi đủ 10 câu audio thật theo thứ tự Hương, Đấu, Xe, Ầm, Trò, Giày, Dọn, Ngũ, Ba, Gối. Không nhấn sẵn sàng hay nghe lại giữa câu. Hai người nhận đủ 3 cờ; theo quy tắc chọn một người thắng sẵn có, server ghi QA Laptop thắng và cả hai hiển thị cùng kết quả. Sau lần báo trúng Gối không bấm Hô Tới hoặc Trao thưởng: server tự ghi announced/rewarded, HUD đổi sang Đã hô Tới và Trao đèn lồng lưu niệm · Hội An. Không console error ở hai phiên.

Đã thấy cờ vàng ở chòi, HUD thu gọn khi trao cờ/quà. Kiểm góc thứ nhất phát hiện đèn lồng quá sát camera; đã dịch hoạt cảnh ra xa, thêm regression với camera đầu nhân vật thật cho cả nam/nữ, hai map và nhiều góc quay. Kiểm lại scene QA bằng các module production: Hội An có người Hiệu và đèn lồng, Bình Định có người Hiệu/khay thưởng/chén nước, không chắn toàn màn hình. Scene QA chỉ xác minh hình ảnh, không được tính thành một ván multiplayer Bình Định. Đã giải phóng scene sau kiểm tra.

## Kiểm thử tự động
Có regression hai HTTP client chơi hết ván, cùng điểm/người thắng, chờ trao cờ và tự rewarded; hai listener qua nhiều câu; lỗi ready/retry và lịch phát nhận trễ; HUD không hỏi ready khi audio bình thường; cờ của bản thân và bạn xuất hiện một lần trên cả hai map; đoạn tiếp cận và quà đúng map. npm run typecheck PASS; npm run build PASS (còn cảnh báo chunk lớn); npm test 253/253 PASS, 0 fail/skip. Hai worker kiểm thử để giữ RAM ổn định.

## Giới hạn
Chưa xác minh Production, trình duyệt chéo engine, tablet/điện thoại vật lý, voice/SFU Internet, mất mạng dài hoặc background hệ điều hành di động. Baseline GitHub là ZIP commit 2a9f5eaee858e6e50a5376643660c9c5e845ee57 đã tải lượt trước, chưa đọc lại main mới trong lượt này.
