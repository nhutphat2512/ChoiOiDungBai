# Audio/UI hand-preserving patch — 22/11/2026

Nguyên nhân source: handleDrawCard luôn chờ CARD_DRAW_SECONDS (1,2s) sau intro và chỉ lúc đó mới gán src/tải audio qua redirect Supabase. Không phát hiện đuôi silence >=0,15s ở -35dB của hai intro; đây là phép đo mức âm, không phải nhận diện lời nói. Không chỉnh file âm thanh.

PublishedAudioCache giữ tối đa 3 Blob, timeout preload 15s, fetch lỗi có thể thử lại, cleanup abort/revoke object URL. Peek engine cố định đúng biến thể audio cho lần draw tiếp theo nhưng không thay state/history/hand. Intro timeupdate chuẩn bị động tác rút thẻ trong 1,2s cuối; ended mới gọi draw/play. Câu tiếp được preload khi câu hiện tại bắt đầu. Không crossfade, tăng tốc, tự bỏ câu lỗi hoặc thay dữ liệu.

CalledCardReveal chỉ nhận quân khi state round_drawn + pendingClaim (finishChant thành công). Overlay giữ snapshot 2,6s, fade/scale; ẩn ngay khi câu mới bắt đầu, không nhận pointer events. Không di chuyển focus. Rời chỗ tách thành nút. JSX hand đã được đối chiếu hash trước/sau và giữ nguyên. Không đổi rule festival-hand/festival-cards/festival-actions.

Tests: typecheck/build/80 automated tests PASS. Cache dedup/bounded/dispose/error, intro→cached-call chaining, retry sau lỗi, preparation không consume/reveal, cả hai mode chỉ reveal sau ended được kiểm tra. Phân biệt: test event/engine và HTTP media không chứng minh đã nghe trên thiết bị thật. Chưa đo khoảng nghỉ <0,5s thực tế hoặc visual trên 375/390/430/ngang do browser localhost bị quyền lưu chặn. Không tự deploy; xem UPLOAD_TO_GITHUB.md.

Live read-only verification sau thay đổi: Hội An 11 quân/11 audio links, tối đa 11 lượt; Bình Định 6 quân/9 audio links, tối đa 6 quân khác nhau hợp lệ. Đã kiểm tra HTTP audio/CORS cho toàn bộ 20 liên kết và giữ nguyên metadata. Không đo/chứng nhận khoảng nghỉ <0,5s trên phần cứng thật.
