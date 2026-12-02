# GITHUB_UPLOAD_FINAL_1 — SOLO BÌNH ĐỊNH PHÁT CỜ

**Gói riêng đợt sửa 02/12/2026: 6 file — 1 CREATE, 5 REPLACE, 0 DELETE.** Phân loại so với source V2 ngay trước đợt này; chưa đối chiếu lại được GitHub main. Chỉ áp dụng nối tiếp trên bản V2 mới nhất đã có các đợt sửa trước. Không phải gói full source để ghi đè một repo cũ.

## Quy tắc gói từ nay
Mỗi đợt fix tạo thư mục mới theo số: GITHUB_UPLOAD_FINAL_1, GITHUB_UPLOAD_FINAL_2, … với audit riêng cùng số. Chỉ chứa các file thực sự đổi trong đợt đó, lấy nội dung mới nhất. Không gộp lại các gói trước, không sửa/xóa thư mục GITHUB_UPLOAD_FINAL hoặc các gói đã bàn giao. Không upload hai phiên bản cùng đường dẫn theo thứ tự ngược thời gian.

| Thao tác | Đường dẫn từ gốc repository | Nhóm |
|---|---|---|
| REPLACE | `src/components/simulator/BaiChoiGameEngine.ts` | Runtime — bộ lượt hô solo Bình Định khớp thẻ được phát |
| REPLACE | `src/components/simulator/BaiChoiSimulator.tsx` | Runtime — mở hội nguyên bản, chuyển câu sau trao cờ |
| REPLACE | `src/components/simulator/ImportedGame.test.ts` | Tests — quân đã phát, cờ thật, kết thúc ván |
| REPLACE | `src/components/simulator/WorldInteractions.test.ts` | Tests — hoạt cảnh Hiệu và cờ thực trong scene |
| CREATE | `docs/SOLO_BINH_DINH_FLAG_FIX_2026-12-02.md` | Tài liệu — nguyên nhân, thay đổi, bằng chứng/giới hạn |
| REPLACE | `UPLOAD_TO_GITHUB.md` | Tài liệu — danh sách riêng đợt này |

## Nguyên nhân và sửa
Kho local chỉ có một thẻ lớn Bình Định published, gồm Bát Bồng–Tam Quăng–Chín Cu; mọi người nhận thẻ này nhưng engine vẫn gọi cả quân khác (như Tám Miểng trong ảnh). Không ai có quân nên không ai nhận cờ. Đã giới hạn lượt tính điểm vào quân thực sự có trên thẻ đã phát, không bịa thêm thẻ hoặc cấp cờ sai. Khi kho hiện tại chỉ có một thẻ thì có ba lượt tính điểm; số lượt tự tăng theo quân trên các thẻ thực sự được phát khi có thêm tư liệu.

Mở hội dùng Tứ Cẳng nguyên bản sau trống. Nếu quân đó không được phát, đoạn đó chỉ là mở hội (HUD hiển thị Mở hội), chưa tính một lượt báo trúng. Sau mở hội mới gọi các quân hợp lệ. Đã thêm yêu cầu chuyển câu chờ người Hiệu phát cờ xong; không bỏ qua hoạt cảnh và không rút tiếp khi ván đã kết thúc. Không thay multiplayer/voice/analytics/Admin hoặc dữ liệu Production.

## Kiểm thử
- npm run typecheck: PASS.
- npm run build: PASS; vẫn có cảnh báo chunk lớn hiện có.
- npm test: **263/263 PASS**, 0 fail/skip.
- Regression dùng tài nguyên Bình Định thực: mọi lượt tính điểm có người nhận cờ hợp lệ; người chơi báo trúng hoặc nhường cho máy đều hết ván đúng kết quả.
- Regression scene thực: Hiệu trao cờ, tổng cờ trong scene khớp điểm, chỉ chuyển câu sau hết hàng đợi. Chưa kiểm trực quan trình duyệt/tablet/Production trong lượt này.

## Dependency, audit và giới hạn
Không dependency mới; không thay package.json hoặc pnpm-lock.yaml trong đợt này. Không SQL/env/migration. Audit ../GITHUB_UPLOAD_FINAL_1_AUDIT.json ghi hash trước sửa và SHA-256 source/bản sao; gói ../GITHUB_UPLOAD_FINAL_1 giữ cấu trúc repository, không .env/credentials/QA_LOGIN/node_modules/dist/dữ liệu riêng. Gói GITHUB_UPLOAD_FINAL cũ giữ nguyên.

Không xác nhận được main hiện tại: connector trước đó trả 404, Git HTTPS chưa có đăng nhập, ZIP main cũ không còn. Danh sách 6 file là delta chính xác của đợt sửa local này, không phải kết quả đối chiếu main mới nhất. Không tự push/deploy, không sửa dữ liệu Production.
