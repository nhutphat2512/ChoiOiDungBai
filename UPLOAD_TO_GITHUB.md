# UPLOAD DUY NHẤT — MULTIPLAYER CÓ MÃ ADMIN + ANALYTICS/PRIVACY/THƯƠNG HIỆU

Chốt 01/12/2026. Đã đọc lại GitHub main trong Chrome đăng nhập: commit **3f632d0640d5f9c8c4ab6e36c019469ee4b2ccf7** vẫn là bản mới nhất ở thời điểm kiểm tra. Đối chiếu từng byte với ZIP `ChoiOiDungBai-main (2).zip` có cùng commit. Không cộng máy móc danh sách các đợt trước.

**69 file: 12 CREATE, 57 REPLACE, 0 DELETE.** Đây là gói hợp nhất; không upload riêng gói analytics 40 file rồi lấy bản multiplayer cũ ghi đè. Chỉ lấy phiên bản mới nhất trong V2/gói bên dưới.

| Thao tác | Đường dẫn đầy đủ từ gốc repository | Nhóm |
|---|---|---|
| REPLACE | `CLOUD_UPLOAD_MANIFEST.json` | Backend/runtime |
| REPLACE | `UPLOAD_TO_GITHUB.md` | Tài liệu |
| CREATE | `docs/ANALYTICS_MEASUREMENT_AND_ROLLOUT.md` | Tài liệu |
| CREATE | `docs/LEGAL_PRIVACY_SECURITY_AUDIT_2026.md` | Tài liệu |
| CREATE | `docs/MULTIPLAYER_TRIAL_ACCESS_AND_QA.md` | Tài liệu |
| REPLACE | `index.html` | Frontend/nội dung |
| REPLACE | `package.json` | Dependency |
| REPLACE | `pnpm-lock.yaml` | Dependency |
| REPLACE | `scripts/preview-multiplayer-local.ts` | QA local — không chạy Production |
| REPLACE | `scripts/qa-audio-monitor.ts` | QA local — không chạy Production |
| REPLACE | `server.ts` | Backend/runtime |
| REPLACE | `server/adminAccounts.ts` | Backend/runtime |
| REPLACE | `server/cloudApp.ts` | Backend/runtime |
| REPLACE | `server/cloudStore.ts` | Backend/runtime |
| REPLACE | `server/experienceApi.test.ts` | Tests |
| REPLACE | `server/experienceApi.ts` | Backend/runtime |
| REPLACE | `server/multiplayer.test.ts` | Tests |
| REPLACE | `server/multiplayer.ts` | Backend/runtime |
| CREATE | `server/multiplayerAccess.test.ts` | Tests |
| CREATE | `server/multiplayerAccess.ts` | Backend/runtime |
| REPLACE | `server/multiplayerCloudHttp.test.ts` | Tests |
| CREATE | `server/multiplayerGame.test.ts` | Tests |
| CREATE | `server/multiplayerGame.ts` | Backend/runtime |
| REPLACE | `server/siteOperations.ts` | Backend/runtime |
| REPLACE | `server/voiceClient.test.ts` | Tests |
| REPLACE | `src/App.tsx` | Frontend/nội dung |
| REPLACE | `src/components/Footer.tsx` | Frontend/nội dung |
| REPLACE | `src/components/MaintenanceScreen.tsx` | Frontend/nội dung |
| REPLACE | `src/components/SiteOperations.tsx` | Frontend/nội dung |
| REPLACE | `src/components/StartupScreen.tsx` | Frontend/nội dung |
| REPLACE | `src/components/simulator/AudioManager.ts` | Frontend/nội dung |
| REPLACE | `src/components/simulator/BaiChoiSimulator.tsx` | Frontend/nội dung |
| REPLACE | `src/components/simulator/ConceptPlayerRig.ts` | Frontend/nội dung |
| REPLACE | `src/components/simulator/OnlineWorld.test.ts` | Tests |
| REPLACE | `src/components/simulator/SettingsManager.ts` | Frontend/nội dung |
| REPLACE | `src/components/simulator/SettingsModal.tsx` | Frontend/nội dung |
| REPLACE | `src/components/views/AdminShell.tsx` | Frontend/nội dung |
| REPLACE | `src/components/views/AdminView.tsx` | Frontend/nội dung |
| REPLACE | `src/components/views/ExperienceAnalytics.tsx` | Frontend/nội dung |
| REPLACE | `src/components/views/HomeView.tsx` | Frontend/nội dung |
| CREATE | `src/components/views/MultiplayerAccessPanel.tsx` | Frontend/nội dung |
| REPLACE | `src/components/views/NotFoundView.tsx` | Frontend/nội dung |
| REPLACE | `src/components/views/SocialHubView.tsx` | Frontend/nội dung |
| REPLACE | `src/components/views/admin-cms.css` | Frontend/nội dung |
| REPLACE | `src/context/AppContext.tsx` | Frontend/nội dung |
| REPLACE | `src/data/initialData.ts` | Frontend/nội dung |
| REPLACE | `src/data/translations.ts` | Frontend/nội dung |
| REPLACE | `src/experience/PrivacyChoice.tsx` | Frontend/nội dung |
| REPLACE | `src/experience/UpdateHistory.tsx` | Frontend/nội dung |
| REPLACE | `src/experience/analytics.ts` | Frontend/nội dung |
| REPLACE | `src/experience/analyticsReport.ts` | Frontend/nội dung |
| REPLACE | `src/experience/experience.css` | Frontend/nội dung |
| REPLACE | `src/experience/types.ts` | Frontend/nội dung |
| REPLACE | `src/lib/firebase.ts` | Frontend/nội dung |
| REPLACE | `src/multiplayer/ExperienceGateway.tsx` | Frontend/nội dung |
| CREATE | `src/multiplayer/GameOrientationHint.tsx` | Frontend/nội dung |
| REPLACE | `src/multiplayer/OnlineGameHud.tsx` | Frontend/nội dung |
| REPLACE | `src/multiplayer/OnlineWorld.ts` | Frontend/nội dung |
| REPLACE | `src/multiplayer/VoiceController.ts` | Frontend/nội dung |
| REPLACE | `src/multiplayer/client.ts` | Frontend/nội dung |
| REPLACE | `src/multiplayer/multiplayer.css` | Frontend/nội dung |
| CREATE | `src/multiplayer/nameplate.ts` | Frontend/nội dung |
| REPLACE | `src/multiplayer/protocol.ts` | Frontend/nội dung |
| REPLACE | `src/utils/adminCms.test.ts` | Tests |
| REPLACE | `src/utils/experience.test.ts` | Tests |
| REPLACE | `src/utils/experienceUx.test.ts` | Tests |
| CREATE | `src/utils/privacyAnalytics.test.ts` | Tests |
| CREATE | `src/utils/publicContent.ts` | Frontend/nội dung |
| REPLACE | `vercel.json` | Backend/runtime |

