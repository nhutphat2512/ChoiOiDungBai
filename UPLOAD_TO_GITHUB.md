# GITHUB_UPLOAD_FINAL_9 — ĐA DẠNG BÀI SINGLE BÌNH ĐỊNH

**7 file: 1 CREATE / 6 REPLACE / 0 DELETE**, theo source V2 trước sửa. Gói incremental riêng nối tiếp FINAL_8, không gộp/ghi đè các gói cũ. Chưa xác minh main GitHub mới nhất; số lượng không được coi là chênh lệch main.

| Thao tác | Đường dẫn từ gốc repository | Nhóm |
|---|---|---|
| REPLACE | `src/components/simulator/BaiChoiGameEngine.ts` | Runtime |
| REPLACE | `src/components/simulator/BaiChoiSimulator.tsx` | Runtime |
| REPLACE | `src/components/simulator/ImportedGame.test.ts` | Tests |
| REPLACE | `src/components/simulator/CallSequence.test.ts` | Tests |
| REPLACE | `src/components/simulator/WorldInteractions.test.ts` | Tests |
| REPLACE | `UPLOAD_TO_GITHUB.md` | Tài liệu |
| CREATE | `docs/FINAL_9_VARIED_BINH_DINH_2026-12-02.md` | Tài liệu |

Single Bình Định ghép ba quân từ sáu quân có ảnh/audio published, không lặp ngay tay trước; NPC có tổ hợp khác nhau. Gọi ngẫu nhiên toàn pool, không ép ba lượt trúng hoặc luôn Tứ Cẳng đầu. Ghi rõ bộ ghép trải nghiệm; không dùng ảnh thẻ lớn nguyên gốc để giả tổ hợp mới. Không thêm/publish tài nguyên giả. Hội An và multiplayer giữ nguyên.

Typecheck PASS; build PASS (cảnh báo chunk lớn); 274/274 tests PASS, gồm 100 ván với tài nguyên thật và regression cờ/trao thưởng. Chưa chạy lại full browser/Production đợt này. Chi tiết trong docs/FINAL_9_VARIED_BINH_DINH_2026-12-02.md.

Không dependency/package.json/lockfile/env/SQL mới. ../GITHUB_UPLOAD_FINAL_9_AUDIT.json đối chiếu SHA-256 trước sửa/source/copy. Không .env/credentials/node_modules/dist; không push/deploy/Production.


## Bổ sung theo yêu cầu: Lượt tiếp giữ quân trúng
Nút Lượt tiếp ở single hai map nay dùng advanceCall: chỉ sau khi hô xong, nếu quân vừa gọi có trên tay và chưa nhận cờ thì xử lý như Báo trúng, cập nhật lời phản hồi/động tác và chờ hàng đợi phát cờ xong trước câu mới. Quân không có trên tay thì tiếp tục bình thường. Đủ cờ thứ ba phải kết thúc ván, không rút câu mới. Bấm lặp không cấp cờ hai lần, bấm lúc đang hô không cấp cờ. Không đổi multiplayer.

Typecheck PASS, build PASS (cảnh báo chunk lớn hiện có), toàn bộ 274/274 tests PASS. Regression mới chạy 40 ván mỗi map, kiểm cờ theo tay thực, không claim sớm, không double-award và không bỏ qua kết thúc khi đủ ba cờ. Chưa kiểm lại full browser/Production. Cập nhật ngay GITHUB_UPLOAD_FINAL_9 và audit, không tạo FINAL_10; số file giữ nguyên 7 (1 CREATE/6 REPLACE).
