# Tài nguyên game và vòng chơi nhập môn — cập nhật 16/11/2026

Đây là bản phát triển tiếp trên ChoiOiDungBai_V2. Các phần nội dung website và thư viện asset cũ được giữ lại. Chưa coi đây là bản game 3D/văn hóa đã nghiệm thu cuối cùng.

## Chạy dự án

- Node.js 22.12+ (đã kiểm thử bằng Node 24.22.1).
- Có npm: `npm install`, `npm run dev`. Có pnpm: `pnpm install`, `pnpm dev` (đã bổ sung pnpm-lock.yaml).
- Trên máy hiện tại, dependencies đã cài. Có thể chạy `./run-local.command`; script dùng Node hiện có hoặc Node đi kèm Codex khi shell chưa có Node/npm.
- Mở `http://localhost:3000`. Backend và Vite chạy cùng origin; `vite preview` một mình không cung cấp API upload/đăng nhập.
- Kiểm tra: `npm run lint`, `npm test`, `npm run build`.
- Production: build rồi `NODE_ENV=production npm start`; dùng HTTPS, đặt `ADMIN_PASSWORD`, gắn ổ đĩa bền vững.
- Gemini không cần cho quản lý tài nguyên hoặc game; chỉ phục vụ nhánh phân tích nội dung mạng xã hội cũ.

## Admin hiện có

Vẫn dùng nút quản trị và màn hình đăng nhập trong AdminView.tsx. Chọn sidebar **Quản lý tài nguyên Game**.

Khi chưa có cấu hình/mật khẩu đã lưu, development dùng tài khoản cũ `admin2512`, mật khẩu `admin2512`; bí danh tài khoản `admin` vẫn được chấp nhận. Production không có mật khẩu mặc định. `ADMIN_PASSWORD` là mật khẩu khởi tạo. Sau khi đổi mật khẩu trong Admin, bản băm trong `data/admin_credentials.json` được ưu tiên.

Phiên được kiểm tra trên backend, cookie HttpOnly/SameSite Strict, hiệu lực 8 giờ, đăng xuất thu hồi phiên. Khởi động lại backend yêu cầu đăng nhập lại nhưng không mất dữ liệu tài nguyên. Không còn đăng nhập offline giả hoặc đặt lại mật khẩu không xác thực. Đổi mật khẩu cần đăng nhập, tối thiểu 8 ký tự, lưu scrypt + salt trên đĩa, thu hồi các phiên cũ. Giao diện chọn thời gian phiên/mã khôi phục cũ chưa nối backend, đã được chú thích rõ; không coi mã mẫu là mã khôi phục thật. Mất mật khẩu cần người vận hành máy chủ khôi phục cấu hình; chưa có quy trình email khôi phục.

Tài khoản Google/Firestore cũ vẫn dùng để đồng bộ nội dung CMS; không thay thế phiên Admin Express để upload tài nguyên game.

## Thao tác tài nguyên

1. Chọn Hội An hoặc Bình Định. Hai thư viện tách biệt.
2. Thêm bản nháp loại Quân bài, Hình ảnh hội chơi, Âm thanh hoặc Câu thai và liên kết. Không có tư liệu chính thức được tạo sẵn.
3. Lưu tên/mô tả trước; upload ảnh PNG/WebP tối đa 8 MiB, âm thanh MP3/WAV tối đa 32 MiB. Có progress, hủy upload, xem ảnh/nghe file và thông báo lỗi. Kiểm tra phần mở rộng và chữ ký file trên server, không chỉ dựa MIME từ trình duyệt.
4. Nhập nguồn tư liệu/mã khảo sát và ghi chú kiểm chứng (người, ngày, căn cứ). Chuyển Chờ kiểm chứng khi cần. Xuất bản tư liệu chính thức yêu cầu hai trường này; đây là xác nhận do Admin chịu trách nhiệm, không phải xác thực văn hóa tự động.
5. Xuất bản quân bài và audio, tạo câu thai với nội dung do Admin cung cấp, chọn quân bài và audio tương ứng rồi xuất bản. Tạo nhiều bản ghi câu thai cùng cardId để hỗ trợ nhiều dị bản đã xác nhận. Không ghép chéo mode hoặc trộn DEMO và chính thức.
6. Thay file đưa tài nguyên và câu thai phụ thuộc về nháp. Sửa metadata cũng đưa các câu thai phụ thuộc về nháp để tránh xuất bản nhầm liên kết cũ.
7. Xóa tài nguyên đang có câu thai tham chiếu sẽ bị chặn. Gỡ liên kết hoặc xóa câu thai trước. Có kiểm tra revision để không ghi đè phiên chỉnh sửa khác.
8. Sau upload/lưu, nút Tải lại gọi backend. Reload trang và mở lại Admin vẫn đọc dữ liệu trên đĩa. Game tải thư viện khi mở/chuyển mode; reload trang để nhận phiên bản vừa xuất bản.

