# DANH SÁCH UPLOAD CUỐI — một bản source V2

Đối chiếu 2026-11-29T23:56:51+07:00 với GitHub nhutphat2512/ChoiOiDungBai, main tại **976278b5021ba34cb9e9b57a88d6058b838076b2**. Baseline ZIP tải từ phiên Chrome đăng nhập, comment ZIP khớp commit đã xác minh. Nếu main thay đổi sau mốc này phải đối chiếu lại. Không push/deploy hoặc thay production trong lượt này.

**104 file: 63 CREATE / 41 REPLACE / 0 DELETE.** Không cộng lịch sử 84/26 file. Quét 424 file; 315 file giống baseline không upload. Năm khác biệt local cũ được loại có lý do bên dưới. Remote-only không tự xóa.

## Danh sách duy nhất

Mỗi file lấy bản mới nhất từ ChoiOiDungBai_V2. Đường dẫn từ gốc repository, phân biệt chữ hoa/thường.

| Nhóm | Thao tác | Đường dẫn |
| --- | --- | --- |
| Frontend/config runtime | REPLACE | CLOUD_UPLOAD_MANIFEST.json |
| Tài liệu | CREATE | FESTIVAL_AUDIO_REVIEW.md |
| Tài liệu | CREATE | UPLOAD_TO_GITHUB.md |
| Tài liệu | CREATE | docs/ADMIN_ACCESS.md |
| Tài liệu | CREATE | docs/ANALYTICS_REPORTS.md |
| Tài liệu | CREATE | docs/AUDIO_TRANSITION_UI_2026-11-22.md |
| Tài liệu | CREATE | docs/CHANT_ASR_REVIEW.md |
| Tài liệu | CREATE | docs/EXPERIENCE_UX_REDESIGN.md |
| Tài liệu | CREATE | docs/GAME_AUDIO_TOUCH_AUDIT_2026-11-22.md |
| Tài liệu | REPLACE | docs/MULTIPLAYER.md |
| Tài liệu | CREATE | docs/MULTIPLAYER_503_AND_ASR.md |
| Tài liệu | REPLACE | docs/SUBTITLE_INVENTORY.md |
| Frontend/config runtime | REPLACE | index.html |
| Dependency | REPLACE | package.json |
| Dependency | REPLACE | pnpm-lock.yaml |
| Assets runtime | REPLACE | public/models/npcs/chi_hieu.glb |
| Assets runtime | REPLACE | public/models/npcs/helper.glb |
| Assets runtime | REPLACE | public/models/npcs/tourist.glb |
| Assets runtime | REPLACE | public/models/players/female.glb |
| Assets runtime | REPLACE | public/models/players/male.glb |
| Dữ liệu kiểm chứng/nháp | CREATE | resources/subtitle-drafts/asr-drafts.json |
| Dữ liệu kiểm chứng/nháp | CREATE | resources/subtitle-drafts/production-audio-observation.json |
| Tooling local | CREATE | scripts/assemble-chant-drafts.py |
| Tooling local | CREATE | scripts/audit-public-core.ts |
| Tooling local | CREATE | scripts/check-multiplayer-local.ts |
| Tooling local | CREATE | scripts/export-concept-npcs.ts |
| Tooling local | CREATE | scripts/export-concept-players.ts |
| Tooling local | CREATE | scripts/finalize-cloud-metadata.ts |
| Tooling local | CREATE | scripts/migrate-cloud.ts |
| Tooling local | CREATE | scripts/preview-concept-players.ts |
| Tooling local | CREATE | scripts/preview-multiplayer-local.ts |
| Tooling local | CREATE | scripts/refine-chant-asr.py |
| Tooling local | CREATE | scripts/render-concept-preview.py |
| Tooling local | CREATE | scripts/requirements-asr.txt |
| Tooling local | CREATE | scripts/resume-large-media.ts |
| Tooling local | CREATE | scripts/secureAdminPassword.ts |
| Tooling local | CREATE | scripts/setup-admin-hash.ts |
| Tooling local | CREATE | scripts/test-cloud-cms-upload.ts |
| Tooling local | CREATE | scripts/test-cloud-cms.ts |
| Tooling local | CREATE | scripts/test-cloud-live.ts |
| Tooling local | CREATE | scripts/test-cloud-published.ts |
| Tooling local | CREATE | scripts/test-cloud-resources.ts |
| Tooling local | CREATE | scripts/test-live-admin-security.ts |
| Tooling local | CREATE | scripts/test-security-store.ts |
| Tooling local | CREATE | scripts/transcribe-chant-audio.py |
| Tooling local | CREATE | scripts/verify-admin-security.ts |
| Tooling local | CREATE | scripts/verify-live-calls.ts |
| Tests | CREATE | server/adminAccounts.test.ts |
| Tests | REPLACE | server/cloudApp.test.ts |
| Tests | CREATE | server/cloudDependencies.test.ts |
| Tests | CREATE | server/cloudSocial.test.ts |
| Tests | CREATE | server/cloudStore.test.ts |
| Backend runtime | REPLACE | server/db.ts |
| Tests | CREATE | server/esmRuntime.test.ts |
| Tests | REPLACE | server/experienceApi.test.ts |
| Backend runtime | REPLACE | server/experienceApi.ts |
| Tests | REPLACE | server/gameResources.test.ts |
| Tests | REPLACE | server/multiplayer.test.ts |
| Backend runtime | REPLACE | server/multiplayer.ts |
| Tests | CREATE | server/multiplayerCloudHttp.test.ts |
| Tests | CREATE | server/passwordHash.test.ts |
| Tests | CREATE | server/siteOperations.test.ts |
| Frontend/config runtime | REPLACE | src/App.tsx |
| Frontend/config runtime | REPLACE | src/components/Footer.tsx |
| Frontend/config runtime | REPLACE | src/components/SocialPostCard.tsx |
| Tests | REPLACE | src/components/simulator/AudioManager.test.ts |
| Tests | CREATE | src/components/simulator/AvatarGenderSelector.test.ts |
| Tests | REPLACE | src/components/simulator/BaiChoiGameEngine.test.ts |
| Frontend/config runtime | REPLACE | src/components/simulator/BaiChoiSimulator.tsx |
| Tests | CREATE | src/components/simulator/CallSequence.test.ts |
| Tests | CREATE | src/components/simulator/CalledCardReveal.test.ts |
| Tests | CREATE | src/components/simulator/Collision.test.ts |
| Tests | CREATE | src/components/simulator/ConceptNpcRig.test.ts |
| Tests | CREATE | src/components/simulator/ConceptPlayerRig.test.ts |
| Tests | REPLACE | src/components/simulator/HumanoidRig.test.ts |
| Tests | REPLACE | src/components/simulator/ImportedGame.test.ts |
| Tests | CREATE | src/components/simulator/LanternGlow.test.ts |
| Tests | CREATE | src/components/simulator/PlayerVisibility.test.ts |
| Tests | CREATE | src/components/simulator/PublishedAudioCache.test.ts |
| Tests | CREATE | src/components/simulator/TouchLook.test.ts |
| Tests | CREATE | src/components/simulator/WorldExtensions.test.ts |
| Tests | CREATE | src/components/simulator/photobooth.test.ts |
| Frontend/config runtime | REPLACE | src/components/views/ExperienceAnalytics.tsx |
| Frontend/config runtime | REPLACE | src/components/views/HomeView.tsx |
| Frontend/config runtime | REPLACE | src/components/views/SocialHubView.tsx |
| Frontend/config runtime | REPLACE | src/components/views/SubtitlesPanel.tsx |
| Frontend/config runtime | REPLACE | src/components/views/admin-cms.css |
| Frontend/config runtime | REPLACE | src/data/translations.ts |
| Frontend/config runtime | REPLACE | src/experience/CaptionOverlay.tsx |
| Frontend/config runtime | REPLACE | src/experience/Tutorial.tsx |
| Frontend/config runtime | REPLACE | src/experience/analytics.ts |
| Frontend/config runtime | CREATE | src/experience/analyticsReport.ts |
| Frontend/config runtime | REPLACE | src/experience/experience.css |
| Frontend/config runtime | REPLACE | src/multiplayer/AvatarCustomizer.tsx |
| Frontend/config runtime | REPLACE | src/multiplayer/AvatarPreview.tsx |
| Frontend/config runtime | REPLACE | src/multiplayer/ExperienceGateway.tsx |
| Frontend/config runtime | REPLACE | src/multiplayer/multiplayer.css |
| Tests | CREATE | src/utils/adminSession.test.ts |
| Tests | CREATE | src/utils/analyticsReport.test.ts |
| Tests | REPLACE | src/utils/experience.test.ts |
| Tests | CREATE | src/utils/experienceUx.test.ts |
| Tests | CREATE | src/utils/sectionVisibility.test.ts |
| Tests | CREATE | src/utils/startupScreen.test.ts |
| Tests | CREATE | src/utils/subtitleDrafts.test.ts |