## Kết quả và phạm vi

Node.js **22.23.5**: `npm run typecheck` PASS, `npm run build` PASS, `npm test` **234/234 PASS**. Native ESM backend regression thực sự emit và nạp không có tsx loader: tái hiện JSON import lỗi cũ rồi xác nhận health/site-content/site-operations HTTP 200. Build còn cảnh báo chunk >500kB, không che cảnh báo. `pnpm@10.28.0 audit --prod` không báo lỗ hổng đã biết; đây không phải chứng nhận an toàn tuyệt đối.

Khóa mã đã có backend dùng chung store, không chỉ nút UI: PIN crypto 6 số dùng lại được, HMAC có secret, cookie ký/hết hạn/thu hồi, rate limit, quyền CMS và CSRF. Tạo/join/info/action/pose/voice/realtime đều bị chặn nếu thiếu quyền. Mã chỉ hiện đầy đủ ngay lúc Admin tạo. Không có mã thật trong gói.

Chủ phòng kick có xác nhận/backend kiểm quyền, giữ slot trống/không tự thêm bot, chặn session/link cũ; lưu retry khi provider ngắt thất bại. Tự sẵn sàng → vào đúng chòi → chia bộ ba khác nhau → barrier audio → lịch hô → cửa sổ báo trúng → lượt tiếp. Chỉ trả bài riêng cho từng client; reconnect giữ bài. Mặc định nghe voice bật sau kết nối chủ động, mic tắt; game audio riêng.