## Lưu trữ và API

- Mặc định metadata: `data/game/resources.json`; file: `data/game/files/<uuid>.<ext>`.
- Có thể đặt GAME_DATA_DIR thành đường dẫn volume bền vững. Không dùng localStorage để lưu tài nguyên.
- Metadata ghi file tạm rồi rename; lỗi lưu trả về lỗi, không báo lưu thành công. Thiết kế dành cho **một process backend**, chưa hỗ trợ nhiều replica cùng ghi.
- Không đặt file game trong public. `/api/game-resources/files/:id` chỉ phục vụ tài nguyên đã xuất bản hoặc phiên Admin; `no-store`, `nosniff`. Vite development chặn truy cập trực tiếp thư mục data/GAME_DATA_DIR.
- `GET /api/game-resources/public/:mode`: chỉ dữ liệu xuất bản.
- `GET /api/game-resources/:mode`: thư viện Admin.
- `POST /api/game-resources`: tạo; `PUT /api/game-resources/:id`: sửa.
- `PUT /api/game-resources/:id/file?name=...&revision=...`: upload nhị phân.
- `DELETE /api/game-resources/:id?revision=...`: xóa record và file.
- Backup cần cả metadata và thư mục files, tốt nhất khi tạm dừng ghi. Nút backup CMS cũ chưa bao gồm kho game. Không deploy chỉ dist nếu cần quản trị tài nguyên.

## Vòng chơi

Giữ hai bản đồ, rig người có khuôn mặt/khớp, camera, chuyển động và các tiện ích cũ. Thêm nhận thẻ → chọn chòi trống/ngồi thật vào vị trí 3D → lượt gọi → chủ động báo hiệu → kiểm tra thẻ → người chơi/NPC kết thúc → xác nhận trao thưởng minh họa. Khi bỏ lỡ mọi quân, ván vẫn kết thúc, không kẹt. NPC có thẻ và điểm dựa trên lịch sử gọi, người Hiệu đổi động tác theo trạng thái, đám đông phản ứng khi có kết quả.

Hội An có lựa chọn ngồi chiếu quan sát; Bình Định dẫn vào các chòi trong sân hội. Đây là khác biệt tương tác thử nghiệm, **không phải tuyên bố luật địa phương đã được kiểm chứng**. Bộ luật nhận 3 thẻ/đủ thẻ trong code là cấu hình nhập môn chung chờ khảo sát. Bảng đối chiếu ghi số mode đã hoàn tất trong phiên và ảnh hội chơi đã xuất bản của mode đang xem.

Nếu một mode có ít nhất 3 quân khác nhau kèm câu thai/audio đã xuất bản, game dùng bộ chính thức; nếu chưa đủ, ưu tiên bộ DEMO đã xuất bản (nếu đủ), sau đó dùng 12 mã DEMO tích hợp. Không trộn bộ chính thức với mã giả. Ảnh bài cũ không còn dùng thay mọi quân. Không tự phát MP3 cũ chưa gắn nguồn/địa phương; không tạo giọng hô giả. Các âm thanh hiệu ứng tổng hợp chỉ là hiệu ứng game. Audio đã xuất bản phát theo liên kết câu thai, qua Web Audio HRTF và suy giảm khoảng cách; lỗi phát cho phép tiếp tục bằng văn bản.

## Kiểm thử thực hiện

- TypeScript: đạt.
- Vite build: đạt; vẫn cảnh báo bundle JavaScript khoảng 1.82 MB (gzip khoảng 508 KB), cần tối ưu tải khi nâng đồ họa.
- 37 kiểm thử: toàn bộ đạt, gồm test cũ về social/rig, auth validation, game và HTTP upload.
- HTTP: chưa đăng nhập bị chặn; file sai bị từ chối; nháp không public; không ghép chéo mode; nhiều câu thai/quân; xuất bản cần nguồn; thay file thu hồi liên kết; stale revision; xóa bị chặn khi còn tham chiếu; đổi mật khẩu lưu băm và thu hồi phiên.
- Khởi tạo một HTTP server mới từ cùng thư mục sau khi đóng server trước: metadata và byte ảnh đã xuất bản vẫn khớp. Đây là kiểm chứng lưu backend sau khởi động lại, không chỉ cache trình duyệt.
- Kiểm thử logic chơi tới kết quả và xác nhận thưởng ở cả hai mode; test hết bộ bài không kẹt.
- **Chưa kiểm thử trực quan bằng trình duyệt:** công cụ không được cấp quyền mở localhost. Chưa xác nhận hình ảnh, FPS, tương tác mobile, cảm nhận chuyển động, nghe âm thanh thực tế hoặc thao tác Admin bằng UI.