## Multiplayer — bằng chứng và giới hạn

Production đã trả body “Phòng online chưa được bật trên máy chủ này.” tại 2026-11-29 23:16:44 Asia/Ho_Chi_Minh, request hkg1::iad1::kr9rf-1795969002361-5a308a87e525. Nhánh !enabled trong installMultiplayer chặn trước handler/storage; cloudApp chỉ bật khi MULTIPLAYER_ENABLED === 'true'. Đây là bằng chứng feature flag tắt ở deployment đã quan sát, không phải kết luận thiếu LiveKit. Không thay env hoặc bỏ feature flag để lách cấu hình.

Code sửa lỗi tạo trùng: guard đồng bộ khi nhấn nút; createRequestId cùng guest session tạo room ID xác định, replay/CAS an toàn. Thiếu cookie phiên ở hai request độc lập không được coi là cùng người; guard phía UI chặn nhấn đồng thời. Lỗi vẫn báo thất bại, không giả room thành công. Thêm code MULTIPLAYER_DISABLED để phân biệt nguyên nhân.

PASS backend local thật dùng kho đĩa tạm và tài nguyên audio local: hai cookie client tạo/join, 2 người + 7 bot, ready/start, 7 lượt hô, phát cờ, bot thắng, reward và đóng phòng. ACK qua HTTP là kiểm thử protocol, không phải kiểm chứng đã nghe audio. PASS CloudStore với hai backend thật qua HTTP PostgREST contract fixture; đây chưa phải Supabase thật. Tests có 1–9 người, 9 người không bot, chặn người thứ 10 và reconnect không trùng.

