# Đối chiếu tài nguyên văn hóa Bài Chòi — 30/11/2026

Đây là kiểm kê source và đối chiếu tư liệu cho trải nghiệm 3D, không phải biên bản thẩm định của nghệ nhân. Phân biệt hình thái nhạc cụ với biên chế một dàn nhạc cụ thể; việc một nhạc cụ có trong Bài Chòi không chứng minh nó có ở mọi hội chơi, chiếu hoặc sân khấu.

## Nguồn đã đối chiếu

1. [Viện Âm nhạc Việt Nam — Bài chòi Trung Bộ từ góc nhìn người nghiên cứu điền dã](https://vienamnhac.vn/bai-viet/nhac-co/bai-choi-trung-bo-viet-nam-tu-goc-nhin-cua-nguoi-nghien-cuu-%C4%91ien-da): ghi nhận dàn nhạc khác nhau theo vùng, nhị/bầu/kèn bóp/trống chiến ở một số tỉnh Nam Trung Bộ và cách kèn tạm ngưng trong câu Hô Thai. Nội dung tìm kiếm đọc được; trang chi tiết trả lỗi 502 trong đợt tra cứu. Không coi đây là bằng chứng riêng cho mọi điểm khảo sát Hội An/Bình Định.
2. [Hội An — Rủ nhau chơi hội Bài Chòi](https://hoianheritage.net/vi/trao-doi-chuyen-nganh/chuyen-de-nghien-cuu-trao-doi/ru-nhau-choi-hoi-bai-choi-607.html): nhị và nhạc cụ gõ trong bối cảnh câu lạc bộ xứ Quảng; không suy rộng thành dàn nhạc sân khấu bắt buộc.
3. [Di sản thế giới Hội An — Những người giữ hồn cho chòi cổ Hội An](https://www.hoianworldheritage.org.vn/vi/news/Van-hoa-nghe-thuat/Nhung-nguoi-giu-hon-cho-choi-co-Hoi-An-1001.hwh): mô tả chòi cổ hằng đêm với trống/nhị. Tên gọi trong bài không được tự đồng nhất mọi loại trống.
4. [Nhà hát Nghệ thuật truyền thống Bình Định — Đôi nét về nhị Tuồng](https://nhahatntttbinhdinh.com.vn/vi/news/nghien-cuu-va-phe-binh/doi-net-ve-nhi-tuong-350.html): dùng để nhận diện cấu tạo nhị gồm ống, cần, dây và vĩ; đây là ngữ cảnh **Tuồng**, không dùng nó làm bằng chứng cho biên chế hội chơi Bài Chòi.
5. [Cơ sở dữ liệu nghệ thuật Bài chòi Khánh Hòa — Trống Cán và đàn Nhị](https://baichoikhanhhoa.org.vn/hien-vat/trong-can-va-dan-nhi), [ảnh hiện vật](https://baichoikhanhhoa.org.vn/storage/uploads/artifacts/1694359044.jpg): đã xem ảnh trực tiếp, đối chiếu cần dài, hai trục, dây, vĩ, bầu da. Chỉ đối chiếu hình thái; trống cán trong ảnh **không bị đổi tên thành trống chiến** và không chép thành dàn nhạc hai map.
6. [UNESCO — The art of Bài Chòi in Central Viet Nam](https://ich.unesco.org/en/RL/art-of-bai-choi-in-central-viet-nam-01222): phân biệt hội chơi và hình thức trình diễn trên chiếu; trang chi tiết có kiểm tra truy cập nên chưa đọc trọn hồ sơ trong lượt này. Không tự giải CAPTCHA hoặc nhận là đã xem toàn bộ tư liệu UNESCO.
7. [UBND Bình Định — tài liệu trên cổng tỉnh](https://binhdinh.gov.vn/upload/2005340/20221002/66E71184203A1EF060ED33E5DC7B7A59_5286c.pdf): trích đoạn tìm kiếm nêu nhị, trống chiến, song loan và dàn nhạc sân khấu mở rộng. PDF tải timeout, chỉ dùng làm chỉ dẫn cần đối chiếu tiếp, không khẳng định đã kiểm đọc toàn bộ.

## Kiểm kê và sửa model thực tế

| Object trước / sau | Vị trí thế giới (cả hai scene hiện tại) | Kiểm tra / thay đổi |
| --- | --- | --- |
| festival-drum / barrel-shell, drum-skin, drum-rim | tâm thân (-2.5,1.28,-4.8); chân giá tại y=.6 | Trước: hai cylinder chồng nhau, vật liệu da phủ thân và giá hộp lớn. Sau: thân phình Lathe, hai mặt da phẳng, vành riêng, giá kê có chân/chốt và dùi nghỉ. Gọi trung tính “trống” trong model; chưa đủ chứng cứ để gắn nhãn trống chiến/chầu đúng một địa phương. |
| festival-gong cũ | (2.5,1.35,-4.74), khung treo bên phải sân khấu | Chiêng có núm/giá cũ không có nguồn đã đọc xác nhận trong bố trí cụ thể của hai map. Bỏ khỏi dàn mặc định trong scene; không kết luận chiêng không bao giờ xuất hiện trong Bài Chòi. Không xóa audio gốc. |
| festival-dan-nhi mới | chân giá (2.5,.6,-4.8), cao khoảng1.1m trên sân khấu | Cần dài, bầu cộng hưởng dạng ống/loe, mặt da, hai trục và hai dây, ngựa, vĩ cong và dây vĩ luồn giữa hai dây. Đặt trên giá nghỉ có điểm đỡ bầu/cần; không dùng hình guitar/nguyệt. Hình học tối giản, cần nghệ nhân duyệt tỷ lệ/chế tác. |
| Nhạc công hai bên | (±2.5,.6,-5.4) | Ở trạng thái nghỉ sau nhạc cụ. Bỏ vung dùi giả không khớp mặt trống và gõ chiêng mặc định; không thêm animation kéo đàn chưa căn tay/vĩ. Không thay hoặc tạo bản thu mới. |

Các vật hình ống tre trước người Hiệu là đạo cụ ống thẻ, không tự đổi tên thành nhạc cụ hơi. Các dấu cờ thưởng/đạo cụ thẻ/biển sân khấu giữ chức năng cũ.

## Những nhạc cụ đã xem xét nhưng chưa bổ sung

| Nhạc cụ | Kết luận có giới hạn |
| --- | --- |
| Trống chiến / trống chầu | Có cơ sở tư liệu Bài Chòi, nhưng tên gọi và vai trò tùy ngữ cảnh; không dựng hai chiếc chỉ vì có hai tên. Model hiện dùng tên trung tính, cần xác nhận mẫu điểm khảo sát. |
| Đàn nhị / đàn cò | Có cơ sở ở Hội An và vùng Bình Định/Nam Trung Bộ; đã bổ sung hình thái dây kéo trên giá nghỉ. Không khẳng định sao chép một hiện vật Hội An/Bình Định cụ thể. |
| Song loan / song lang | Có cơ sở giữ nhịp; chưa có ảnh hiện vật tại điểm khảo sát đủ để chốt model. Không dựng thành chũm chọe hoặc hai khối gỗ tùy tiện. |
| Kèn bóp | Nguồn điền dã có ghi nhận trong một số biên chế; chưa chốt mẫu địa phương và tư thế nên chưa thêm model/âm thanh. Không thay bằng trumpet/sáo. |
| Phách / sanh tre / sanh tiền | Không gộp ba tên thành một hiện vật. Chờ mẫu ảnh/thao tác nghệ nhân của đúng bối cảnh trước khi dựng. |
| Đàn bầu / đàn nguyệt | Có ghi nhận ở một số ngữ cảnh mở rộng/vùng; không đặt thêm để lấp sân khấu hoặc coi là bắt buộc cả hai map. |

Hai scene hiện dùng bộ tối thiểu trống + nhị theo các điểm chung có nguồn; bố cục cụ thể là thiết kế trải nghiệm. Khác biệt xác minh được của scene: Hội An có cụm chiếu khán giả, Bình Định không có. Không lấy chiếu khán giả này làm tuyên bố về mọi hình thức Bài Chòi chiếu. Chưa có bằng chứng đủ để áp đặt hai biên chế lịch sử riêng; cần nhóm/nghệ nhân cung cấp điểm, ngày, ảnh dàn nhạc và danh xưng tại chỗ.

## Cờ ngũ sắc / cờ hội

Mẫu hình thái: cờ vuông phân lớp trong [ảnh lễ rước Đền Hùng, Báo Quân đội nhân dân, 17/4/2024](https://www.qdnd.vn/van-hoa/doi-song/gio-to-hung-vuong-le-hoi-den-hung-la-ket-tinh-nhung-gia-tri-quan-trong-cua-dan-toc-773220), [ảnh gốc đã quan sát](https://file3.qdnd.vn/data/images/0/2024/04/17/upload_2049/gio%20to.jpg). Đã đối chiếu trực tiếp hình ảnh: vùng đỏ giữa, các lớp xanh lá/vàng/xanh lam và đường trắng, diềm đỏ. Thứ tự/lặp màu trong model là theo mẫu ảnh đã chọn, không phải quy tắc duy nhất cho mọi cờ ngũ sắc. Không dùng năm sọc ngang, không logo/chữ, không cờ Phật giáo/quốc gia/cầu vồng. Không dùng giải thích “khí thiêng” trên website cá nhân làm chứng cứ văn hóa.

`FestivalFlag.ts`: texture procedural 128² có năm màu phân biệt, các viền đồng tâm, vải Plane chia12×12 có độ cong nhẹ và mép răng cưa; material hai mặt. Hình học cực mỏng là quy ước mô phỏng vải, không phải tấm hộp đỏ dày. Gộp trụ/tie thành geometry dùng chung, dùng chung cloth/material/texture cho 9 chòi trong mỗi scene; không mô phỏng vật lý gió nặng.

**Số lượng:** Hội An 9/9; Bình Định 9/9, tổng18 instance. Cờ gắn vào cột sau phải của từng hut-local transform: trụ x1.1/z−1.1, vải tâm(1.42,2.19,−1.1), mép trên dưới mái. Tọa độ thế giới khác nhau theo vị trí/hướng mỗi chòi; tránh thang +Z và ghế tâm. Tấm đỏ cũ là Box(.42,.52,.04) tại(.85,2.45,1.25), trang trí không chức năng; đã bỏ cả mesh/material tạo mới, không có collider riêng để sót lại. Biển đỏ sân khấu và quân bài không bị xóa.

**Giới hạn:** ảnh tham chiếu là lễ rước Đền Hùng, không chứng minh Hội An/Bình Định cùng một biến thể, cũng không chứng minh từng chòi lịch sử đều treo cờ này. Treo một lá/chòi ở hai map là yêu cầu thiết kế. Cần nghệ nhân/nhóm duyệt mẫu địa phương trước khi gọi là phục dựng nguyên trạng.

## Tiếp xúc nhân vật và sàn

Sàn chòi tâm y1.38/dày.14 → mặt y1.45, anchor hiện cóy1.46; chiếu mặt y.04. Không nâng/hạ từng NPC. Lỗi pose cũ: đế giày cao khoảng.04m trên anchor, đầu gối và thân ống quần không kín khi gập.

`floorSeating.ts` giải hai đoạn chân theo chiều dài khớp, ankle height phù hợp bề dày giày/ống quần, đế quay song song mặt tựa. Khớp gối kín, vỏ hông tựa sàn và phục hồi shoe transform khi đứng. Kết quả khớp được cache theo rig, không giải IK/cấp phát mỗi frame. Áp dụng chung ConceptPlayerRig/ConceptNpcRig cho người thật, bot và NPC, vẫn giữ anchor cao của chòi và anchor thấp của chiếu. Không đổi slot hoặc collider. Regression đo đế chạm anchor (sai số<1mm), hình chân không dưới anchor ở hai giới và các scale.

## Cần xác nhận chuyên môn tiếp

- Biến thể cờ tại đúng điểm khảo sát Hội An/Bình Định; màu/diềm/thứ tự cụ thể.
- Danh xưng, kích thước và cách kê/đánh chiếc trống ở từng điểm.
- Mẫu song loan, kèn, phách/sanh và vai trò nhạc công, trước khi thêm model hoặc animation.
- Tỷ lệ chế tác model nhị; vị trí tay/vĩ nếu sau này triển khai biểu diễn.
- Không tuyên bố “chính xác100%”. Các ảnh WebGL là bằng chứng render/tiếp xúc, không thay xác nhận của cộng đồng thực hành.
