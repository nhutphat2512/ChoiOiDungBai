# GÓI BÀN GIAO V2 — 02/12/2026

**48 file trong gói. Phân loại theo baseline cũ: 4 CREATE, 44 REPLACE, 0 DELETE. Chưa xác minh với GitHub main mới nhất.**

GitHub connector trả 404; Git HTTPS chưa đăng nhập. ZIP main và audit cũ không còn ở Downloads. Danh sách dưới giữ 39 file bàn giao trước, lấy nội dung mới nhất của từng file trong V2, cộng 9 file của hotfix này. Đây là danh sách gói review, không phải kết quả đối chiếu lại main ngày 02/12. Không tự upload toàn gói nếu chưa đối chiếu lại main, tránh ghi đè thay đổi mới trên GitHub. Baseline lịch sử: 2a9f5eaee858e6e50a5376643660c9c5e845ee57.

| Thao tác theo baseline cũ | Đường dẫn từ gốc repository | Nhóm |
|---|---|---|
| REPLACE | `UPLOAD_TO_GITHUB.md` | Tài liệu |
| CREATE | `docs/AGGREGATE_TRAFFIC_AND_PERFORMANCE.md` | Tài liệu |
| REPLACE | `docs/ANALYTICS_MEASUREMENT_AND_ROLLOUT.md` | Tài liệu |
| CREATE | `docs/MULTIPLAYER_FULL_ROUND_QA_2026-12-01.md` | Tài liệu |
| CREATE | `docs/MULTIPLAYER_HOTFIX_2026-12-02.md` | Tài liệu |
| REPLACE | `docs/PRIVACY_POLICY_REVIEW_2026-12-01.md` | Tài liệu |
| REPLACE | `package.json` | Dependency/kiểm thử |
| CREATE | `scripts/five-listener-review.ts` | QA local |
| REPLACE | `scripts/preview-multiplayer-local.ts` | QA local |
| REPLACE | `scripts/scene-review.ts` | QA local |
| REPLACE | `server/cloudApp.ts` | Runtime backend |
| REPLACE | `server/experienceApi.test.ts` | Tests |
| REPLACE | `server/experienceApi.ts` | Runtime backend |
| REPLACE | `server/multiplayer.test.ts` | Tests |
| REPLACE | `server/multiplayer.ts` | Runtime backend |
| REPLACE | `server/multiplayerGame.ts` | Runtime backend |
| REPLACE | `server/websiteUpdatesCloud.test.ts` | Tests |
| REPLACE | `src/App.tsx` | Runtime frontend |
| REPLACE | `src/components/SiteOperations.tsx` | Runtime frontend |
| REPLACE | `src/components/simulator/AudioManager.test.ts` | Tests |
| REPLACE | `src/components/simulator/AudioManager.ts` | Runtime frontend |
| REPLACE | `src/components/simulator/BaiChoiGameEngine.ts` | Runtime frontend |
| REPLACE | `src/components/simulator/BaiChoiSimulator.tsx` | Runtime frontend |
| REPLACE | `src/components/simulator/CallSequence.test.ts` | Tests |
| REPLACE | `src/components/simulator/FestivalPresentation.ts` | Runtime frontend |
| REPLACE | `src/components/simulator/FestivalRewards.ts` | Runtime frontend |
| REPLACE | `src/components/simulator/HoiAnWorld.ts` | Runtime frontend |
| REPLACE | `src/components/simulator/RewardPresentation.ts` | Runtime frontend |
| REPLACE | `src/components/simulator/WorldInteractions.test.ts` | Tests |
| REPLACE | `src/components/views/ExperienceAnalytics.tsx` | Runtime frontend |
| REPLACE | `src/context/AppContext.tsx` | Runtime frontend |
| REPLACE | `src/experience/PrivacyChoice.tsx` | Runtime frontend |
| REPLACE | `src/experience/analytics.ts` | Runtime frontend |
| REPLACE | `src/experience/analyticsReport.ts` | Runtime frontend |
| REPLACE | `src/lib/firebase.ts` | Runtime frontend |
| REPLACE | `src/multiplayer/ChantSynchronizer.ts` | Runtime frontend |
| REPLACE | `src/multiplayer/ExperienceGateway.tsx` | Runtime frontend |
| REPLACE | `src/multiplayer/OnlineGameHud.tsx` | Runtime frontend |
| REPLACE | `src/multiplayer/OnlineWorld.ts` | Runtime frontend |
| REPLACE | `src/multiplayer/client.ts` | Runtime frontend |
| REPLACE | `src/multiplayer/multiplayer.css` | Runtime frontend |
| REPLACE | `src/multiplayer/protocol.ts` | Runtime frontend |
| REPLACE | `src/utils/adminCms.test.ts` | Tests |
| REPLACE | `src/utils/analyticsReport.test.ts` | Tests |
| REPLACE | `src/utils/chantSynchronization.test.ts` | Tests |
| REPLACE | `src/utils/experience.test.ts` | Tests |
| REPLACE | `src/utils/onlineGameplayHotfix.test.ts` | Tests |
| REPLACE | `src/utils/privacyAnalytics.test.ts` | Tests |

