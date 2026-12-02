# FINAL 8 — Rà soát vòng single và câu mở đầu Bình Định

## Nguyên nhân xác minh được
BinhDinhOpening chọn audio Tứ Cẳng đầy đủ nhưng continuousOpening chỉ true nếu firstCall cũng là Tứ Cẳng. Dữ liệu V2 hiện có đúng một thẻ Bình Định đã published, gồm Bát Bồng/Tam Quăng/Chín Cu. Engine chỉ gọi các quân có trên thẻ đã phát để có người nhận cờ; vì vậy Tứ Cẳng không nằm trong availableDeck. UI vẫn phát Tứ Cẳng như một opening riêng, không drawNextCard/finishChant cho quân đó; kết thúc nó gọi sang quân kế tiếp. Đây là nguyên nhân có câu hô thật nhưng không hiện quân/không phát cờ. Chưa có transcript đã kiểm chứng để xác nhận chính xác cụm “lên giường” người dùng nhắc là Tứ Cẳng; không tự đổi tên quân dựa trên suy đoán.

## Sửa
Bình Định dùng câu đầu thực sự do engine chọn để mở ván ngay sau tiếng trống; câu này được draw và finish đúng một lần như mọi lượt, không phát thêm Tứ Cẳng ngoài lượt. Nếu tương lai có thẻ Tứ Cẳng hợp lệ đã xuất bản, engine vẫn ưu tiên Tứ Cẳng và phát đầy đủ bản thu gốc. Không tự công bố thẻ/ảnh hoặc trao cờ giả cho quân không thuộc tay người nào. Không sửa kho tài nguyên hoặc SQL.

Hiện cả ảnh và tên quân sau khi hô xong. NPC thắng có nút Xem trao thưởng thay cho Hoàn tất. Chỉ hiển thị lời trao quà khi có người thắng, không hiện nhầm khi exhausted không người thắng. Các phần khác giữ nguyên, đặc biệt audio multiplayer FINAL_6 và hoạt cảnh FINAL_7.

## Phạm vi rà soát
- Nguồn bài/audio published, liên kết thẻ ba quân, quân mở đầu thực tế, giữ nguyên bản thu.
- Peek/draw không trùng, không ăn lượt trước khi hô; finishChant mới cho báo trúng; không rút lượt kế khi còn pending.
- Báo đúng/sai/bỏ qua; chỉ tay có quân mới có cờ, giới hạn số cờ, NPC thắng và người chơi thắng.
- Đếm cờ bằng đối tượng 3D thật sau khi hoàn tất từng hàng đợi Hiệu trao cờ.
- Kết thúc ván ngừng draw; nhận thưởng một lần; replay và bộ đếm gọi/cờ được reset.
- Tên quân sau câu thai và thông báo/quyền nhận thưởng.

## Kết quả
Typecheck PASS; production build PASS (cảnh báo chunk lớn hiện có); 272/272 tests PASS, 0 fail/skip. Test mở đầu mới dùng resources.json thật lặp 40 ván: firstCall nằm trong thẻ phát, kết thúc hô hiện đúng quân, báo trúng tăng cờ người chơi và người nhận NPC. Test tích hợp HoiAnWorld + engine dùng tài nguyên thật, hai map × hai cách báo trúng/bỏ qua: từng lượt không trùng, không nhận claim sớm, số đối tượng cờ 3D khớp toàn bộ người nhận, hàng đợi kết thúc, có quà khi người thắng, không nhận thưởng hai lần, bắt đầu ván mới reset lịch sử và cờ. Bộ regression gồm thêm người/NPC thắng khi còn bài và trường hợp hết bài.

Đây là kiểm thử logic và scene 3D trong Node với media/canvas adapter; không phải phát nghe toàn bộ bản thu bằng hai thiết bị thật. Chưa kiểm trọn ván single trên trình duyệt/Production trong đợt này. Không tuyên bố đã hết mọi lỗi ở mọi thiết bị. Nếu cụm “lên giường” là một bản thu khác cần nhận diện lại bản thu thực, không gán bừa.

## Bàn giao
Gói incremental FINAL_8 nối tiếp FINAL_7, theo source V2 trước sửa; chưa xác minh GitHub main mới nhất. Không dependency/lockfile/env/migration mới, không push/deploy/SQL/Production.
