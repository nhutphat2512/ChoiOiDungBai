# Rà audio hội Bài Chòi — 23/11/2026

## Đã xác minh kỹ thuật

21/21 clip local giải mã được; thời lượng lệch dưới 0,1 giây so với khoảng cắt trong manifest; 21/21 SHA-256 file nguồn khớp manifest. Có 20 clip published, một clip Nhứt Nọc review. Không sửa file gốc, clip, trạng thái xuất bản hoặc Supabase. Đây không phải xác nhận ngữ nghĩa của từng câu hát.

## Lỗi nguồn đã xác nhận

- `public/assets/festival-openings/hoi-an.mp3`: bản dạo cũ 0–15 giây có thể cắt đuôi lời. Luồng Hội An có tư liệu thật nay không dùng clip này: theo xác nhận người dùng ngày 23/11, phát liền dạo + Hương từ file Hương 0–48 giây, sau trống. Không cắt/ghép/reencode file hoặc seek bỏ lời.
- `data/game/files/ff594422-e766-481a-b33c-f3505c5894a1.mp3` (Hương, id `da476261-4430-4f66-8b5d-cc5a4d5a02a0`): chứa 0–48 giây nguồn, gồm mở hội và câu Hương. Nay được đặt là lượt đầu duy nhất ở Hội An, dùng cùng file một lần, công bố Hương sau ended. Các quân còn lại tiếp tục ngẫu nhiên, không đưa Hương trở lại bộ bài. Không phát dạo 15 giây riêng nên không bị lặp phần mở đầu. Nếu thư viện chỉ có DEMO/thiếu Hương, không tự tạo tư liệu thay thế.
- Giữ nguyên phần đuôi clip Hương hiện có: ASR gợi ý khoảng 46 giây đã có lời chuyển lượt “hô tiếp…”, nhưng nhận dạng chưa đáng tin để biên tập. Cần nghe người thật xác nhận nếu muốn bỏ phần chuyển lượt; chưa chứng nhận 48 giây là ranh giới biên tập tối ưu.

## Các đoạn cần đối chiếu nghe thủ công

Bản chép ASR có nhiều câu nhận sai rõ ràng, nên không dùng để sửa nội dung, đổi tên quân hay xác nhận ranh giới. Các mốc dưới là manifest hiện tại. Chưa chứng nhận mỗi clip chỉ chứa đúng một câu thai. Không được hiểu “decode PASS” thành “nội dung PASS”.

| Map | Clip / tiêu đề | File trong V2 | Khoảng nguồn (giây) | Trạng thái |
| --- | --- | --- | --- | --- |
| hoi_an | Câu thai Hội An · Hương | `data/game/files/ff594422-e766-481a-b33c-f3505c5894a1.mp3` | 0–48 | published |
| hoi_an | Câu thai Hội An · Ba | `data/game/files/694ac710-bbf3-4f95-ad97-31948720778e.mp3` | 52–82 | published |
| hoi_an | Câu thai Hội An · Xe | `data/game/files/372aa1e4-d503-4585-b455-15e9be87f1aa.mp3` | 86–113 | published |
| hoi_an | Câu thai Hội An · Gối | `data/game/files/4e1ead2b-a9c7-4fca-a63a-e720203ff92b.mp3` | 117.8–150.6 | published |
| hoi_an | Câu thai Hội An · Đấu | `data/game/files/e5080ecc-28a9-4f89-905d-16c2bf371bd0.mp3` | 154.6–177 | published |
| hoi_an | Câu thai Hội An · Dọn | `data/game/files/df21320b-285b-44fa-8e59-a7b5c510e81e.mp3` | 184.2–208.2 | published |
| hoi_an | Câu thai Hội An · 8 Tiền | `data/game/files/97235120-b865-41a0-9063-423014baeb90.mp3` | 211–262 | published |
| hoi_an | Câu thai Hội An · Ngũ | `data/game/files/97fdc21c-c86f-4125-8f8e-372c114bf059.mp3` | 266.3–310.6 | published |
| hoi_an | Câu thai Hội An · Trò | `data/game/files/6e3502ba-5f30-4bcc-819b-facfdd61df27.mp3` | 319.2–355.5 | published |
| hoi_an | Câu thai Hội An · Giày | `data/game/files/2bd47fb3-9e67-46e1-afc4-9a10421614ba.mp3` | 360.1–403 | published |
| hoi_an | Câu thai Hội An · Ầm | `data/game/files/6a77a7fb-1a8e-40c1-9eb0-696d7b865155.mp3` | 408.3–437 | published |
| binh_dinh | Tứ Cẳng · bản 1 | `data/game/files/910b0257-8b71-40af-8bc3-6380925207c4.mp3` | 132–192.6 | published |
| binh_dinh | Tam Quăng · bản 1 | `data/game/files/42616958-e76d-4ac2-b0a4-9a55e2f133a8.mp3` | 223.8–254.4 | published |
| binh_dinh | Bát Bồng · bản 1 | `data/game/files/9b8cd4b2-da3d-4dbb-9c64-1c6dbea74392.mp3` | 386.0–430.1 | published |
| binh_dinh | Tám Miểng · bản 1 | `data/game/files/09ddd1c8-f1cd-4487-add4-e2c061c71d9d.mp3` | 489.0–530.5 | published |
| binh_dinh | Chín Cu · bản 1 | `data/game/files/9a7d59bc-93ce-45df-a614-76671b0648c2.mp3` | 541.5–611.422 | published |
| binh_dinh | Bát Bồng · bản 2 | `data/game/files/2a8ed07a-7d07-4fd5-8bac-976b91004ab9.mp3` | 383.6–428.0 | published |
| binh_dinh | Tám Miểng · bản 2 | `data/game/files/6fb502ad-3ece-40ba-8a4a-8931d221a13d.mp3` | 484.5–521.0 | published |
| binh_dinh | Chín Gối · bản 2 | `data/game/files/c8739fcb-d55d-4fe5-8289-774cec2660c3.mp3` | 542.0–639.0 | published |
| binh_dinh | Chín Cu · bản 2 | `data/game/files/3687a45c-6eb9-4a32-9d82-0d4bb1522844.mp3` | 716.5–784.0 | published |
| binh_dinh | Nhứt Nọc · bản 2 | `data/game/files/9ccf07e5-2b0c-4a88-be26-22efa9d0034a.mp3` | 657.0–715.5 | review |

Tất cả clip còn lại cần người nghe kiểm tra phần đầu/kết so với bản thu gốc; không thấy khoảng cắt manifest chồng nhau giữa các lượt cùng nguồn, nhưng điều đó không đủ chứng minh không lẫn lời chuyển lượt hoặc cắt đuôi. ASR gợi ý một số đuôi nằm sát lời chuyển lượt (Gối, Đấu, Trò, Giày, Ầm Hội An; Bát Bồng bản 1, Tám Miểng bản 1, Chín Gối/Chín Cu bản 2 Bình Định), chỉ đánh dấu cần nghe lại, chưa tự cắt.

File Nhứt Nọc vẫn giữ review, không tự xuất bản. Không bổ sung audio giả.
