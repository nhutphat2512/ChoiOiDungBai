# DANH SÁCH UPLOAD CUỐI — UI/CMS/không gian Bài Chòi 30/11/2026

Đối chiếu từng byte với GitHub main **8c342733869f38e8922da511003569ab70330ffe**, ZIP `ChoiOiDungBai-main (1).zip`. Chỉ lấy bản mới nhất tại V2.

**33 file: 13 CREATE, 20 REPLACE, 0 DELETE.** Không upload lại file không đổi. Không dùng danh sách 26/29 file cũ.

| Thao tác | Đường dẫn từ gốc repository | Nhóm |
|---|---|---|
| REPLACE | `CLOUD_UPLOAD_MANIFEST.json` | Backend/runtime |
| REPLACE | `UPLOAD_TO_GITHUB.md` | Tài liệu |
| CREATE | `docs/BAI_CHOI_CULTURAL_ASSET_AUDIT.md` | Tài liệu |
| CREATE | `docs/UI_CMS_SCENE_RELEASE_2026-11-30.md` | Tài liệu |
| REPLACE | `scripts/preview-multiplayer-local.ts` | QA local (không chạy Production) |
| CREATE | `scripts/scene-review.ts` | QA local (không chạy Production) |
| REPLACE | `server.ts` | Backend/runtime |
| REPLACE | `server/cloudApp.ts` | Backend/runtime |
| CREATE | `server/websiteUpdates.test.ts` | Tests |
| CREATE | `server/websiteUpdates.ts` | Backend/runtime |
| REPLACE | `src/components/simulator/BaiChoiSimulator.tsx` | Frontend/shared runtime |
| REPLACE | `src/components/simulator/ConceptPlayerRig.ts` | Frontend/shared runtime |
| CREATE | `src/components/simulator/CulturalAssets.test.ts` | Tests |
| CREATE | `src/components/simulator/CulturalInstruments.ts` | Frontend/shared runtime |
| CREATE | `src/components/simulator/FestivalFlag.ts` | Frontend/shared runtime |
| REPLACE | `src/components/simulator/FestivalHUD.tsx` | Frontend/shared runtime |
| REPLACE | `src/components/simulator/HoiAnWorld.ts` | Frontend/shared runtime |
| REPLACE | `src/components/simulator/SettingsModal.tsx` | Frontend/shared runtime |
| REPLACE | `src/components/simulator/WorldInteractions.test.ts` | Tests |
| CREATE | `src/components/simulator/floorSeating.ts` | Frontend/shared runtime |
| REPLACE | `src/components/views/AboutView.tsx` | Frontend/shared runtime |
| REPLACE | `src/components/views/AdminShell.tsx` | Frontend/shared runtime |
| REPLACE | `src/components/views/AdminView.tsx` | Frontend/shared runtime |
| CREATE | `src/components/views/WebsiteUpdatesPanel.tsx` | Frontend/shared runtime |
| CREATE | `src/experience/UpdateHistory.tsx` | Frontend/shared runtime |
| REPLACE | `src/experience/experience.css` | Frontend/shared runtime |
| CREATE | `src/experience/updates.css` | Frontend/shared runtime |
| CREATE | `src/experience/updates.ts` | Frontend/shared runtime |
| REPLACE | `src/multiplayer/ExperienceGateway.tsx` | Frontend/shared runtime |
| REPLACE | `src/multiplayer/multiplayer.css` | Frontend/shared runtime |
| REPLACE | `src/utils/adminCms.test.ts` | Tests |
| REPLACE | `src/utils/experienceUx.test.ts` | Tests |
| REPLACE | `src/utils/onlineGameplayHotfix.test.ts` | Tests |

## Dependency và triển khai
Không thêm dependency. `package.json`, `pnpm-lock.yaml`, JSON ảnh quân bài, hotfix JSON ESM và audio/subtitle không thay đổi so main, không cần upload lại. CREATE đầy đủ các module mới và REPLACE CLOUD_UPLOAD_MANIFEST.json để Vercel đóng gói closure backend.

Không cần SQL/bảng/biến môi trường mới cho CMS cập nhật; dùng jsonDocuments hiện có, key website-updates-v1. Không tự push/deploy/sửa dữ liệu Production. Sau upload chờ Ready rồi kiểm tra runtime health/site-content/site-operations, public updates và quyền CMS. Voice online vẫn cần cấu hình hiện có; đợt này không xác nhận LiveKit Production.

## Kiểm tra
Node.js 22: `npm run typecheck` PASS; `npm run build` PASS; `npm test` **199/199 PASS**. Build còn cảnh báo chunk lớn. Đã kiểm tra WebGL cả hai map, 18 góc chòi/map, chiếu, nhạc cụ, mobile viewport, CMS kho tạm, hai client multiplayer Bình Định. Giới hạn và bằng chứng: `docs/UI_CMS_SCENE_RELEASE_2026-11-30.md`; nguồn văn hóa: `docs/BAI_CHOI_CULTURAL_ASSET_AUDIT.md`.

## Gói bàn giao
`../GITHUB_UPLOAD_FINAL` chứa đúng các file trong bảng, giữ cây thư mục. `../GITHUB_UPLOAD_FINAL_AUDIT.json` ghi SHA256 source/bản sao/baseline. Ảnh nằm riêng `../CHOIOI_VISUAL_QA_20261130`, không upload vào source. Không chứa .env, credentials, node_modules, dist hay kho dữ liệu QA.

## Các khác biệt local không thuộc bản này
`.dockerignore`, `Dockerfile`, `render.yaml`, `docs/ChoiOiDungBai_V3.md`, `README.md` là nhánh triển khai/template cũ ngoài phạm vi; không đưa vào gói Vercel này. File chỉ có trên main `README 2.md` không phải yêu cầu xóa. Không có DELETE.
