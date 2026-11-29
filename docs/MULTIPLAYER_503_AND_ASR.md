> Bằng chứng lịch sử 29/11/2026. Quy tắc bot và transport đã được thay ngày 30/11/2026; xem MULTIPLAYER.md. Các số 2 người + 7 bot bên dưới chỉ mô tả lần thử cũ, không phải mặc định hiện tại.

# Multiplayer 503 và bản nháp câu thai — báo cáo thực hiện

## Root cause có bằng chứng production

Đã gửi POST /api/multiplayer/rooms với body {} để kiểm tra nhánh lỗi, không tạo phòng hoặc ghi dữ liệu. Production trả HTTP 503 và JSON:

~~~json
{"message":"Phòng online chưa được bật trên máy chủ này."}
~~~

Response header Date: Sun, 29 Nov 2026 16:16:44 GMT (23:16:44 giờ Việt Nam). Vercel request ID: hkg1::iad1::kr9rf-1795969002361-5a308a87e525. Không có cookie đăng nhập/credential trong bằng chứng này.

Chuỗi api/index.ts → createCloudApp → installMultiplayer bật enabled chỉ khi process.env.MULTIPLAYER_ENABLED === 'true'. Response này xác định đúng middleware !enabled, trước handler tạo phòng; không phải nhánh LiveKit hay thiếu tài nguyên. Không đọc được giá trị env thực và không sửa env. Các nhánh 503 khác đã được tái hiện riêng bằng tests, không gán chúng làm nguyên nhân của response production này.

## Code sửa

- Nhánh disabled có thêm code MULTIPLAYER_DISABLED để chẩn đoán máy đọc được, giữ status 503 và thông điệp cũ; không tự bật feature flag.
- Gateway dùng khóa ref đồng bộ để hai click trong cùng frame không gọi create hai lần. Giữ createRequestId qua retry; chỉ tạo nonce mới khi rời phòng.
- Server hỗ trợ createRequestId dạng UUID, gắn với guest session để derive room ID ổn định. CAS bảo đảm cùng session/cùng yêu cầu tạo chỉ một document phòng, kể cả hai backend xử lý song song. Retry trả snapshot phòng đã tạo, không chia slot mới; đổi payload với nonce đã dùng trả 409. Client cũ chưa gửi nonce vẫn được hỗ trợ.
- Không ghi state phòng vào RAM Function, không thay 9 slot/bot/luật, không đổi audio hoặc yêu cầu LiveKit trước tạo phòng.

Giới hạn: idempotency phía server bắt đầu khi cookie guest được giữ. Hai HTTP request hoàn toàn không có cookie có thể được cấp hai phiên khác nhau; UI ref chặn tình huống click trùng của người dùng lần đầu. Không dùng một mã request công khai để cho phiên khác chiếm phòng.

## Kiểm thử phân tầng

- HTTP integration: disabled flag trả đúng message/code và không đụng storage; thiếu tài nguyên trả nhánh riêng; create retry/concurrent không nhân đôi. Các tests có sẵn kiểm tra 1–9 người, 9 người → 0 bot, người thứ 10 bị chặn, reconnect, host, quân/cờ/winner/isolation.
- CloudStore thật qua HTTP tới PostgREST fixture local: hai Express instance dùng cùng endpoint lưu trữ, tạo/join/ready/start và thẻ đồng nhất. Đây là kiểm tra wire contract, **không phải Supabase thật**.
- Backend thật local: scripts/preview-multiplayer-local.ts dùng jsonDocuments ghi atomic trên thư mục tạm, đọc metadata/audio local. Không dotenv, không CloudStore production, voiceAdmin null. scripts/check-multiplayer-local.ts dùng hai cookie khác nhau và real clock, tạo/join, 2 người+7 bot, bắt đầu, 7 lượt hô, flags/winners đồng nhất, bot-3 thắng, reward và close PASS. ACK là thao tác mô phỏng client giao thức trong kiểm thử HTTP; không chứng minh đã nghe/nghiệm thu bản thu.
- Browser: hai client dùng 127.0.0.1 và localhost để tách cookie, cùng backend 4182. Đã quan sát DOM cùng room BH9XmSW3dIky, tên Bạn Một/Bạn Hai, 2 người + 7 bot, cả hai sẵn sàng, bắt đầu và cùng “Đang nghe hô thai…”. Mã phòng do backend thật cấp. Không báo đã kiểm tra toàn bộ ván bằng browser hoặc voice thật. Công cụ mất quyền giữ tab trước khi hoàn tất ảnh scene/final-round; HTTP lifecycle kiểm tra riêng.
- Production sau sửa/env: **CHƯA HOÀN THÀNH kiểm chứng**. Không deploy, không thay env hoặc Supabase. Không có chứng cứ hiện tại rằng lỗi production đã hết.