Browser hai origin local với cookie riêng đã kiểm: cấp mã, cùng mã dùng hai lần, link mời yêu cầu unlock, giữ room/avatar, tự chia hai bộ khác nhau, phát hết Hương 48s rồi tự phát lượt 44.3s, kick/chặn join lại và thu hồi phiên đang chơi. Đo rAF p50 ~16.7ms, p95 ~16.9–17.1ms, trung bình ~58.4–60FPS ở mẫu ổn định; RTT phòng 3–5ms; lệch đầu phát hai lượt 1.874ms và 0.501ms. Chỉ là hai client trên cùng máy, không suy ra hết lag với 5 người qua Internet. Không tính mẫu dialog chặn JS hoặc HMR là đo hiệu năng ổn định.

Solo không cần mã; nameplate tiếng Việt hiển thị ở góc 3/ẩn góc 1, theo đầu rig. Gợi ý xoay ngang chỉ trong game, đóng hoạt động sau sửa pointer-events; đã kiểm viewport 390px. Chưa có iOS/Android vật lý. Không có đủ 5 người thật để xác nhận yêu cầu hiệu năng trên mạng thực.

## Giới hạn cần kiểm tra trước phát hành

- LiveKit local: signaling có phản hồi nhưng ICE không nối được trong môi trường browser kiểm thử. Chưa xác nhận voice/mic/data-channel chuyển động end-to-end qua Internet hoặc latency chuyển động. Không đổi bảo mật browser/Production để ép PASS. Cần nhóm test 5 người với SFU/TURN/ICE thực, thiết bị và mạng thật.
- LiveKit Cloud hỗ trợ revocation; self-hosted không mặc nhiên thu hồi cached JWT khi removeParticipant. Token chỉ 2 phút và không vượt hạn grant; backend không cấp lại cho phiên hết quyền, app tự ngắt. **Không tuyên bố thu hồi tức thời mọi cached token trên self-hosted.** Xem tài liệu trial để chốt provider/admission phù hợp.
- Kho local Hội An đủ 165 bộ ba; Bình Định chỉ có **1 thẻ lớn đã công bố hợp lệ**, nên nhiều người tại map này bị từ chối chia trùng với thông báo có kiểm soát. Nhóm cần bổ sung và công bố thẻ thật trong CMS; không tự chế dữ liệu.
- Claim/Hô Tới/bot thắng/reconnect có integration tests. Trong browser cửa sổ báo trúng đã mở đúng sau audio nhưng thao tác click trễ cửa sổ; không báo click đó PASS. Vietsub vẫn giữ tình trạng/giới hạn của CMS hiện có, không dùng transcript giả hoặc tuyên bố đã kiểm chứng audio mới.

## Cấu hình người vận hành tự thực hiện