Browser local: hai IAB tab ở 127.0.0.1/localhost có cookie độc lập đã tạo/join cùng room, cùng 9 slot, 2 người/7 bot, micro tắt, ready/start và cùng trạng thái đang hô. Chưa kiểm chứng toàn vòng đời browser, voice, mất mạng browser, mobile hoặc screenshot scene; không suy rộng thành PASS production.

## Vietsub — dữ liệu đã tạo thật

Đã chạy ASR local đủ 21 audio: 11 Hội An, 10 Bình Định. Ba mô hình Whisper small, large-v3-turbo, PhoWhisper-small; tổng năm lượt nhận dạng, không gửi audio ra STT bên ngoài. Tạo **21 bản nháp có 266 cue** từ word/segment timestamps, không chia đều thời lượng. 6 đoạn nghi vấn bị loại khỏi cue, giữ raw để kiểm chứng. Tất cả 21 bản review/unpublished; **0 bản xác nhận, 0 bản công bố**. Không cam kết chính xác nguyên văn hoặc tự đoán từ theo tên quân.

Đối chiếu đọc public API 20 audio đang công khai: 20/20 khớp SHA-256 và revision nguồn local; một audio review chưa công khai. Bằng chứng trong resources/subtitle-drafts/production-audio-observation.json. Inventory, raw nhiều lượt và danh sách timestamp cần nghe ở resources/subtitle-drafts/asr-drafts.json và docs/CHANT_ASR_REVIEW.md.