## Cấu hình cần quản trị viên tự thực hiện

1. Vercel → Project → Settings → Environment Variables, đúng Environment cần chạy: MULTIPLAYER_ENABLED có giá trị đúng chuỗi true, sau đó redeploy deployment tương ứng. Không đặt dưới VITE_*.
2. Giữ SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY server-only và quyền service_role cho app_documents/CAS như hệ thống cloud đang dùng. Không chạy schema/migration mới cho bản sửa này.
3. Kiểm tra response create đã có room ID rồi mới test link mời, 9 slot, hai thiết bị và reconnect. Nếu vẫn 503, đọc body/Runtime Logs theo request ID; có thể là điều kiện tài nguyên hoặc kho sau khi đã vượt nhánh flag.
4. LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET chỉ cần cho voice. Không bật micro mặc định, không dùng secret frontend. Chưa kết nối voice thật trong đợt này.

## Audio và CMS

Đã đọc đủ 21 file nguồn local (11 Hội An, 10 Bình Định, trong đó một chant Nhứt Nọc đang review). PyAV giải mã về mono 16 kHz để ASR, không ghi đè MP3. SHA-256 gắn từng audio ID/revision. Không gửi audio tới dịch vụ ngoài; chỉ tải model miễn phí để chạy local.

Kết quả cuối và các mốc nghi vấn: docs/CHANT_ASR_REVIEW.md và resources/subtitle-drafts/asr-drafts.json. Không tự sửa từ dựa vào tên quân, không dùng placeholder CMS làm transcript. Phụ đề vẫn là review/unpublished, không tự xác nhận chuyên môn.

CMS GET có generatedDrafts chỉ khi audio/card/chant và revision khớp. Có thể nghe/xem nháp ngay; nút Nhập bản nháp từ audio lưu hàng loạt qua endpoint cũ, chỉ record chưa lưu, revision 0. Bản đã có được bỏ qua; server CAS bảo vệ xung đột. Không tự import production hoặc ghi đè confirmed/published. Runtime tiếp tục chỉ phục vụ bản confirmed/published đúng revision, theo currentTime của audio.

**CHƯA HOÀN THÀNH duyệt nguyên văn/căn thời gian bằng người có chuyên môn.** Nhận dạng tự động không đủ để cam kết lời hô đúng từng từ. Chưa có ASR transcript nào được Codex công bố để hiển thị cho khách.

## Chạy lại local

~~~sh
python3 -m venv /tmp/choioi-asr-env
/tmp/choioi-asr-env/bin/pip install -r scripts/requirements-asr.txt
/tmp/choioi-asr-env/bin/python scripts/transcribe-chant-audio.py --model small
/tmp/choioi-asr-env/bin/python scripts/transcribe-chant-audio.py --model large-v3-turbo
cp resources/subtitle-drafts/asr-drafts.json /tmp/choioi-turbo-final.json
/tmp/choioi-asr-env/bin/python scripts/refine-chant-asr.py
/tmp/choioi-asr-env/bin/python scripts/assemble-chant-drafts.py
node --import tsx scripts/preview-multiplayer-local.ts
# terminal khác, chỉ localhost:
node --import tsx scripts/check-multiplayer-local.ts
~~~

Cần metadata/audio local ở data/game/resources.json và data/game/files; không yêu cầu chép dữ liệu này vào GitHub. Model/checkpoint ở /tmp, không nằm trong gói upload. QA server bind 127.0.0.1, dùng dữ liệu tạm và không mở CMS writes. Không chạy script QA như deployment Vercel.


## Kết quả chốt ASR local

21 audio đã nhận dạng, 21 bản nháp có tổng 266 cue; 6 đoạn nghi vấn bị loại khỏi cue và giữ trong dữ liệu kiểm chứng. 0 bản xác nhận, 0 bản công bố. Chi tiết timestamp: docs/CHANT_ASR_REVIEW.md. Đối chiếu chỉ đọc 20 audio công khai production: 20/20 khớp SHA-256 và revision với nguồn local; một audio review không thuộc danh mục công khai. Bằng chứng: resources/subtitle-drafts/production-audio-observation.json. Không ghi production.
