# GITHUB_UPLOAD_FINAL_2 — ĐÈN CHÒI, HOA ĐĂNG, NGƯỜI THỨ NĂM

**Gói riêng đợt này: 9 file — 1 CREATE, 8 REPLACE, 0 DELETE.** Chênh lệch với source V2 trước đợt sửa; chưa xác minh lại GitHub main hiện tại. Áp dụng nối tiếp các bản trước trên source V2 mới nhất; không dùng như gói full source cho repo cũ.

| Thao tác | Đường dẫn từ gốc repository | Nhóm |
|---|---|---|
| REPLACE | `src/components/simulator/HoiAnWorld.ts` | Runtime — đèn ngoài chòi, hoa đăng né bến |
| REPLACE | `src/multiplayer/OnlineWorld.ts` | Runtime — giới hạn dựng avatar theo frame, giảm cập nhật xương |
| REPLACE | `src/multiplayer/client.ts` | Runtime — API timeout và lỗi rõ ràng |
| REPLACE | `src/components/simulator/WorldInteractions.test.ts` | Tests — đèn/hoa đăng |
| REPLACE | `src/components/simulator/OnlineWorld.test.ts` | Tests — 4→5→9 avatar thật |
| REPLACE | `server/multiplayer.test.ts` | Tests — người thứ 5 join giữa bốn client poll |
| REPLACE | `src/utils/chantSynchronization.test.ts` | Tests — request treo được giải phóng |
| CREATE | `docs/FINAL_2_LANTERNS_AND_FIFTH_PLAYER_2026-12-02.md` | Nguyên nhân, sửa đổi, bằng chứng và giới hạn |
| REPLACE | `UPLOAD_TO_GITHUB.md` | Danh sách riêng đợt này |

## Thay đổi và giới hạn
Đèn ở ngoài mép mái, không còn nằm trong vùng nhìn chòi. Hoa đăng có vùng tránh mặt bến cả khi sinh lẫn di chuyển. Multiplayer dựng tối đa một nhân vật mới mỗi frame, giảm cập nhật xương của avatar từ xa; request có thời hạn 15 giây thay vì busy vô hạn. Tests mốc 4→5→9 đạt, nhưng chưa tái hiện được lỗi người thứ năm trên thiết bị/Production thực; không khẳng định đã xử lý mọi nguyên nhân. Đã xác nhận lỗi ngay lúc người thứ năm vào phòng chờ, trước ready/audio; kiểm thử trong gói tập trung đúng mốc lobby đó. Không bỏ auth hay đổi luật để vượt lỗi.

## Kiểm thử
npm run typecheck PASS; npm run build PASS (còn cảnh báo chunk lớn); npm test **268/268 PASS**, 0 fail/skip. Bao gồm đèn ngoài chòi ở hai map, hoa đăng không vào bến sau 180 giây, avatar thật 4→5→9, fifth join đồng thời polling, API timeout và toàn bộ regression hiện có. Chưa kiểm trực quan trình duyệt/5 thiết bị vật lý/Production ở đợt này.

## Dependency, gói và audit
Không dependency mới; package.json/pnpm-lock.yaml không đổi trong đợt này. Không migration/SQL/env. ../GITHUB_UPLOAD_FINAL_2 chỉ chứa chín file trên; ../GITHUB_UPLOAD_FINAL_2_AUDIT.json đối chiếu SHA-256 source/copy và hash trước sửa. GITHUB_UPLOAD_FINAL và GITHUB_UPLOAD_FINAL_1 giữ nguyên, không gộp/ghi đè. Không .env, credentials, node_modules, dist hoặc dữ liệu riêng. Không push/deploy hay thay Production. Baseline GitHub main chưa được xác minh lại, số Create/Replace là so với source local trước fix.
