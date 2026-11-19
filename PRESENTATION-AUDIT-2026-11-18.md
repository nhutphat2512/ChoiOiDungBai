# Rà soát trước buổi trình bày — 18/11/2026

## Bản chạy
http://localhost:3000/#simulator — HTTP 200 tại thời điểm kiểm tra. Cần giữ tiến trình server chạy; localhost chỉ truy cập trên máy đang chạy dự án.

## Những thay đổi đã triển khai
- Tăng người chơi NPC lên 8; NPC ngồi cầm hình thẻ lớn hoặc các quân con của bộ bài được phát.
- Giữ chỗ Du Khách cho người chơi; khi chọn chỗ khác, NPC nhường chỗ.
- Anh/chị Hiệu luân phiên rút thẻ từ ống, cầm thẻ khi hô; khi có quân trúng, đi trao cờ đánh dấu. Chờ trao dấu xong mới cho hô tiếp.
- Giữ điều kiện thắng 3 quân đã báo trúng; không yêu cầu 3 lượt liên tiếp. Nhịp gọi nhập môn được bố trí xen kẽ quân không trúng, không phải bốc thăm tự do như hội thực tế.
- Hai mode chỉ dùng quân/âm thanh đủ tư liệu; Hội An dùng bộ ghép nhập môn 3 quân con theo lựa chọn của chủ dự án.
- Xe đạp, xe máy, ô tô có tương tác lên xe, lái, phanh, xuống xe; kiểm tra va chạm và chỗ xuống an toàn. Không cho xe vào khu vực hội đi bộ.
- Cửa hàng có lấy nước, làm đèn theo bước, giao hàng sang quán khác; đèn làm được có thể thả ở bến Hội An. Đồ hoạt động này lưu trong phiên chơi.
- Cải thiện trời chuyển màu, ánh sáng, phản xạ, bóng mềm và chất liệu; phân mức chất lượng, giảm chi phí trên thiết bị yếu.
- Sửa trạng thái nhân vật khi reset/thoát xe và tránh âm thanh bước chân khi đang lái.

## Kết quả kiểm tra
- TypeScript: đạt.
- Kiểm thử tự động: 57/57 đạt, gồm backend, tài nguyên, luật lượt chơi, cảnh, tương tác và xe.
- Vite production build: đạt; còn cảnh báo gói JavaScript lớn hơn 500 kB (gói chính khoảng 1,074 kB, gzip 319 kB).
- Localhost HTTP: 200.
- Chưa kiểm tra trực quan/thao tác trong trình duyệt: quyền đã lưu của công cụ vẫn từ chối localhost sau khi thử lại. Không coi kiểm thử mã là thay thế kiểm thử hình ảnh.

## Giới hạn cần biết khi trình bày
- Đồ họa vẫn là mô hình cách điệu tạo bằng mã, chưa đạt chất lượng GTA V.
- Xe chưa có nội thất buồng lái chi tiết; chưa đo FPS thực tế trên điện thoại hoặc máy trình bày.
- Nghi thức trao dấu/trao thưởng là phần thể hiện nhập môn; cần người am hiểu thực hành địa phương xác nhận trước khi giới thiệu là mô phỏng chính xác.
- Tư liệu âm thanh đã ghép theo nguồn cung cấp, chưa có xác nhận chuyên gia cho toàn bộ mốc cắt.
- Cần kiểm tra trực tiếp trước buổi trình bày: chơi hết một vòng mỗi map, nghe loa, kiểm tra góc nhìn khi ngồi, ảnh lưu, lái từng loại xe, thao tác cảm ứng và một lần tải lại Admin.

## Điều khiển xe
Đến gần xe, nhấn E hoặc nút tương tác để lên. W/S tiến-lùi, A/D lái, Space phanh; E hoặc nút Xuống xe để xuống. Trên màn hình cảm ứng dùng các nút di chuyển hiện có.
