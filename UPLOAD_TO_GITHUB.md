# GITHUB_UPLOAD_FINAL_11 — PHÓNG RỘNG QUÂN CẦM TAY BÌNH ĐỊNH

**5 file: 1 CREATE / 4 REPLACE / 0 DELETE**, so với V2 trước đợt sửa. Áp dụng sau FINAL_10; đây là gói bổ sung, không chứa lại toàn bộ các bản trước. Không sửa/gộp FINAL_10. Chưa xác minh GitHub main hiện tại.

| Thao tác | Đường dẫn từ gốc repository |
|---|---|
| REPLACE | `src/components/simulator/HumanoidRig.ts` |
| REPLACE | `src/components/simulator/WorldInteractions.test.ts` |
| REPLACE | `scripts/scene-review.ts` |
| REPLACE | `UPLOAD_TO_GITHUB.md` |
| CREATE | `docs/FINAL_11_READABLE_HELD_CARDS_2026-12-02.md` |

Runtime: ba quân trên bảng cầm tay dùng ba cột bằng nhau, lấp đầy bảng như Hội An; nới ngang ảnh hẹp Bình Định, giữ toàn bộ hình và tên in trên ảnh. Không đổi kích thước bảng, luật chơi hay audio. Viewer QA thêm nút xem bộ ba bằng ảnh thật; không xuất hiện trong giao diện game công khai.

Typecheck PASS; production build PASS (cảnh báo chunk lớn); 276/276 tests PASS. Đã kiểm tra trực quan góc nhìn xuống bộ ba bằng rig/world thật trên browser local cho cả Hội An và Bình Định. Chưa kiểm chứng Production hoặc tablet vật lý đợt này.

Upload đúng cấu trúc trên, không xóa file khác. Nếu chưa upload FINAL_10/các gói trước, cần áp dụng chúng trước FINAL_11. Chi tiết trong docs/FINAL_11_READABLE_HELD_CARDS_2026-12-02.md.

Không dependency, lockfile, env hoặc SQL mới. SHA-256 source/copy được đối chiếu trong ../GITHUB_UPLOAD_FINAL_11_AUDIT.json. Không .env/credentials/node_modules/dist. Không push/deploy.
