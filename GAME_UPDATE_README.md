> Tài liệu lịch sử của bản source gốc. Xem GAME_RESOURCES_README.md cho trạng thái và kiểm thử mới nhất ngày 16/11/2026.

# Bài Chòi – bản cập nhật game 2 bối cảnh (prototype)

## Nội dung đã thay đổi

- `src/components/simulator/HeritageModes.ts`: khai báo Hội An / Bình Định và lời nhắc giới hạn phạm vi mô phỏng.
- `HoiAnWorld.ts`: dựng sân hội Bình Định riêng (nền, cây, cờ, người dự hội), không dùng kiến trúc phố cổ, sông Hoài và đèn lồng Hội An. Hai mode sử dụng cụm chòi; Hội An có thêm chiếu; Bình Định không có chiếu trong bản dựng này. **Bố cục và chi tiết phải được nhóm xác thực.**
- `BaiChoiSimulator.tsx`: chọn/đổi mode trong game, bảng đối chiếu sau trải nghiệm, cơ chế báo hiệu / không báo hiệu khi nghe hô.
- `BaiChoiGameEngine.ts`: người chơi không tự trúng khi rút bài; yêu cầu chọn hành động trong mỗi lượt. Không rút chồng khi chưa xử lý lượt trước.

## Quan trọng: đây CHƯA phải bản game hoàn thiện hay mô phỏng chuẩn di sản

- **Các câu thai, lời giải, mốc MP3 trong bộ `BAI_CHOI_DECK` gốc là dữ liệu có sẵn chưa được nhóm xác minh.** Chưa dùng làm dữ liệu đặc thù của Hội An/Bình Định.
- Chưa tích hợp audio và quân bài riêng từng địa phương (chờ nhóm cung cấp), chưa xác nhận vai trò của chiếu, trình tự hô/thưởng/trúng cho từng địa điểm.
- Nhân vật hiện là geometry dựng trong mã nguồn, không phải mesh người photorealistic từ scan/MetaHuman. NPC có thể cử động, nhưng chưa có hệ hội thoại/thái độ phức tạp theo biến cố.
- Sân hội Bình Định mới là blockout đồ họa có bản sắc bố trí riêng, không phải bản scan địa danh. Cần ảnh khảo sát, model/texture, nhân vật rigged và các quy định bản quyền trước khi nâng chất lượng.
- Bài Chòi trực tiếp không được thay thế bởi game. Hai bối cảnh là phiên bản nhập môn trong phạm vi tư liệu được nhóm khảo sát, không đại diện tuyệt đối hai địa phương.
- Phần content của website không được sửa trong đợt nâng cấp này.

## Chạy game

```sh
npm install
npm run dev
```

Mở trang có tích hợp `BaiChoiSimulator`. Chọn bối cảnh trước khi vào thế giới 3D. Tiếp cận sân hội, bấm E tham gia, nghe một lượt hô, lựa chọn **Gõ mõ / Báo hiệu** hoặc **Lắng nghe tiếp**. Đây là một prototype gameplay nhập môn, không phải quiz A/B/C/D.

## Kiểm thử

```sh
npm run lint
npm run build
node --import tsx --test src/components/simulator/BaiChoiGameEngine.test.ts
```

Kiểm thử đầy đủ cần cài dependencies bằng npm và trình duyệt có WebGL; trong phiên chỉnh sửa này chỉ có thể kiểm tra cú pháp TypeScript và kiểm thử động bộ máy luật độc lập khi không có dependencies.
