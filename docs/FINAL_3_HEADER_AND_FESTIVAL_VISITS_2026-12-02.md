# FINAL 3 — Header và thời gian, địa điểm Bài Chòi

Ngày 02/12/2026. Chỉ sửa nội dung/giao diện trang chính trên V2 hiện tại. Không thay đổi gameplay, multiplayer, analytics, CMS, dependency hoặc môi trường.

## Header
Nhãn tiếng Việt thống nhất viết hoa đầu từ: Nghệ Thuật Bài Chòi, Về Dự Án, Chơi Bài Chòi, Đăng Nhập; áp dụng desktop, mobile và menu. Giữ tên riêng Bài Chòi. Không dùng CSS ép uppercase toàn bộ nội dung.

## Lịch tham khảo
Thêm component FestivalVisits trong phần Nghệ thuật Bài Chòi, sau hướng dẫn bốn bước. Hai thẻ xanh–kem, hỗ trợ sáng/tối và VI/EN, có nhãn thời gian, địa điểm, liên kết nguồn. Dùng icon sẵn có, không thêm ảnh chưa xác minh quyền sử dụng hoặc ảnh sai địa điểm, không thêm thư viện.

- Quy Nhơn: tối thứ Sáu, thứ Bảy; khu vực Quảng trường Nguyễn Tất Thành. Nguồn 2025 nêu cụ thể vòng xuyến Ngô Mây–Nguyễn Tất Thành: https://nhabaobinhdinh.org.vn/vi/news/doi-song-bao-chi/ky-niem-50-ngay-giai-phong-quy-nhon-binh-dhinh-tp-quy-nhon-to-chuc-nhieu-hoat-dong-van-hoa-nghe-thuat-dac-sac-203.html
- Hội An: mỗi tối từ 19h00, phố cổ ven sông Hoài/khu An Hội. Thông báo của đơn vị di sản: https://www.hoianworldheritage.org.vn/vi/news/Du-lich-Hoi-An/hoi-an-mo-lai-hoat-dong-huong-dan-tham-quan-khu-pho-co-va-lang-nghe-2019.hwh
- Nguồn lịch Hội An ở các thời kỳ có khác nhau (có thông báo 18h30). Chưa xác nhận trực tiếp lịch vận hành tháng 12/2026 với đơn vị tổ chức. Vì vậy giao diện ghi lịch tham khảo, có thể thay đổi theo điều kiện địa phương/thời tiết/chương trình và khuyên kiểm tra trước khi đến. Bình Định, Quảng Nam là tên không gian văn hóa của dự án, không khẳng định địa giới hành chính hiện tại.

## Kiểm thử
Typecheck PASS, production build PASS (cảnh báo chunk lớn hiện có). Lần test đầu 267/268: bài 5 người hoàn thành ván trả 403 thay vì 200 ở audio-ready, server/multiplayer.test.ts:927. Chạy lại đầy đủ không sửa gameplay: 268/268 PASS. Ghi nhận lần đầu chưa ổn định; không coi việc chạy lại là bằng chứng sửa lỗi multiplayer đó.

Kiểm trực quan hai component thật Header/FestivalVisits bằng trang review tạm trên localhost: desktop 1440×900 (tối), mobile 390×844 (sáng); hai thẻ nằm cùng hàng desktop và xếp dọc mobile. Mobile đo innerWidth 390, document scrollWidth 380; card rộng 348, không tràn ngang. Trang review tạm đã xóa, không đóng gói. Trang chính qua Vite đơn thuần bị chặn bởi API khởi tạo không có backend; vì vậy không khẳng định đã kiểm toàn bộ trang chủ/Production. Build xác nhận component tích hợp trong App.tsx.

## Baseline và bàn giao
GitHub connector đọc main trả 404 ngày 02/12/2026; chưa xác minh main mới nhất. CREATE/REPLACE dưới đây so với source V2 ngay trước đợt sửa. Gói incremental áp dụng sau các bản trước, không phải full source cho repo cũ. FINAL_3 riêng, không ghi đè/gộp FINAL_1, FINAL_2 hay gói cũ. Không push, deploy, SQL hoặc sửa Production.
