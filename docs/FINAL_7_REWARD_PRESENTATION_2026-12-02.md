# FINAL 7 — Sàn đỡ người Hiệu và thông báo trao thưởng

Nguyên nhân: RewardPresentation cũ đặt người Hiệu cách người nhận 2m, thêm đoạn tiếp cận 1.4m, nhưng giữ y=1.46 của người nhận trên chòi. Điểm đó ngoài sàn, nên ngồi trên không. Cùng một hàm được gọi từ single (HoiAnWorld.presentFestivalReward) và multiplayer (OnlineWorld → HoiAnWorld.presentReward), cả hai map đều có nguy cơ.

Bản cuối: điểm trao nằm chếch trước người nhận 1.1m, lệch bên 0.35m, đoạn tiếp cận 0.15m; giữ trong phạm vi sàn chòi, cùng độ cao sàn và tư thế ngồi. Người trên mặt đất dùng getGroundHeight tại vị trí trao. Không còn đặt người Hiệu ngoài mép chòi trên cao. Đã thử phương án đứng dưới đất nhưng sàn che quà, đứng sát người nhận che góc nhìn; các phương án đó không được đóng gói.

Thông báo bằng chữ dùng chung nội dung: Hội An mời nhận đèn lồng lưu niệm; Bình Định mời nhận khay cờ, quà tượng trưng và chén nước chúc mừng. Single hiển thị sau nhận thưởng, multiplayer sau game.rewarded. Không thêm bản thu/giọng đọc giả và không tuyên bố có lời thoại audio mới. Không đổi phần quà sang rượu hoặc thêm hoạt cảnh uống rượu.

Kiểm thử: typecheck PASS, build PASS (cảnh báo chunk lớn hiện có), npm test 270/270 PASS, 0 fail/skip. Test mới kiểm mọi ghế ở hai map: cùng cao độ sàn trong suốt tiếp cận, kết thúc pose trao, đúng quà và nội dung thông báo. Các test mắt camera nam/nữ, nhiều hướng nhìn và đường single/NPC/multiplayer dùng chung vẫn đạt.

Browser localhost: scene dùng HoiAnWorld/rig thật, đối chiếu Hội An và Bình Định ở góc thứ nhất và góc bên; góc bên Bình Định xác nhận người Hiệu ngồi có sàn đỡ, khay cạnh người nhận. Chưa chạy lại trọn ván single/multiplayer trên thiết bị thật/Production trong đợt này, chưa kiểm trực quan mọi ghế trên điện thoại. Không coi scene preview là toàn bộ luồng mạng thực.

Gói incremental nối tiếp FINAL_6, không gộp/ghi đè gói cũ. Chưa xác minh main GitHub hiện tại (quyền đọc repo trước đó trả 404); phân loại theo V2 trước sửa. Không dependency/env/SQL/migration mới. Không chạm code audio FINAL_6, không push/deploy/Production.
