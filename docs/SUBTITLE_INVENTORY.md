# Kiểm kê phụ đề từ dữ liệu local — 29/11/2026

Nguồn: data/game/resources.json của workspace, không phải truy vấn production. Có 118 resource và 21 liên kết câu thai/audio. Published không đồng nghĩa transcript đã đối chiếu nguyên văn.

Không có phụ đề mới được Codex tự xác nhận/công bố. Phải nghe đối chiếu với người có chuyên môn, nhập nguồn, người kiểm chứng và đúng phiên bản audio trong tab Phụ đề câu thai. Không dùng giải thích nghĩa làm lời hô.

| Map | Quân bài | Audio / file gốc | Revision audio | Trạng thái câu thai | Text / nguồn / ghi chú có sẵn | Phụ đề mới |
| --- | --- | --- | --- | --- | --- | --- |
| binh_dinh | Bát Bồng | call-03.mp3 | 4 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| binh_dinh | Bát Bồng | call-06.mp3 | 4 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| binh_dinh | Chín Cu | call-09.mp3 | 4 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| binh_dinh | Chín Cu | call-05.mp3 | 4 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| binh_dinh | Chín Gối | call-08.mp3 | 4 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| binh_dinh | Nhứt Nọc | call-10.mp3 | 4 | review | Có / Có / Có | Chờ đối chiếu chuyên môn |
| binh_dinh | Tam Quăng | call-02.mp3 | 4 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| binh_dinh | Tám Miểng | call-04.mp3 | 4 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| binh_dinh | Tám Miểng | call-07.mp3 | 4 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| binh_dinh | Tứ Cẳng | call-01.mp3 | 4 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| hoi_an | 8 Tiền | call-07.mp3 | 3 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| hoi_an | Ba | call-02.mp3 | 3 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| hoi_an | Dọn | call-06.mp3 | 3 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| hoi_an | Giày | call-10.mp3 | 3 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| hoi_an | Gối | call-04.mp3 | 3 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| hoi_an | Hương | call-01.mp3 | 3 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| hoi_an | Ngũ | call-08.mp3 | 3 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| hoi_an | Trò | call-09.mp3 | 3 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| hoi_an | Xe | call-03.mp3 | 3 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| hoi_an | Đấu | call-05.mp3 | 3 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |
| hoi_an | Ầm | call-11.mp3 | 3 | published | Có / Có / Có | Chờ đối chiếu chuyên môn |

## Thứ tự audio

- Chơi đơn giữ peekNextCard/drawNextCard, variant audio và mở hội hiện hữu.
- Online chọn variant một lần phía server; cả phòng cùng audio URL/timestamp.
- Hương Hội An ưu tiên bản mở hội liên tục hiện có. Không cắt file hoặc đoán cue từ tên quân.
- Overlay bám HTMLAudioElement.currentTime. Chỉ confirmed + published khớp audioRevision và liên kết chant/card published mới được phục vụ.
- Mở hội/trống/môi trường không tự có phụ đề chỉ vì đang phát. Không TTS/ASR rồi đánh dấu đã kiểm chứng.
- Tab Admin là inventory động; dùng trạng thái mới nhất trong CMS nếu dữ liệu đã đổi. Bản Markdown này không chứng nhận tư liệu production.


## Kết quả chốt ASR local

21 audio đã nhận dạng, 21 bản nháp có tổng 266 cue; 6 đoạn nghi vấn bị loại khỏi cue và giữ trong dữ liệu kiểm chứng. 0 bản xác nhận, 0 bản công bố. Chi tiết timestamp: docs/CHANT_ASR_REVIEW.md. Đối chiếu chỉ đọc 20 audio công khai production: 20/20 khớp SHA-256 và revision với nguồn local; một audio review không thuộc danh mục công khai. Bằng chứng: resources/subtitle-drafts/production-audio-observation.json. Không ghi production.
