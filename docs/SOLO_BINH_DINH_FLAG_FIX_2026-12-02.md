# Solo Bình Định — lượt hô và phát cờ — 02/12/2026

## Nguyên nhân
Nguồn local chỉ có một thẻ lớn Bình Định ở trạng thái published: Bát Bồng, Tam Quăng, Chín Cu. Engine phát đúng thẻ đó cho người chơi và NPC nhưng trước đây vẫn gọi toàn bộ thư viện audio/quân, bao gồm Tám Miểng/Tứ Cẳng không có trên bất cứ thẻ nào đang chơi. Khi người chơi chuyển lượt, không có người đủ điều kiện nhận cờ; đó là kết quả của lựa chọn bộ lượt hô chưa khớp bộ thẻ được phát, không phải lỗi cần cấp cờ giả.

Ngoài ra callback “Lượt tiếp” trước đây gọi draw ngay sau respond. Khi respond xếp việc trao cờ, draw bị chặn vì deliveringMarks; không có yêu cầu chờ để tiếp tục sau phát cờ. Đã thêm hàng đợi một lượt chuyển câu, giải phóng khi hoạt cảnh trao cờ kết thúc; hủy khi đổi map/rời ván/reset.

## Thay đổi
- Chỉ solo Bình Định với thẻ lớn đã xác minh: lượt tính điểm lấy giao giữa deck có audio và hợp các quân thực sự đã phát cho người chơi/NPC. Không tự tạo thẻ lớn, không thay dữ liệu CMS/audio, không ép người không có quân nhận cờ.
- totalCalls phản ánh đúng số quân đang dùng. Với kho hiện tại có ba lượt tính điểm; khi có thêm thẻ lớn và được phát trong ván, các quân trên thẻ đó tự tham gia bộ lượt hô.
- Mở hội dùng nguyên bản Tứ Cẳng từ đầu sau trống, như hotfix trước. Nếu Tứ Cẳng không nằm trên thẻ đã phát, nó chỉ là audio mở hội (HUD “Mở hội…”), không phải một lượt tính điểm/đòi cờ. Khi kết thúc mới vào các lượt tính điểm có thẻ hợp lệ. Không quay lại clip mở hội trích cũ.
- Khi respond phát sinh cờ, không rút quân mới trong lúc người Hiệu đang trao cờ. Sau hoạt cảnh tự chuyển đúng một lượt; ván đã thắng không chuyển tiếp. Giữ cơ chế chỉ báo trúng sau nghe hết và đối chiếu thẻ.
- Không thay multiplayer, voice, quyền Admin, analytics hoặc Production.

## Kiểm thử
npm run typecheck PASS; npm run build PASS (cảnh báo chunk lớn hiện có); npm test 263/263 PASS, 0 fail/skip.

Regression dùng kho tài nguyên Bình Định thực: 20 lượt cho mỗi lựa chọn người chơi báo trúng/nhường máy; không gọi quân chưa phát, mỗi lượt có người nhận cờ thật và kết thúc đúng người thắng. Regression scene 3D đi hết ván cả hai lựa chọn: mỗi lượt có hàng đợi trao cờ, cập nhật world đến khi Hiệu trở về và kiểm tổng cờ thật trong scene khớp matchedCount, không mất/nhân đôi cờ. Không tính kiểm thử đó thành kiểm trực quan trình duyệt hay tai nghe. Chưa kiểm lại trình duyệt thật, tablet/Production trong lượt này.

## Gói độc lập
GITHUB_UPLOAD_FINAL_1 chứa chỉ sáu file của đợt này, không gộp lại 48 file trước. Audit riêng GITHUB_UPLOAD_FINAL_1_AUDIT.json so source/copy bằng SHA-256. CREATE/REPLACE tính với V2 ngay trước đợt sửa, chưa đối chiếu được GitHub main hiện tại (lượt trước GitHub 404). Không ghi đè gói cũ; gói này áp dụng nối tiếp trên source V2 mới nhất đã có các hotfix trước, không dùng như bản source đầy đủ cho một repo cũ.