## Thay đổi mới nhất
- HUD tối đa 440 px, ảnh quân 58 px desktop / 44 px mobile, gọn hơn ở góc thứ nhất.
- Bình Định: trống rồi Tứ Cẳng đầy đủ từ đầu, dùng cùng quân mở đầu solo/multiplayer; không chạy clip trích mở hội rồi cắt ngang. Không sửa byte ảnh/audio hoặc dữ liệu Production.
- Audio có vòng điều khiển riêng 50 ms, không chờ frame 3D. Sửa race ready cuối, thêm xác nhận nhận lịch cả phòng trước đếm ngược, không tua cắt âm đầu. Lệch nhỏ dùng playback rate giới hạn 0,98–1,02; nhận quá trễ thì giữ phòng để chuẩn bị lại. Chỉ lỗi thật mới hiện thử lại.
- Cờ neo sát sàn chòi thay vì gần mái. Server lưu sự kiện trao cờ theo timestamp và chỗ ngồi, mọi client dựng cùng đường đi/Hiệu/cờ kể cả nhận muộn. Không lộ thẻ người khác.
- Giữ tự chuyển câu sau phát cờ, 15 giây báo trúng, tự Hô Tới và quà đúng map của đợt trước. Giữ analytics tổng hợp, privacy, mã Admin/voice, Excel/CSV và hotfix JSON ESM.

## Typecheck
npm run typecheck PASS, Node.js 22.23.5.

## Production build
npm run build PASS; vẫn cảnh báo chunk >500 kB. Không mất kiểm tra native Node ESM.

## Tests
npm test **261/261 PASS**, 0 fail/skip. Có phòng năm người với cùng lịch, năm listener không phụ thuộc render, race ready cuối, hai/năm client HTTP chơi hết ván và cùng kết quả, sự kiện cờ giống nhau trên mọi client, hai world cùng vị trí Hiệu, cờ sát sàn cả hai map, câu mở đầu và không seek cắt đầu lời hát.

## Browser thật — phần chưa kiểm chứng
Ngày 01/12 đã chơi hết ván hai phiên thật qua 10 câu (bản trước hotfix 02/12). Không dùng kết quả đó để tuyên bố bản mới đạt năm thiết bị. Lượt 02/12 browser tích hợp không khả dụng, Chrome native hết thời gian chờ: chưa xác minh live audio năm bộ phát, HUD bằng đo màn hình thật, nghe lại “em ơi…” bằng tai, laptop/tablet vật lý, mạng Internet/Safari hoặc Production. Harness /qa/five đã chuẩn bị để kiểm tiếp ở localhost; không cài vào backend Production. Chi tiết: docs/MULTIPLAYER_HOTFIX_2026-12-02.md.

## Dependency và triển khai
Không dependency mới, không đổi pnpm-lock.yaml. package.json có thay đổi giới hạn npm test còn hai worker từ đợt trước. Không migration/SQL/env mới. Cần cập nhật đồng thời frontend/backend của hotfix rồi kiểm lại phòng mới 5 thiết bị; không tuyên bố Production đã sửa trước kiểm chứng. Không mở RLS/khách ghi dữ liệu, không đưa secret ra frontend.

## Gói và SHA-256
../GITHUB_UPLOAD_FINAL giữ cấu trúc repository, chỉ bản mới nhất của từng file; ../GITHUB_UPLOAD_FINAL_AUDIT.json có SHA-256 source/bản sao, ghi rõ baseline chưa xác minh. Không .env, credentials, QA_LOGIN.json, node_modules, dist, dữ liệu riêng hoặc .DS_Store. Gói review trước được giữ bằng backup. Không push/deploy, không sửa dữ liệu Production.