1. Upload đúng tất cả Create/Replace trong bảng và giữ nguyên đường dẫn/chữ hoa thường. Không xóa file khác trên main.
2. Giữ Node 22, pnpm@10.28.0 và `pnpm install --frozen-lockfile`. Không thiếu hai module server mới trong CLOUD_UPLOAD_MANIFEST.json. JSON ESM hotfix được giữ.
3. Trước cho người được mời truy cập, tự đặt **MULTIPLAYER_ACCESS_SECRET** bí mật ngẫu nhiên >=32 ký tự ở backend Vercel. Không dùng tiền tố VITE_, không gửi secret qua chat/source. Thiếu secret khóa multiplayer (503). Không dùng lại secret analytics/LiveKit. Đổi secret làm mất hiệu lực digest/PIN cũ và cookie, cần cấp lại mã.
4. Kiểm tra MULTIPLAYER_ENABLED và cấu hình Supabase/LiveKit đã có theo tài liệu triển khai. Không có bảng hoặc SQL migration mới đợt này. Xác minh app_documents/RLS/private registry và cleanup RPC/cron đã có, không cấp public read. Codex không chạy SQL hay sửa env/Production.
5. Sau bản deploy do người vận hành chủ động thực hiện: xem runtime logs/health; vào CMS bằng quyền Admin/Super Admin để tạo mã thử; thử link không quyền và thu hồi; kiểm tra nhóm 5 người, voice/TURN và hai map sau bổ sung thẻ phù hợp. Không quảng bá multiplayer phát hành đại trà chỉ vì có PIN.

## Dependency và bảo toàn đợt trước

Không thêm dependency trực tiếp cho multiplayer. Giữ **exceljs@4.4.0**, overrides bảo mật `exceljs>uuid=11.1.1`, `@grpc/grpc-js=1.13.6`. **Cần upload package.json và pnpm-lock.yaml** vì vẫn khác main từ đợt analytics trước; không chỉ upload file UI.

Giữ consent v2, rút đồng ý/chống trùng nhiều tab, Firebase lazy init, Excel XLSX 3 sheet/CSV, tên thương hiệu, hotfix JSON Node22 và các tư liệu/pose/photobooth/cờ/nhạc cụ hiện có. Không khôi phục popup tracking cũ. Tracking công khai **không tự bật**: ANALYTICS_ENABLED + salt >=32 + ANALYTICS_PRIVACY_REVIEWED chỉ do người vận hành quyết định sau khi đóng các mục pháp lý/privacy còn mở. Chưa có email liên hệ dữ liệu do người vận hành cung cấp; không bịa email.

PIN là giới hạn truy cập, không phải miễn giấy phép. Solo và multiplayer cần được chuyên gia/cơ quan có thẩm quyền phân loại theo chức năng thực tế; không kết luận dự án đã đủ điều kiện. Đọc docs/MULTIPLAYER_TRIAL_ACCESS_AND_QA.md và docs/LEGAL_PRIVACY_SECURITY_AUDIT_2026.md. Việc đặt tên/thương hiệu trong ảnh raster vẫn cần designer duyệt, không sửa tài sản gốc trong đợt này.

## Gói upload, SHA-256 và dữ liệu loại trừ

`../GITHUB_UPLOAD_FINAL` chứa đúng các file bảng trên, giữ cây thư mục. `../GITHUB_UPLOAD_FINAL_AUDIT.json` ghi SHA-256 source/bản sao/baseline; bản gói cũ được giữ trong thư mục BACKUP. `../CHOIOI_MULTIPLAYER_QA_20261201` và `../CHOIOI_PRIVACY_QA_20261201` chỉ chứa bằng chứng local, không upload.

Không có .env, credentials, node_modules, dist, private data hoặc registry/mã thử trong gói. Đã đối chiếu cả các file có trên ZIP nhưng nằm ngoài bộ quét source: không có khác biệt bổ sung; ảnh/quân bài/audio/resources/timing/ASR được giữ nguyên. Không thay đổi dữ liệu Supabase Production.

Các file local .dockerignore, Dockerfile, render.yaml, docs/ChoiOiDungBai_V3.md, README.md thuộc template/nhánh triển khai ngoài phạm vi Vercel nên không đưa vào gói. README 2.md chỉ có trên main được giữ nguyên, không phải DELETE. Không push GitHub, deploy, chạy SQL hay sửa biến môi trường.
