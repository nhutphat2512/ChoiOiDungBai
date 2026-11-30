# UPLOAD GITHUB — HOTFIX GAMEPLAY / FULLSCREEN / AUDIO

Source duy nhất: `/Users/doannhutphat/Downloads/ChoiOiDungBai_V2`. Chốt 2026-11-30T13:53:24+07:00.

Đối chiếu main thực tế **92e80573a4b1036d51cdf5a5b90692be3c54d22c**, quan sát trong Chrome đã đăng nhập và tải Download ZIP ngày 30/11/2026; comment ZIP khớp commit. So sánh byte/SHA-256 toàn bộ source an toàn, không cộng danh sách đợt cũ. GitHub connector 404 không được dùng để kết luận repo trống. Nếu main có commit mới sau mốc này, phải đối chiếu lại trước upload.

**29 file cần upload: 10 CREATE / 19 REPLACE / 0 DELETE.** Mỗi đường dẫn một bản mới nhất, loại file đã khớp main. Không upload lại package/lockfile hoặc file cũ không đổi.

## Danh sách duy nhất từ gốc repository

| Nhóm | Thao tác | Đường dẫn chính xác |
| --- | --- | --- |
| Manifest backend runtime | REPLACE | CLOUD_UPLOAD_MANIFEST.json |
| Tài liệu | REPLACE | UPLOAD_TO_GITHUB.md |
| Tài liệu | CREATE | docs/GAMEPLAY_HOTFIX_2026-11-30.md |
| Tài liệu | REPLACE | docs/MULTIPLAYER.md |
| QA local (không chạy production) | REPLACE | scripts/check-multiplayer-local.ts |
| QA local (không chạy production) | CREATE | scripts/inspect-chant-timing.py |
| QA local (không chạy production) | REPLACE | scripts/preview-multiplayer-local.ts |
| QA local (không chạy production) | CREATE | scripts/qa-audio-monitor.ts |
| Tests | REPLACE | server/multiplayer.test.ts |
| Backend runtime | REPLACE | server/multiplayer.ts |
| Tests | REPLACE | src/components/simulator/AudioManager.test.ts |
| Frontend runtime | REPLACE | src/components/simulator/AudioManager.ts |
| Frontend runtime | REPLACE | src/components/simulator/BaiChoiGameEngine.ts |
| Frontend runtime | REPLACE | src/components/simulator/BaiChoiSimulator.tsx |
| Tests | REPLACE | src/components/simulator/Collision.test.ts |
| Frontend runtime | REPLACE | src/components/simulator/HoiAnWorld.ts |
| Frontend runtime | CREATE | src/components/simulator/fullscreenRoot.ts |
| Frontend runtime | CREATE | src/components/simulator/seatExit.ts |
| Dữ liệu timing runtime | CREATE | src/data/chantAudioTiming.json |
| Frontend runtime | REPLACE | src/experience/CaptionOverlay.tsx |
| Frontend runtime | CREATE | src/multiplayer/ChantSynchronizer.ts |
| Frontend runtime | REPLACE | src/multiplayer/ExperienceGateway.tsx |
| Frontend runtime | CREATE | src/multiplayer/OnlineGameHud.tsx |
| Frontend runtime | REPLACE | src/multiplayer/OnlineWorld.ts |
| Frontend runtime | REPLACE | src/multiplayer/client.ts |
| Frontend runtime | REPLACE | src/multiplayer/multiplayer.css |
| Frontend runtime | REPLACE | src/multiplayer/protocol.ts |
| Tests | CREATE | src/utils/chantSynchronization.test.ts |
| Tests | CREATE | src/utils/onlineGameplayHotfix.test.ts |

## Kết quả và phạm vi

- Khôi phục HUD ba quân/tên/cờ/Báo trúng/Hô Tới; backend tiếp tục xác nhận. Fullscreen root chứa cả canvas và sibling HUD, Escape không reset ván.
- Audio có UUID/audio ID/revision/duration, preload + kiểm tra autoplay, đủ người sẵn sàng mới hẹn phát sau 4 giây. Server clock ước lượng RTT và performance.now; offset/drift, buffer/late/reconnect replay cả lượt. ACK thực tế sau ended và đủ duration, đủ người mới mở claim chung 5 giây. Không tự ép mở khi người khác còn chưa sẵn sàng.
- Timing 21 MP3 gốc được decode/đo, không đổi audio/ảnh/quân; revision mới thiếu timing bị chặn thay vì đoán. Phòng cũ cần tạo lại để nạp metadata mới.
- Rời phòng/rời trải nghiệm trong menu; cleanup audio/motion/voice. Ngồi local/remote dùng cùng pose, điểm đứng an toàn và dời NPC nền khỏi dưới seat; giữ collider và hình học chòi.
- Phụ đề chưa công bố: disabled/unchecked “Phụ đề — Đang triển khai”. Giữ nguyên ASR nháp và CMS duyệt, không tự publish.

