# Hotfix HUD, câu mở đầu Bình Định và phòng năm người — 02/12/2026

## Phạm vi và nguyên nhân có bằng chứng
1. HUD cũ rộng tối đa 620 px, ảnh quân 108 px và nhiều dòng lặp. Đã giảm rộng tối đa 440 px, ảnh 58 px desktop / 44 px mobile, bỏ dòng trạng thái từng quân, thu gọn chữ và nút. Cờ/claim vẫn đọc được, thông báo lỗi thật vẫn hiển thị. Chưa đo bounding box thực trên trình duyệt trong lượt này.
2. Bình Định solo trước đây chạy clip mở hội trích riêng rồi mới rút quân ngẫu nhiên. Bản sửa chọn Tứ Cẳng đầu tiên (bản đầy đủ có đoạn “em ơi…” theo bản nháp trích từ audio) và phát liên tục sau trống, không phát clip mở hội cũ trước rồi cắt sang quân khác. Multiplayer dùng cùng quân mở đầu với trống 4 giây, preload trước khi báo ready. Không sửa byte file audio hay dữ liệu tài nguyên Production.
3. Client trước đây chỉ cập nhật điều khiển audio theo vòng render 3D. Máy render chậm có thể trễ lịch; người cuối báo ready có thể nhận view pha chant trước khi promise ready hoàn tất, bị đánh dấu chưa chuẩn bị. Đã tách vòng điều khiển 50 ms khỏi render; đặt trạng thái chuẩn bị trước khi gửi ready, rollback khi lỗi. Thêm audio-scheduled: tất cả thành viên phải nhận lịch trước khi server đặt mốc đếm ngược chung. Chuẩn bị vẫn tự động, không popup ready giữa câu.
4. Trước đây có thể seek sau play() tới offset mới, làm mất âm đầu. Bỏ seek sau play; hiệu chỉnh lệch nhỏ bằng tốc độ 0,98–1,02. Nhận lịch trễ hơn 150 ms thì không phát nửa câu; yêu cầu chuẩn bị lại. Đầu câu không được tua đuổi thời gian, không giả ACK nghe xong.
5. Cờ từng cộng 0,85 m vào vị trí ngồi rồi thêm cột 1,1 m nên lên gần mái. Đã neo chân cờ cách sàn 0,03 m, cột 0,65 m. Cờ vẫn ở thế giới 3D, không gắn lên đầu nhân vật.
6. Hoạt cảnh trước đây là hàng đợi riêng chạy theo dt mỗi máy. Server giờ lưu flagAwards chỉ gồm memberId/count/at và thứ tự theo chỗ ngồi. Mỗi client dựng cùng đường đi, người Hiệu và thời điểm cắm cờ theo đồng hồ server, kể cả khi nhận muộn hoặc ít frame. Không truyền thẻ riêng của người khác. Solo vẫn dùng cùng hình cờ/hình người Hiệu.

## Kiểm thử
- npm run typecheck: PASS.
- npm run build: PASS; vẫn có cảnh báo chunk lớn.
- npm test: 261/261 PASS, 0 fail/skip, gồm regression native Node ESM hiện có.
- Năm HTTP client độc lập: chờ tất cả nhận lịch; một client nhận lịch muộn 8 giây vẫn chưa bắt đầu đếm ngược chung, sau xác nhận thứ năm cả năm nhận cùng startedAt.
- Năm listener điều khiển: không gọi lại update từ render, timer vẫn phát cả năm ở cùng mốc; không audio-blocked giả trong race ready cuối.
- Hai và năm HTTP client chơi hết ván: đối chiếu scores, flagAwards, người thắng và rewarded.
- Hai world độc lập ở cả hai map: cùng vị trí người Hiệu khi nhận timestamp như nhau, Hiệu rời sân khấu ở cả hai client, cờ xuất hiện đúng lúc, chân cờ sát sàn và đỉnh cờ dưới mái.
- Playback promise chậm không seek bỏ âm đầu; trình tự drum → verse; Tứ Cẳng đầu tiên và audio URL gốc giữ nguyên.

## Giới hạn cần ghi rõ
Chưa chạy được năm bộ phát audio thật hoặc đo HUD thực trên trình duyệt trong lượt 02/12: browser tích hợp báo không khả dụng, thao tác Chrome native hết thời gian chờ. Không được dùng kết quả hai phiên thật ngày 01/12 để tuyên bố bản mới đã đạt trên năm thiết bị. Chưa xác minh laptop/tablet vật lý, Safari/autoplay, jitter Internet hoặc Production. Đây là các phần cần thử lại sau upload có kiểm soát.

Có bổ sung /qa/five và scripts/five-listener-review.ts cho máy local: năm thành viên HTTP độc lập, năm AudioManager thực, không tăng tốc/đổi clock/gán cờ; tự gửi claim hợp lệ để kiểm hết ván. Chưa đạt live run. Các route relay chỉ cài trong preview-multiplayer-local.ts (localhost 4182, kho tạm), không cài trong api/index.ts hay backend Production.

## Baseline và bàn giao
GitHub connector hiện trả 404 cho repo private; Git HTTPS không có đăng nhập. ZIP main đã tải ngày trước không còn trong Downloads, audit cũ cũng không còn. Vì vậy không thể xác nhận main mới nhất hoặc số CREATE/REPLACE so với main hiện tại. Gói lần này giữ danh sách bàn giao trước cộng thay đổi thực tế trong V2, có SHA-256 source/bản sao và ghi rõ trạng thái baseline chưa xác minh; không phải bằng chứng chênh lệch main ngày 02/12. Không push/deploy, không đổi env/SQL/dữ liệu Production. Không dependency mới; package.json giữ giới hạn hai worker của đợt trước; pnpm-lock.yaml không đổi.
