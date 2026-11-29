# Thống kê trải nghiệm và xuất báo cáo

Phạm vi đợt này chỉ là dashboard Admin và xuất báo cáo. Không đổi collector, consent, feature flag, retention, bảo mật Admin hoặc dữ liệu hiện có. Không bật analytics.

## Dữ liệu và định nghĩa

- Dữ liệu lấy từ GET /api/admin/analytics với khoảng ngày áp dụng, theo ngày Việt Nam. Không bổ sung lịch sử hay số liệu ví dụ vào báo cáo thật.
- Lượt xem trang, bắt đầu trải nghiệm, chọn map, bắt đầu/hoàn thành ván, photobooth, tạo/tham gia phòng và mở hướng dẫn là số sự kiện ghi nhận, không phải số người.
- Solo là số game_start có mode single. Ván hoàn thành dùng game_complete; multiplayer_complete là chỉ số riêng về ván online, không cộng hai chỉ số này làm tổng để tránh đếm lặp.
- Session được xác định theo phiên sau 30 phút không hoạt động. Trình duyệt ước tính dựa trên mã ngẫu nhiên, không phải số người duy nhất tuyệt đối; xóa bộ nhớ, đổi thiết bị hoặc trình duyệt có thể làm tăng số ước tính.
- Mẫu dữ liệu bị giới hạn bởi consent, cấu hình thu thập, chặn mạng và cơ chế chống spam. Không đo voice, tài khoản CMS hoặc các hoạt động trước khi tracking được triển khai.
- Tỷ trọng trong sheet trải nghiệm = số lượt của nhóm sự kiện/map/chế độ chia tổng sự kiện của khoảng ngày. Đây không phải tỷ lệ chuyển đổi người dùng; một người có thể phát sinh nhiều sự kiện.

## Xuất

- ExcelJS 4.4.0 tạo workbook OOXML thực, tải động khi xuất. Build tạo chunk Excel riêng khoảng 929 kB minified / 256 kB gzip; không gộp vào bundle chính. Có cảnh báo chunk lớn; không tuyên bố đây là thư viện nhỏ.
- Ba sheet: Tổng quan, Thống kê theo ngày, Thống kê theo trải nghiệm. Ngày là Date cell định dạng dd/mm/yyyy, số lượt là numeric cell, tỷ trọng numeric/percent. Không có công thức, external data link hoặc dữ liệu cá nhân.
- Chỉ allowlist event/map/mode có nhãn cố định và số nguyên dương được đưa vào dòng chi tiết. Key bất thường, chuỗi công thức hoặc trường thừa không được xuất. CSV có escaping và phòng formula injection; XLSX chỉ ghi text cố định, không gán formula.
- Chỉ xuất kết quả đã tải đúng khoảng ngày hiện tại. Đổi ngày khi chưa Áp dụng, request đang tải, lỗi tải, không có sự kiện hoặc đang xuất đều khóa nút. Trong lúc tạo file, khóa bộ lọc để tránh thay đổi snapshot.
- Dashboard hiện không có bộ lọc map/mode; hai định dạng giữ đủ phân nhóm theo API, không thêm bộ lọc mới. Nếu thêm filter sau này phải áp dụng chung dashboard và export.
- Không xuất raw API object, IDs trình duyệt/session, token, cookie hoặc metadata không cần thiết. Không có thao tác ghi API trong export.

## QA / triển khai

Chạy typecheck, production build và toàn bộ tests, có round-trip đọc file bằng ExcelJS: ZIP/OOXML hợp lệ, đủ ba sheet, số đúng fixture, ngày/số giữ type, không chứa công thức và trường nhạy cảm. Test fixture chỉ dùng trong tests, không vào dashboard.

Chưa mở bằng Microsoft Excel desktop, chưa kiểm thử tải file và responsive trên browser thật trong đợt này; cần kiểm tra sau khi quản trị viên upload/deploy. Không tuyên bố Vercel production PASS từ tests local. Không tự deploy hoặc thay Supabase.

Cần upload package.json và pnpm-lock.yaml cùng source mới, cài bằng pnpm install --frozen-lockfile. Không cần env/SQL/migration. Rollback frontend + dependency/lock đồng bộ; không rollback hoặc xóa dữ liệu.