Báo cáo đủ 10 mục, nguyên nhân, kiến trúc, bằng chứng và giới hạn: `docs/GAMEPLAY_HOTFIX_2026-11-30.md`.

## Kiểm thử

Node.js 22: **npm run typecheck PASS; npm run build PASS; npm test PASS — 194/194**. Có native Node ESM sau emit (không tsx), JSON/import closure; gameplay/claim/deadline/reconnect; slow/autoplay/buffer/clock; HUD/fullscreen root; caption; collision hai world; các regression Excel/CSV/tracking/quyền/voice cũ. Build còn warning chunk lớn.

Browser local: hai cookie origin độc lập, 2 người + 1 bot, bắt đầu 3/9; đủ ba quân, cùng audio Hương 48 giây rồi Đấu 22.4 giây, cùng phase claim. Hương timeline-zero lệch 0.447 ms; Đấu 19.171 ms, đo actual media currentTime/playing trên cùng máy. Khách có Đấu thấy Báo trúng mở, host không có quân vẫn disabled. Click QA bị quá cửa sổ nên **chưa ghi nhận claim thành công bằng browser**; HTTP regression xác minh claim/cờ hợp lệ.

Đã quan sát expanded có đủ HUD, Escape giữ bài, rời/vào lại giữ hand; Bình Định tạo 1 người + 1 bot/start2/9 và phát audio gốc. HUD viewport390×844 và expanded844×390 nằm trong khung. Không coi đây là kiểm tra toàn bộ chòi/transform/đứng sau thắng hoặc cảm ứng.

**Chưa kiểm chứng:** native Fullscreen API trên Chrome/Safari (IAB dùng CSS fallback), hai thiết bị Internet/acoustic output và mục tiêu150–250ms, mic/loa LiveKit Cloud, toàn bộ tổ hợp hai map/thiết bị, production sau upload. SFU local không cấu hình trong lần browser audio này; số đo LiveKit lịch sử không thay bằng chứng production.

## Dependency / file cần đồng bộ

Không thêm dependency ứng dụng. `package.json` và `pnpm-lock.yaml` khớp main nên không upload lại; exceljs@4.4.0/LiveKit SDK vẫn có. JSON ESM dùng `with { type: 'json' }`, regression Node22 PASS. `CLOUD_UPLOAD_MANIFEST.json` thêm timing JSON bắt buộc cho backend import chain, phải upload cùng source.

`scripts/inspect-chant-timing.py` cần Python/PyAV chỉ để đo lại audio local khi đổi bản thu; không chạy ở startup/Vercel, không là npm dependency. QA monitor/API chỉ trong preview script localhost, bounded RAM, không tracking production; không upload log/model/venv.

## Sau upload — quản trị viên tự thực hiện

1. Upload đúng bảng theo cấu trúc gốc trong cùng một commit. Dùng Node22, pnpm install --frozen-lockfile; kiểm tra build/runtime và /api/health, /api/site-content, /api/site-operations.
2. Giữ cấu hình multiplayer/Supabase/CAS/LiveKit hiện có. Không cần SQL/migration hoặc env mới cho hotfix. Hướng dẫn cấu hình nếu đang thiếu nằm trong docs/MULTIPLAYER.md; không đặt secret VITE_* hoặc source.
3. Tạo **phòng mới**, thử hai thiết bị thật với bản thu gốc, tải chậm/autoplay/reconnect, cả hai claim hợp lệ/cờ/Hô Tới; native fullscreen/Escape/menu/leave và ghế hai map. Đo actual playback dưới mạng ổn định, không dùng số local làm Production PASS.
4. Kiểm tra riêng voice/motion hai chiều, nghe/mic độc lập, ngắt khi leave và không nghe chéo phòng. Không thay hô thai khi tắt voice.

## Khác biệt cũ không thuộc hotfix

| File | Lý do |
| --- | --- |
| README.md | Giữ README trên GitHub, template local cũ không thuộc hotfix. |
| .dockerignore | Docker local cũ không thuộc bản Vercel. |
| Dockerfile | Docker local cũ không thuộc bản Vercel. |
| render.yaml | Cấu hình Render cũ không dùng. |
| docs/ChoiOiDungBai_V3.md | Tài liệu Render cũ không thuộc bản Vercel. |

Không tự xóa file remote-only (kể cả README 2.md). Gói `/Users/doannhutphat/Downloads/GITHUB_UPLOAD_FINAL` chứa đúng 29 file theo bảng; audit `/Users/doannhutphat/Downloads/GITHUB_UPLOAD_FINAL_AUDIT.json` chứa commit, SHA snapshot, SHA từng file và bản sao. Audit không cần upload.

Không có .env/credentials/token, data/, node_modules, dist, log hoặc private key trong gói. Codex không push/deploy/SQL/thay env/ghi Supabase Production.
