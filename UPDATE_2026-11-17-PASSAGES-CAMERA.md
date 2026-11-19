# Sửa lối đi, nhập vai và phông phố

- Nới khoảng cách giữa chòi 20%, đồng bộ vị trí NPC/chỗ ngồi; va chạm bao sàn theo góc xoay. Thêm trượt dọc vật cản thay vì khóa cả hai trục. Dời quầy hàng chắn đầu lối đi.
- Bắt đầu chơi tự chọn chỗ và phát ngẫu nhiên trong tập thẻ đủ dữ liệu, không có lựa chọn thẻ. Hiện Bình Định chỉ có thẻ số 7 đủ tư liệu theo quyết định của người dùng.
- Mặt chữ thẻ hướng về người cầm, phía trên hướng lên. Tăng giọng hô 1.8 lần trước bộ nén âm; bán kính nghe rõ 22m và vẫn giảm âm theo khoảng cách. Chưa đo độ lớn cảm nhận trên loa thật.
- Góc nhìn thứ nhất cho nhìn cả lên và xuống; chuột nhìn trực tiếp, cảm ứng kéo; ngồi mặc định góc 1, có nút chuyển góc luôn hiện. Ẩn đầu/cổ khi nhìn từ mắt để tránh xuyên mô hình. Góc 3 khi ngồi cũng dùng độ ngẩng camera.
- Thêm mặt tiền, ghế và chậu cây. Phông phố phía bắc dùng dữ liệu OSM thực: hình dạng đường/nhà, giữ tên nguồn; dữ liệu gốc và dữ liệu chuyển đổi có thể tải trong public/maps theo ODbL. Đây là phông thu gọn tách khỏi sân hội, không mô phỏng nguyên thành phố; quán dựng riêng hư cấu. Không có polygon công viên trong phần trích xuất hiện tại.

49 kiểm thử đạt, TypeScript và build đạt (còn cảnh báo bundle lớn). Kiểm thử mới đi xuyên các khoảng giữa chòi ở cả hai mode, kiểm tra chiều thẻ và dữ liệu/ghép mesh OSM. Browser automation bị quyền đã lưu chặn localhost: chưa kiểm tra trực quan bằng trình duyệt và chưa xác nhận mọi thiết bị.