## Đánh giá source và lộ trình

| Nhóm | Hiện trạng / vấn đề tìm thấy | Xử lý / bước tiếp |
|---|---|---|
| Trang chủ, di sản, dự án, ấn phẩm, nhân vật, social, header/footer/lightbox | Có nội dung/điều hướng/CMS; social phụ thuộc API bên ngoài | Giữ nguyên source nội dung và asset; chưa nghiệm thu dịch vụ bên ngoài |
| CMS / AppContext | JSON backend + local cache + Firestore; upload ảnh cũ có fallback base64 | Giữ luồng cũ; yêu cầu phiên backend với API ghi; kho game riêng không dùng fallback localStorage |
| Auth | Token cũ không kiểm tra; reset công khai; mật khẩu cứng; đăng nhập offline giả | Thay kiểm tra phiên/mật khẩu backend trên cùng login cũ |
| Hệ thống Admin cũ | Backup nội dung có sẵn; session dropdown/recovery code chỉ là UI | Giữ chức năng, ghi rõ phần chưa triển khai; backup kho game riêng |
| Bản đồ / người | Hai bản đồ geometry, gương mặt texture, khớp vai/khuỷu/gối, nhiều pose | Bảo toàn nền; chưa đủ bằng chứng gọi là chất lượng hình ảnh cuối cùng |
| GameEngine cũ | 12 quân/lời hô/ý nghĩa/mốc âm thanh chưa xác minh; NPC không có tiến trình thực; bỏ lỡ bài có thể kẹt | DEMO có nhãn; catalog xuất bản; NPC thẻ thật theo logic; trạng thái kết thúc; thưởng minh họa |
| Audio cũ | MP3 chung tự phát; chưa gắn địa phương/quân | Dừng tự dùng; phát audio từ catalog; thêm panner 3D |
| Quest / inventory / settings | Quest cũ thiên Hội An; inventory có vật phẩm/số lượng mẫu; một số tùy chọn chỉ là trạng thái UI | Quest tách tiến độ theo mode, lời hướng dẫn DEMO; chưa tuyên bố inventory là kinh tế/vật phẩm hoàn chỉnh |
| Firestore/API social | Rules có danh sách Admin; cần cấu hình/credentials triển khai; webhook/proxy ảnh cần rà soát riêng khi đưa public | Không thay luật Firestore hoặc đồng bộ nội dung hiện có |

Giai đoạn 1 — đã triển khai: kiểm kê source/cấu trúc, sửa lỗi type ở updateWorld, kiểm tra cách chạy, bảo toàn nội dung, hoàn thiện quyền Admin và kho tài nguyên.

Giai đoạn 2 — đã triển khai và kiểm thử logic/API: nối catalog vào game, fallback DEMO, nhận thẻ/ngồi/báo hiệu/kết quả/thưởng, phản ứng NPC, âm thanh theo nguồn và vị trí.

Giai đoạn 3 — tiếp theo, không cần chờ audio chính thức: nghiệm thu UI/WebGL trên desktop/mobile; chỉnh va chạm, camera trên chòi, pose ngồi chiếu, bàn tay/biểu cảm; nâng mesh/textures/hoạt ảnh với art direction được duyệt; tối ưu geometry và lazy-load game (đã thêm giải phóng geometry/material/texture khi đổi mode, cần đo thực tế trên thiết bị). Rig hiện tại là procedural, chưa có model nhân vật cuối được nghiệm thu.

Giai đoạn 4 — khi có khảo sát: nhập tư liệu qua Admin; kiểm chứng luật, vai trò chiếu, cách nhận bài/báo hiệu/trao thưởng từng địa điểm; tách rule profiles được xác nhận; viết đối chiếu văn hóa có dẫn nguồn. Không tự lấp chỗ trống bằng lời hô/luật sáng tác.

Giai đoạn 5 — phát hành: kiểm thử UI đầy đủ, accessibility/mobile/performance, backup/restore toàn bộ kho, volume bền vững, tài khoản production và kiểm tra triển khai Firestore/social/webhook. Chưa triển khai lên hosting trong lần này.