CMS có generatedDrafts đúng audio/card/revision, xem bản nháp và nút “Nhập bản nháp từ audio”. Nhập qua API cũ chỉ record chưa có, review/unpublished; giữ bản đã lưu/confirmed/published, CAS bảo vệ conflict. Không tự nhập production. Game vẫn chỉ đọc confirmed + published đúng revision và currentTime. Unit/API tests kiểm tra thời gian/gắn audio/public gating; chưa có bản được chuyên gia duyệt để kiểm chứng trực quan phụ đề đồng bộ trong scene thật. **CHƯA HOÀN THÀNH** duyệt lời/căn thời gian bằng người nghe và kiểm chứng game/production thật.

## Kiểm thử / dependency

Node.js 22: npm run typecheck, npm run build, npm test — PASS 178/178 tests. Native ESM regression tái hiện lỗi JSON thiếu attribute và nạp backend hiện tại; hotfix with { type: 'json' } giữ nguyên, JSON nháp mới cũng có attribute. Tests kiểm tra closure import và chữ hoa/thường Linux.

exceljs@4.4.0 giữ nguyên, package.json và pnpm-lock.yaml đều nằm trong gói vì khác baseline; không thêm dependency npm lần này. Kiểm tra frozen lockfile đã PASS ở lượt chốt trước. ASR chỉ thêm requirements Python local, không cài Python/model trên Vercel. Không upload MP3, model weights, venv, checkpoint, data/, .env, credentials, node_modules hoặc dist. Build còn cảnh báo chunk lớn; ExcelJS lazy chunk riêng. Excel workbook thật ba sheet, CSV và tracking tắt giữ nguyên, tests PASS.

## Thao tác Production do quản trị viên thực hiện

1. Upload toàn bộ danh sách cùng commit theo cấu trúc gói; cài pnpm frozen lockfile, dùng Node.js 22.
2. Tự kiểm tra Vercel Environment đúng Production: MULTIPLAYER_ENABLED=true rồi redeploy. Không dùng VITE_*. Codex chưa làm bước này.
3. Giữ SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY server-only và app_documents/CAS đã cấu hình; bản này không cần SQL/migration mới. Nếu vượt feature flag vẫn lỗi, xem body/Runtime Logs phân biệt tài nguyên published, service role hoặc CAS. LIVEKIT_URL/API_KEY/API_SECRET chỉ phục vụ voice, không chặn create room.
4. Sau deploy, kiểm tra /api/health, /api/site-content, /api/site-operations và tạo/join hai thiết bị, đủ 9 slot, reconnect, lượt hô/cờ/kết quả/voice tùy chọn. **Chưa xác nhận 503 production đã hết.**
5. Admin → Phụ đề: nhập bản nháp từ audio, nghe theo timestamp, sửa và ghi nguồn/người duyệt trước công bố. Không publish hàng loạt ASR chưa nghe. Kiểm tra hai map, bật/tắt/cỡ chữ và chuyển audio thật trong scene sau khi có bản duyệt.

Chi tiết: docs/MULTIPLAYER_503_AND_ASR.md, docs/CHANT_ASR_REVIEW.md. Không bật analytics để thử, không sửa dữ liệu production.

## Khác biệt không upload

| File | Lý do |
| --- | --- |
| README.md | Template local cũ; giữ README GitHub. |
| .dockerignore | Docker cũ, không thuộc Vercel. |
| Dockerfile | Docker cũ, không thuộc Vercel. |
| render.yaml | Phương án Render cũ. |
| docs/ChoiOiDungBai_V3.md | Tài liệu Render cũ. |

Giữ README 2.md remote-only. Không yêu cầu DELETE. Thư mục /Users/doannhutphat/Downloads/GITHUB_UPLOAD_FINAL chứa đúng 104 file trên. SHA-256 từng bản sao và mốc baseline ở /Users/doannhutphat/Downloads/GITHUB_UPLOAD_FINAL_AUDIT.json, không cần upload audit. Không thay đổi GitHub, Supabase, SQL, env hoặc deployment.
