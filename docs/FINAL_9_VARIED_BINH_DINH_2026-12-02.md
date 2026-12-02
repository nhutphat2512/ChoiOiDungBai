# FINAL 9 — Bộ ba và lượt gọi Bình Định single đa dạng

Nguyên nhân: một thẻ lớn published duy nhất (Bát Bồng/Tam Quăng/Chín Cu) được chia lại cho mọi người, và pool gọi bị cắt theo union ba quân đó. Logic guided pacing cũng xếp sẵn ba hit. Kết quả là ba lượt đều trúng và các ván giống nhau.

Bản sửa chỉ áp dụng single Bình Định: ghép ngẫu nhiên ba quân riêng lẻ đủ ảnh/audio đã published; không dùng ảnh thẻ lớn gốc cho tổ hợp mới. Player dùng nhãn Bộ ba quân trải nghiệm. Không lặp ngay bộ ba trước trên cùng engine khi có hơn ba quân. NPC nhận các tổ hợp khác người chơi, khác nhau khi kho cho phép. Kho thật hiện có 6 quân có audio, tương ứng 20 tổ hợp ba: Tứ Cẳng, Tám Miểng, Chín Gối, Bát Bồng, Tam Quăng, Chín Cu. Nhứt Nọc có ảnh nhưng chưa đủ audio liên kết published nên vẫn loại. Các ảnh cầm tay của sáu quân có sẵn.

Toàn bộ sáu quân được đưa vào pool gọi, xáo ngẫu nhiên không trùng, không ép Tứ Cẳng đầu mọi ván và không xếp ba hit có sẵn. Quân có thể không khớp người chơi; NPC có thể tới trước. Ba lượt trúng liên tiếp vẫn có thể xảy ra tự nhiên, không cấm/kéo dài giả tạo. Hết câu đầu vẫn hiện đúng quân qua luồng scored opening FINAL_8. Hội An giữ nguyên pacing hiện tại; multiplayer giữ nguyên backend/luồng audio FINAL_6.

Đây là bộ ghép cho trải nghiệm tương tác, không tuyên bố là thẻ lớn truyền thống đã kiểm chứng. Không sửa published status, ảnh thẻ lớn, file audio, database hay Supabase. Muốn mở rộng hơn sáu quân vẫn cần nguồn audio/ảnh hợp lệ, không tạo giọng hô giả.

Kiểm thử: typecheck PASS; production build PASS (cảnh báo chunk lớn hiện có); 274/274 tests PASS. Test 100 ván dùng resources.json thật kiểm tay không trùng quân, không lặp ngay tay trước, nhiều tổ hợp/opening, có ván hơn ba lượt, không gọi lại một quân trong ván. Các test cờ/scene 3D vẫn đối chiếu số cờ với người nhận thực. Điều chỉnh giả định cũ người chơi luôn thắng/luôn ba lượt vì đó chính là hành vi bị yêu cầu bỏ. Giữ điều kiện kết thúc chỉ khi thắng đủ ba cờ hoặc hết pool; không ép thắng để làm test xanh.

Chưa chạy lại đầy đủ single bằng audio trên browser/Production trong đợt này; kết quả là test logic và scene adapters. Chưa xác minh GitHub main hiện tại. Gói incremental nối tiếp FINAL_8 theo baseline local; không push/deploy/SQL/env. Không dependency/package/lockfile mới.


## Bổ sung theo yêu cầu: Lượt tiếp giữ quân trúng
Nút Lượt tiếp ở single hai map nay dùng advanceCall: chỉ sau khi hô xong, nếu quân vừa gọi có trên tay và chưa nhận cờ thì xử lý như Báo trúng, cập nhật lời phản hồi/động tác và chờ hàng đợi phát cờ xong trước câu mới. Quân không có trên tay thì tiếp tục bình thường. Đủ cờ thứ ba phải kết thúc ván, không rút câu mới. Bấm lặp không cấp cờ hai lần, bấm lúc đang hô không cấp cờ. Không đổi multiplayer.

Typecheck PASS, build PASS (cảnh báo chunk lớn hiện có), toàn bộ 274/274 tests PASS. Regression mới chạy 40 ván mỗi map, kiểm cờ theo tay thực, không claim sớm, không double-award và không bỏ qua kết thúc khi đủ ba cờ. Chưa kiểm lại full browser/Production. Cập nhật ngay GITHUB_UPLOAD_FINAL_9 và audit, không tạo FINAL_10; số file giữ nguyên 7 (1 CREATE/6 REPLACE).
