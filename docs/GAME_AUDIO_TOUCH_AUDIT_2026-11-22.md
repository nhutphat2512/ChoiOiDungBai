# Kiểm tra audio và cảm ứng — 22/11/2026

Không migration, không ghi/xóa/xuất bản 118 metadata Supabase. Kiểm tra là read-only. HTTP/CORS và engine không được coi là đã nghe audio trên Safari thật.

## Kết quả dữ liệu live

| Mode | Quân đủ tư liệu | Liên kết audio hợp lệ | Số lượt lớn nhất qua 20 ván kiểm thử | HTTP audio/CORS |
|---|---:|---:|---:|---|
|hoi_an|11|11|11|PASS 11 liên kết|
|binh_dinh|6|9|6|PASS 9 liên kết|

Hội An đi qua lượt 6 đến lượt 11. Bình Định có 6 quân hợp lệ và 9 bản hô/biến thể; không có nguồn hợp lệ để tự thêm lượt thứ 7 không trùng quân. Engine dùng deck.length, không có cap 6. Đủ dấu/winner hoặc hết deck thì kết thúc như trước. Không lặp vô hạn hoặc tự xuất bản review.

## Lỗi source và sửa

- HTML audio chưa có crossOrigin=anonymous trong khi API redirect sang Supabase; WebAudio có thể nhận dữ liệu im lặng do CORS. Đặt CORS trước src, giữ audio element và callbacks. Thêm trạng thái yêu cầu gesture khi play bị NotAllowedError hoặc AudioContext còn suspended. Người chơi chạm nút để tiếp tục đúng file, không bỏ qua câu thai.
- Giữ đường audio trực tiếp của card nếu card không có mảng calls; không làm rơi audioUrl khi draw.
- Bỏ bộ đếm lượt khỏi FestivalHUD; Rời chỗ nằm trong menu dấu ba chấm riêng.
- Touch look dùng pointer ID riêng và vùng phải; joystick dùng pointer ID riêng bên trái. Không dùng touches[0], không dùng handler chuột để xoay bằng touch. Neo tọa độ từ pointerdown, loại bước nhảy tọa độ lớn, clamp delta/độ nhạy/pitch. Ngồi chơi khóa touch look. Ngăn synthetic mouse events sau touch, giữ hệ số/logic chuột PC.
- Touch-action/overscroll khóa cử chỉ điều khiển trong game. Các nút tương tác và đặt lại góc nhìn đang có được giữ lại; vùng nhấn coarse pointer tối thiểu 44px.

## Những quân chưa đủ điều kiện chơi

Đây là trạng thái tài nguyên/metadata hiện có, không phải kết luận đã mất file gốc. Không tự xuất bản.

| Mode | Quân | Trạng thái ảnh | Có file ảnh | Liên kết câu thai/audio |
|---|---|---|---|---|
|hoi_an|Liễu|review|Chưa có|Chưa có liên kết|
|hoi_an|Voi|review|Chưa có|Chưa có liên kết|
|hoi_an|Gà|review|Chưa có|Chưa có liên kết|
|hoi_an|Thầy|review|Chưa có|Chưa có liên kết|
|hoi_an|Tuyết|review|Chưa có|Chưa có liên kết|
|hoi_an|Mỏ|review|Chưa có|Chưa có liên kết|
|hoi_an|Rún|review|Chưa có|Chưa có liên kết|
|hoi_an|Sứa|review|Chưa có|Chưa có liên kết|
|hoi_an|Suốt|review|Chưa có|Chưa có liên kết|
|hoi_an|6 Tiền|review|Chưa có|Chưa có liên kết|
|hoi_an|Hai|review|Chưa có|Chưa có liên kết|
|hoi_an|Tứ|review|Chưa có|Chưa có liên kết|
|hoi_an|Giống|review|Chưa có|Chưa có liên kết|
|hoi_an|Nghèo|review|Chưa có|Chưa có liên kết|
|hoi_an|Bồng|review|Chưa có|Chưa có liên kết|
|hoi_an|Xơ|review|Chưa có|Chưa có liên kết|
|hoi_an|Quân|review|Chưa có|Chưa có liên kết|
|hoi_an|Đường|review|Chưa có|Chưa có liên kết|
|hoi_an|8 Giày|review|Chưa có|Chưa có liên kết|
|binh_dinh|Nhứt Nọc|published|Có|Nhứt Nọc · bản 2: chant=review, audio=review, file=có|
|binh_dinh|Ngũ Trợt|review|Chưa có|Chưa có liên kết|
|binh_dinh|Sáu Ghe|review|Chưa có|Chưa có liên kết|
|binh_dinh|Cửu Điều|review|Chưa có|Chưa có liên kết|
|binh_dinh|Ba Bụng|review|Chưa có|Chưa có liên kết|
|binh_dinh|Ba Gà|review|Chưa có|Chưa có liên kết|
|binh_dinh|Bạch Huê|review|Chưa có|Chưa có liên kết|
|binh_dinh|Tứ Móc|review|Chưa có|Chưa có liên kết|
|binh_dinh|Tám Dừng|review|Chưa có|Chưa có liên kết|
|binh_dinh|Lục Chạng|review|Chưa có|Chưa có liên kết|
|binh_dinh|Năm Dụm|review|Chưa có|Chưa có liên kết|
|binh_dinh|Cửu Chùa|review|Chưa có|Chưa có liên kết|
|binh_dinh|Nhứt Trò|review|Chưa có|Chưa có liên kết|
|binh_dinh|Tứ Xách|review|Chưa có|Chưa có liên kết|
|binh_dinh|Thất Vung|review|Chưa có|Chưa có liên kết|
|binh_dinh|Bảy Thưa|review|Chưa có|Chưa có liên kết|
|binh_dinh|Tứ Tượng|review|Chưa có|Chưa có liên kết|
|binh_dinh|Bánh Hai|review|Chưa có|Chưa có liên kết|
|binh_dinh|Ông Ầm|review|Chưa có|Chưa có liên kết|
|binh_dinh|Bảy Liễu|review|Chưa có|Chưa có liên kết|
|binh_dinh|Nhì Nghèo|review|Chưa có|Chưa có liên kết|

## Giới hạn kiểm chứng

PASS: live public metadata/audio response/CORS; engine nhiều ván, không trùng quân, Hội An vượt lượt 6; kiểm thử gesture-block/retry callback, CORS setup, pointer ownership/jump clamp và vùng look theo tọa độ 375/390/430/844.

CHƯA KIỂM CHỨNG: nghe thực tế trên iPhone Safari/Android Chrome, thao tác multitouch thật, UI visual các viewport và desktop sau sửa. Browser localhost bị saved permission chặn; bản source chưa deploy nên không thể dùng public cũ để xác nhận source mới. Không dùng viewport math/unit tests để báo visual PASS. Không tự deploy.
