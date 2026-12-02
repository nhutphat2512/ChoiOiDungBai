# GITHUB_UPLOAD_FINAL_10 — SỬA ẢNH QUÂN CẦM TAY BÌNH ĐỊNH

**4 file: 1 CREATE / 3 REPLACE / 0 DELETE**, theo V2 trước sửa. Áp dụng sau FINAL_9. Gói FINAL_9 giữ nguyên và được xác minh lại hash theo audit; không gộp/ghi đè. Chưa xác minh GitHub main hiện tại.

| Thao tác | Đường dẫn từ gốc repository |
|---|---|
| REPLACE | `src/components/simulator/BaiChoiGameEngine.ts` |
| REPLACE | `src/components/simulator/ImportedGame.test.ts` |
| REPLACE | `UPLOAD_TO_GITHUB.md` |
| CREATE | `docs/FINAL_10_HELD_CARDS_2026-12-02.md` |

Runtime: BaiChoiGameEngine.ts dùng đúng ảnh từng card Bình Định đã published cho handImageUrl, không lấy ảnh thẻ ba quân làm ảnh một quân. ImportedGame.test.ts là regression tay player/NPC; hai file Markdown là tài liệu. Không tạo/chỉnh asset, không đổi luật, audio hoặc dữ liệu.

Typecheck PASS; build PASS (cảnh báo chunk lớn); 275/275 tests PASS. Đã xem file ảnh gốc Chín Gối, chưa kiểm lại toàn cảnh 3D/browser/Production đợt này. Chi tiết trong docs/FINAL_10_HELD_CARDS_2026-12-02.md.

Không dependency/package.json/lockfile/env/SQL mới. Gói ../GITHUB_UPLOAD_FINAL_10 và audit ../GITHUB_UPLOAD_FINAL_10_AUDIT.json khớp SHA-256 source/copy. Không .env/credentials/node_modules/dist. Không push/deploy.
