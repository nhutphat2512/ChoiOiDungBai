# Báo cáo nhận dạng audio câu thai

Đã xử lý audio local bằng faster-whisper 1.2.1/PyAV, không gửi audio tới dịch vụ STT. Mô hình tải về máy. Whisper small: 2 lượt; large-v3-turbo: 2 lượt; PhoWhisper-small (snapshot cố định): một lượt beam 3 trên các cửa sổ 16 giây. Đây là ba mô hình/năm lượt nhận dạng, không phải năm lượt người nghe kiểm chứng.

Tất cả cue có timestamp từ recognizer/word alignment; không chia đều thời lượng và không dùng tên quân hay giải thích CMS để tạo lời. Đoạn nghi quảng bá/lặp/độ tin cậy thấp bị loại khỏi cue nhưng giữ nguyên trong excludedSegments. Khoảng thiếu giữ trống, không đoán chữ. Mọi cue còn lại cũng chỉ là ứng viên ASR, có thể sai từ/dấu/giọng địa phương; **0 bản được xác nhận chuyên môn, 0 bản công bố**.

Nguồn kỹ thuật: [faster-whisper](https://github.com/SYSTRAN/faster-whisper), [PhoWhisper của VinAI](https://github.com/VinAIResearch/PhoWhisper), [bản chuyển CTranslate2](https://huggingface.co/qbsmlabs/PhoWhisper-small/tree/ca0f393264c86a98ae2b9d39d58db1533474bcc3). Không suy diễn WER trên câu thai từ benchmark đọc lời thông thường.

| Map | Audio | Audio ID | Giây | Cue nháp | Mục cần nghe | Đoạn loại khỏi cue | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| binh_dinh | Tứ Cẳng · bản 1 | 8056777d-a00c-4bc9-a22b-45a385471be8 | 60.6 | 16 | 25 | 0 | Chờ nghe duyệt |
| binh_dinh | Tam Quăng · bản 1 | 14fb7fee-38e5-4098-a51c-a4445828e9d9 | 30.6 | 7 | 10 | 0 | Chờ nghe duyệt |
| binh_dinh | Bát Bồng · bản 1 | 695c66ce-98c8-443e-bae4-c6066022f501 | 44.1 | 9 | 14 | 0 | Chờ nghe duyệt |
| binh_dinh | Tám Miểng · bản 1 | c610817b-d722-4338-89e6-6a7706ca42e8 | 41.5 | 8 | 12 | 0 | Chờ nghe duyệt |
| binh_dinh | Chín Cu · bản 1 | 8a2aa41c-fc6d-49b7-ab7f-3173c2500ccf | 69.922 | 26 | 42 | 0 | Chờ nghe duyệt |
| binh_dinh | Bát Bồng · bản 2 | 8b913e4a-6ba9-4282-876a-eb5c338eedb0 | 44.4 | 7 | 10 | 0 | Chờ nghe duyệt |
| binh_dinh | Tám Miểng · bản 2 | 33294a93-74e2-4072-a9ec-fbc90ceaeabb | 36.5 | 14 | 26 | 0 | Chờ nghe duyệt |
| binh_dinh | Chín Gối · bản 2 | 053fc922-8a10-434d-906b-d9eb2ac03f2d | 97.0 | 22 | 39 | 2 | Chờ nghe duyệt |
| binh_dinh | Chín Cu · bản 2 | 5629bb5c-f2c8-40f0-89ef-f037f569200d | 67.5 | 20 | 32 | 0 | Chờ nghe duyệt |
| binh_dinh | Nhứt Nọc · bản 2 | fcf2a9d2-ab25-4a82-929c-f23a05680375 | 58.5 | 14 | 24 | 0 | Chờ nghe duyệt |
| hoi_an | Câu thai Hội An · Hương | da476261-4430-4f66-8b5d-cc5a4d5a02a0 | 48.0 | 15 | 25 | 0 | Chờ nghe duyệt |
| hoi_an | Câu thai Hội An · Ba | edbfc71f-9f61-4aba-985c-ff8ae528f105 | 30.0 | 5 | 8 | 0 | Chờ nghe duyệt |
| hoi_an | Câu thai Hội An · Xe | 6785a949-79d4-4109-a74b-0e569b343fdb | 27.0 | 7 | 12 | 0 | Chờ nghe duyệt |
| hoi_an | Câu thai Hội An · Gối | 39766fd2-0ef0-49d0-b736-e9dc67f8063a | 32.8 | 8 | 12 | 0 | Chờ nghe duyệt |
| hoi_an | Câu thai Hội An · Đấu | be903a8a-97d7-44af-a117-68759c870e11 | 22.4 | 9 | 16 | 0 | Chờ nghe duyệt |
| hoi_an | Câu thai Hội An · Dọn | 4b1c9487-e934-4f92-bdf4-377ea57c1e0e | 24.0 | 10 | 18 | 1 | Chờ nghe duyệt |
| hoi_an | Câu thai Hội An · 8 Tiền | 12562d79-83f8-4e68-a3da-fd2000835818 | 51.0 | 26 | 46 | 1 | Chờ nghe duyệt |
| hoi_an | Câu thai Hội An · Ngũ | 6ec1f7c6-6696-4379-ada1-c27f841f9d5c | 44.3 | 10 | 16 | 1 | Chờ nghe duyệt |
| hoi_an | Câu thai Hội An · Trò | 561e24ca-f3d9-401c-be20-6a26d10bc485 | 36.3 | 11 | 18 | 0 | Chờ nghe duyệt |
| hoi_an | Câu thai Hội An · Giày | 55b92efb-7c55-419b-9ad1-8ec90be6aefc | 42.9 | 13 | 21 | 0 | Chờ nghe duyệt |
| hoi_an | Câu thai Hội An · Ầm | 0f8ab8b7-749b-458b-b293-253d9118596b | 28.7 | 9 | 15 | 1 | Chờ nghe duyệt |

## Nghi vấn theo timestamp

### Tứ Cẳng · bản 1 · 8056777d-a00c-4bc9-a22b-45a385471be8

- 0.00–7.68s: Low confidence and/or models disagree; từ ứng viên: k,  em,  năm
- 7.68–15.98s: Low confidence and/or models disagree; từ ứng viên:  anh,  đó,  hả,  chị.
- 0.00–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–22.62s: Low confidence and/or models disagree; từ ứng viên: kìa,  kí
- 22.62–26.48s: Low confidence and/or models disagree; từ ứng viên:  mà,  dương,  lo,  chưa,  ậy
- 26.48–31.08s: Low confidence and/or models disagree; từ ứng viên:  quá
- 31.08–31.48s: Low confidence and/or models disagree
- 16.00–31.48s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.48–31.76s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 31.48–31.76s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.76–31.98s: Low confidence and/or models disagree; từ ứng viên:  thì,  thôi.
- 31.76–31.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 32.00–38.78s: Low confidence and/or models disagree; từ ứng viên:  dung,  hương
- 38.78–45.54s: Low confidence and/or models disagree
- 45.54–47.94s: Low confidence and/or models disagree; từ ứng viên:  ca
- 32.00–47.94s: Chunk boundary and singing/dialect require listening; not expert-verified
- 47.94–47.98s: Low confidence and/or models disagree; từ ứng viên:  thiên.
- 47.94–47.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 48.00–55.24s: Low confidence and/or models disagree; từ ứng viên:  rồi,  hắn,  chảy,  sau
- 55.24–60.02s: Low confidence and/or models disagree; từ ứng viên:  là,  cậy,  kỷ.
- 48.00–60.02s: Chunk boundary and singing/dialect require listening; not expert-verified
- 60.02–60.18s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 60.02–60.18s: Chunk boundary and singing/dialect require listening; not expert-verified
- 60.18–60.58s: Low confidence and/or models disagree; từ ứng viên:  tôi,  mất,  thì,  tò
- 60.18–60.58s: Chunk boundary and singing/dialect require listening; not expert-verified

### Tam Quăng · bản 1 · 14fb7fee-38e5-4098-a51c-a4445828e9d9

- 0.00–6.50s: Low confidence and/or models disagree; từ ứng viên:  nhoi,  phủ,  quặng
- 6.50–14.84s: Low confidence and/or models disagree; từ ứng viên:  mẹ,  đi,  khi,  la
- 14.84–15.98s: Low confidence and/or models disagree
- 0.00–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–21.72s: Low confidence and/or models disagree; từ ứng viên:  mà,  nhường
- 21.72–28.46s: Low confidence and/or models disagree; từ ứng viên:  fan,  này,  quánh
- 28.46–30.34s: Low confidence and/or models disagree; từ ứng viên:  ra
- 16.00–30.34s: Chunk boundary and singing/dialect require listening; not expert-verified
- 30.34–30.58s: Low confidence and/or models disagree; từ ứng viên:  ổn
- 30.34–30.58s: Chunk boundary and singing/dialect require listening; not expert-verified

### Bát Bồng · bản 1 · 695c66ce-98c8-443e-bae4-c6066022f501

- 0.00–5.72s: Low confidence and/or models disagree; từ ứng viên: và,  nắng
- 5.72–12.20s: Low confidence and/or models disagree; từ ứng viên:  lại
- 12.20–15.98s: Low confidence and/or models disagree; từ ứng viên:  cũng
- 0.00–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–26.96s: Low confidence and/or models disagree; từ ứng viên:  là,  cồn,  à,  ì,  ra
- 26.96–31.98s: Low confidence and/or models disagree; từ ứng viên:  đã,  có,  câu,  xung,  quanh.
- 16.00–31.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 32.00–43.32s: Low confidence and/or models disagree; từ ứng viên:  sưng,  bông,  ra
- 43.32–43.70s: Low confidence and/or models disagree
- 32.00–43.70s: Chunk boundary and singing/dialect require listening; not expert-verified
- 43.70–43.98s: Low confidence and/or models disagree; từ ứng viên:  thiêm.
- 43.70–43.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 43.98–44.08s: Low confidence and/or models disagree; từ ứng viên:  theo
- 43.98–44.08s: Chunk boundary and singing/dialect require listening; not expert-verified

### Tám Miểng · bản 1 · c610817b-d722-4338-89e6-6a7706ca42e8

- 0.00–9.30s: Low confidence and/or models disagree; từ ứng viên:  đêm,  hi,  ai
- 9.30–15.98s: Low confidence and/or models disagree; từ ứng viên:  thị,  cho,  vai,  giao
- 0.00–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–22.18s: Low confidence and/or models disagree; từ ứng viên:  khi
- 22.18–31.12s: Low confidence and/or models disagree; từ ứng viên:  người,  biết,  chuyện,  nhờ
- 16.00–31.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 32.00–38.52s: Low confidence and/or models disagree; từ ứng viên:  chúc
- 32.00–38.52s: Chunk boundary and singing/dialect require listening; not expert-verified
- 38.52–41.26s: Low confidence and/or models disagree; từ ứng viên:  cung,  quay.
- 38.52–41.26s: Chunk boundary and singing/dialect require listening; not expert-verified
- 41.26–41.48s: Low confidence and/or models disagree; từ ứng viên:  thiên.
- 41.26–41.48s: Chunk boundary and singing/dialect require listening; not expert-verified

### Chín Cu · bản 1 · 8a2aa41c-fc6d-49b7-ab7f-3173c2500ccf

- 1.56–4.70s: Low confidence and/or models disagree; từ ứng viên:  thầy,  sao
- 4.70–9.04s: Low confidence and/or models disagree; từ ứng viên:  chô,  đó
- 9.04–12.24s: Low confidence and/or models disagree; từ ứng viên:  gì,  đi,  nhẹ,  cái,  rộng,  rồi,  nó
- 12.24–13.84s: Low confidence and/or models disagree; từ ứng viên:  ăn
- 1.56–13.84s: Chunk boundary and singing/dialect require listening; not expert-verified
- 14.58–15.90s: Low confidence and/or models disagree
- 14.58–15.90s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.90–15.94s: Low confidence and/or models disagree; từ ứng viên: phong,  công,  quốc,  đông
- 15.90–15.94s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.94–15.98s: Low confidence and/or models disagree; từ ứng viên:  tôi,  muốn,  xem,  đêm,  tình,  sau
- 15.94–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 19.54–27.28s: Low confidence and/or models disagree; từ ứng viên:  chú,  cu,  há
- 27.28–31.48s: Low confidence and/or models disagree; từ ứng viên:  lâu
- 19.54–31.48s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.48–31.66s: Low confidence and/or models disagree; từ ứng viên:  thiêm.
- 31.48–31.66s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.66–31.78s: Low confidence and/or models disagree; từ ứng viên:  thiêm.
- 31.66–31.78s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.78–31.86s: Low confidence and/or models disagree; từ ứng viên:  thông.
- 31.78–31.86s: Chunk boundary and singing/dialect require listening; not expert-verified
- 32.00–36.58s: Low confidence and/or models disagree
- 36.58–43.26s: Low confidence and/or models disagree; từ ứng viên:  phá,  sạt,  là
- 43.26–46.50s: Low confidence and/or models disagree; từ ứng viên:  rồi,  nhưng,  quyền
- 46.50–47.66s: Low confidence and/or models disagree; từ ứng viên:  hiền
- 32.00–47.66s: Chunk boundary and singing/dialect require listening; not expert-verified
- 47.66–47.78s: Low confidence and/or models disagree; từ ứng viên: đó,  bữa,  ăn
- 47.66–47.78s: Chunk boundary and singing/dialect require listening; not expert-verified
- 47.78–47.86s: Low confidence and/or models disagree; từ ứng viên: n.
- 47.78–47.86s: Chunk boundary and singing/dialect require listening; not expert-verified
- 47.86–47.94s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 47.86–47.94s: Chunk boundary and singing/dialect require listening; not expert-verified
- 47.94–47.98s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 47.94–47.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 48.00–57.34s: Low confidence and/or models disagree; từ ứng viên:  ông,  ru
- 57.34–63.28s: Low confidence and/or models disagree; từ ứng viên:  a,  ba,  má,  mày,  ít
- 63.28–63.98s: Low confidence and/or models disagree; từ ứng viên:  hết.
- 48.00–63.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 64.00–69.44s: Low confidence and/or models disagree; từ ứng viên: chin,  cô,  a,  không
- 69.44–69.66s: Low confidence and/or models disagree
- 64.00–69.66s: Chunk boundary and singing/dialect require listening; not expert-verified
- 69.66–69.74s: Low confidence and/or models disagree; từ ứng viên:  thi.
- 69.66–69.74s: Chunk boundary and singing/dialect require listening; not expert-verified

### Bát Bồng · bản 2 · 8b913e4a-6ba9-4282-876a-eb5c338eedb0

- 0.00–5.20s: Low confidence and/or models disagree; từ ứng viên:  cảm,  ánh,  nga
- 5.20–11.78s: Low confidence and/or models disagree; từ ứng viên:  hát
- 11.78–15.98s: Low confidence and/or models disagree; từ ứng viên:  không,  vối
- 0.00–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–26.26s: Low confidence and/or models disagree; từ ứng viên: quá,  ho,  con,  gì,  xã,  nếu
- 26.26–31.98s: Low confidence and/or models disagree; từ ứng viên:  máu,  mới,  sẽ,  câu,  tâm.
- 16.00–31.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 32.00–39.68s: Low confidence and/or models disagree; từ ứng viên: mà,  xuân,  bòng,  pòng,  a
- 39.68–44.38s: Low confidence and/or models disagree; từ ứng viên:  luôn,  có,  mùa,  để,  như,  là,  thể
- 32.00–44.38s: Chunk boundary and singing/dialect require listening; not expert-verified

### Tám Miểng · bản 2 · 33294a93-74e2-4072-a9ec-fbc90ceaeabb

- 0.00–9.86s: Low confidence and/or models disagree; từ ứng viên:  trong,  âm,  ba,  đo,  tuổi
- 9.86–15.98s: Low confidence and/or models disagree; từ ứng viên:  cỏ,  đâu
- 0.00–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–24.40s: Low confidence and/or models disagree; từ ứng viên:  sợ
- 24.40–31.18s: Low confidence and/or models disagree; từ ứng viên:  rách,  chuyện
- 16.00–31.18s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.18–31.50s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 31.18–31.50s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.50–31.82s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 31.50–31.82s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.82–31.90s: Low confidence and/or models disagree; từ ứng viên:  thông.
- 31.82–31.90s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.90–31.98s: Low confidence and/or models disagree; từ ứng viên:  tôi,  muốn,  xem,  đêm,  tình,  sau
- 31.90–31.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 32.00–35.62s: Low confidence and/or models disagree; từ ứng viên: vô,  điểm
- 32.00–35.62s: Chunk boundary and singing/dialect require listening; not expert-verified
- 35.62–35.76s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 35.62–35.76s: Chunk boundary and singing/dialect require listening; not expert-verified
- 35.76–35.86s: Low confidence and/or models disagree; từ ứng viên:  thưa.
- 35.76–35.86s: Chunk boundary and singing/dialect require listening; not expert-verified
- 35.86–36.04s: Low confidence and/or models disagree; từ ứng viên:  thưa.
- 35.86–36.04s: Chunk boundary and singing/dialect require listening; not expert-verified
- 36.04–36.44s: Low confidence and/or models disagree; từ ứng viên:  tôi,  nghe,  nói.
- 36.04–36.44s: Chunk boundary and singing/dialect require listening; not expert-verified
- 36.44–36.48s: Low confidence and/or models disagree; từ ứng viên: .
- 36.44–36.48s: Chunk boundary and singing/dialect require listening; not expert-verified

### Chín Gối · bản 2 · 053fc922-8a10-434d-906b-d9eb2ac03f2d

- 0.00–8.12s: Low confidence and/or models disagree; từ ứng viên: câu,  ngừng,  đó
- 8.12–15.08s: Low confidence and/or models disagree; từ ứng viên:  chi,  muốn
- 0.00–15.08s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.08–15.94s: Low confidence and/or models disagree; từ ứng viên:  tổng,  quan,  nước,  quốc,  đông,  á.
- 15.08–15.94s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.94–15.98s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 15.94–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–31.84s: Low confidence and/or models disagree; từ ứng viên:  chạp,  con,  gái,  ru,  oa
- 16.00–31.84s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.84–31.92s: Low confidence and/or models disagree; từ ứng viên:  thơ.
- 31.84–31.92s: Chunk boundary and singing/dialect require listening; not expert-verified
- 39.26–46.56s: Low confidence and/or models disagree; từ ứng viên:  hòm,  á,  nhắc
- 46.56–47.90s: Low confidence and/or models disagree; từ ứng viên:  không
- 39.26–47.90s: Chunk boundary and singing/dialect require listening; not expert-verified
- 48.00–55.40s: Low confidence and/or models disagree
- 55.40–59.00s: Low confidence and/or models disagree; từ ứng viên:  ha,  khao,  ước,  ông,  là
- 48.00–59.00s: Chunk boundary and singing/dialect require listening; not expert-verified
- 59.00–62.94s: Low confidence and/or models disagree; từ ứng viên: a,  a,  a,  a,  tính,  a,  a,  a.,  lệnh,  a.
- 62.94–63.96s: Low confidence and/or models disagree; từ ứng viên:  a.,  a,  tích,  nền,  a.,  a,  n.,  a,  a,  a.,  n.,  a.,  nàng
- 63.96–63.98s: Low confidence and/or models disagree; từ ứng viên:  ơ.,  a,  a,  nàng,  ươn.,  a,  xế,  hơn.,  a,  nơi,  xế
- 63.98–63.98s: Recognizer timing overlap/zero duration; no cue synthesized
- 59.00–63.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 64.00–70.82s: Low confidence and/or models disagree; từ ứng viên: ê,  ê,  năn,  ly
- 70.82–76.12s: Low confidence and/or models disagree; từ ứng viên:  bất,  ngọc,  lý,  à,  đã
- 76.12–79.98s: Low confidence and/or models disagree; từ ứng viên:  ô,  vậy,  tổn,  ghẹ,  ghen,  á.
- 64.00–79.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 80.00–87.90s: Low confidence and/or models disagree; từ ứng viên:  tôi,  cho,  thêm,  hoa,  hà,  lại,  mở,  tuổi
- 87.90–95.98s: Low confidence and/or models disagree; từ ứng viên:  coi,  cuối,  dừa,  môn.
- 80.00–95.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 96.00–96.02s: Suspected hallucination/repetition or insufficient ASR confidence; do not publish
- 96.02–96.42s: Low confidence and/or models disagree; từ ứng viên:  tokyo.
- 96.02–96.08s: Chunk boundary and singing/dialect require listening; not expert-verified
- 96.42–96.74s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 96.42–96.74s: Chunk boundary and singing/dialect require listening; not expert-verified
- 96.74–96.82s: Low confidence and/or models disagree; từ ứng viên:  thi.
- 96.74–96.82s: Chunk boundary and singing/dialect require listening; not expert-verified
- 96.82–96.96s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 96.82–96.96s: Chunk boundary and singing/dialect require listening; not expert-verified
- 96.96–96.98s: Suspected hallucination/repetition or insufficient ASR confidence; do not publish

### Chín Cu · bản 2 · 5629bb5c-f2c8-40f0-89ef-f037f569200d

- 1.46–5.90s: Low confidence and/or models disagree; từ ứng viên:  lại,  người,  này,  làm
- 5.90–9.52s: Low confidence and/or models disagree; từ ứng viên:  mà,  là,  mướn
- 9.52–13.46s: Low confidence and/or models disagree; từ ứng viên:  đi,  xẻ,  cái,  rồi,  nó,  ra
- 13.46–14.00s: Low confidence and/or models disagree; từ ứng viên:  có,  ai,  nhìn
- 1.46–14.00s: Chunk boundary and singing/dialect require listening; not expert-verified
- 14.00–15.98s: Low confidence and/or models disagree; từ ứng viên:  nói,  à.
- 14.00–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 19.38–27.08s: Low confidence and/or models disagree; từ ứng viên:  chú
- 27.08–31.28s: Low confidence and/or models disagree; từ ứng viên:  quả,  cái,  khát,  mà
- 19.38–31.28s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.28–31.98s: Low confidence and/or models disagree; từ ứng viên:  tai,  tiếp
- 31.28–31.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 32.00–37.20s: Low confidence and/or models disagree; từ ứng viên:  cắt,  tu,  ông
- 37.20–43.40s: Low confidence and/or models disagree; từ ứng viên:  sài,  với
- 43.40–47.08s: Low confidence and/or models disagree; từ ứng viên:  cho,  để
- 47.08–47.78s: Low confidence and/or models disagree; từ ứng viên:  hiền
- 32.00–47.78s: Chunk boundary and singing/dialect require listening; not expert-verified
- 48.00–57.42s: Low confidence and/or models disagree; từ ứng viên:  ông,  ghét,  cu
- 57.42–63.90s: Low confidence and/or models disagree; từ ứng viên:  mà,  hại
- 48.00–63.90s: Chunk boundary and singing/dialect require listening; not expert-verified
- 63.90–63.92s: Low confidence and/or models disagree; từ ứng viên:  thiên.
- 63.90–63.92s: Chunk boundary and singing/dialect require listening; not expert-verified
- 63.92–63.96s: Low confidence and/or models disagree; từ ứng viên:  thế,  giới,  mới,  nói
- 63.92–63.96s: Chunk boundary and singing/dialect require listening; not expert-verified
- 63.96–63.98s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 63.96–63.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 64.00–66.50s: Low confidence and/or models disagree; từ ứng viên: chín,  phô.
- 64.00–66.50s: Chunk boundary and singing/dialect require listening; not expert-verified
- 67.08–67.44s: Low confidence and/or models disagree; từ ứng viên: học,  thách.
- 67.08–67.44s: Chunk boundary and singing/dialect require listening; not expert-verified
- 67.44–67.48s: Low confidence and/or models disagree; từ ứng viên:  tôi,  muốn,  xem,  đơn,  ngay,  cảnh,  sâu,  bên,  tường.
- 67.44–67.48s: Chunk boundary and singing/dialect require listening; not expert-verified

### Nhứt Nọc · bản 2 · fcf2a9d2-ab25-4a82-929c-f23a05680375

- 0.00–5.04s: Low confidence and/or models disagree; từ ứng viên:  à,  là,  đã,  mà
- 5.04–9.24s: Low confidence and/or models disagree; từ ứng viên:  khác,  được,  hết,  ơi,  cầu,  kì
- 9.24–12.86s: Low confidence and/or models disagree; từ ứng viên:  đặt,  bằng,  bà,  thành,  rồi,  đó
- 12.86–15.12s: Low confidence and/or models disagree; từ ứng viên:  ông,  mà,  lấy,  làm
- 0.00–15.12s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.12–15.98s: Low confidence and/or models disagree; từ ứng viên: điều,  đã
- 15.12–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–25.28s: Low confidence and/or models disagree; từ ứng viên: các,  cỏ,  con,  canh
- 25.28–30.98s: Low confidence and/or models disagree; từ ứng viên:  nứt,  nghỉ,  ớ,  mơ
- 16.00–30.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 30.98–31.98s: Low confidence and/or models disagree; từ ứng viên:  tình,  tiết.
- 30.98–31.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 33.42–39.94s: Low confidence and/or models disagree; từ ứng viên: làm,  tao,  xe,  mới
- 39.94–47.98s: Low confidence and/or models disagree; từ ứng viên:  chia,  độc
- 47.98–47.98s: Recognizer timing overlap/zero duration; no cue synthesized
- 33.42–47.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 48.00–55.96s: Low confidence and/or models disagree; từ ứng viên:  tang,  sướng,  nở,  nhất,  mà,  con
- 48.00–55.96s: Chunk boundary and singing/dialect require listening; not expert-verified
- 55.96–57.86s: Low confidence and/or models disagree; từ ứng viên: ô,  kìa,  dạ
- 55.96–57.86s: Chunk boundary and singing/dialect require listening; not expert-verified
- 57.86–58.40s: Low confidence and/or models disagree; từ ứng viên: điên,  ào.
- 57.86–58.40s: Chunk boundary and singing/dialect require listening; not expert-verified
- 58.40–58.48s: Low confidence and/or models disagree; từ ứng viên:  thì,  làm,  vậy.
- 58.40–58.48s: Chunk boundary and singing/dialect require listening; not expert-verified

### Câu thai Hội An · Hương · da476261-4430-4f66-8b5d-cc5a4d5a02a0

- 8.08–12.80s: Low confidence and/or models disagree; từ ứng viên:  tạp,  ngôn,  cô,  là
- 12.80–15.24s: Low confidence and/or models disagree; từ ứng viên:  hoa
- 8.08–15.24s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.24–15.50s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 15.24–15.50s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.50–15.72s: Low confidence and/or models disagree; từ ứng viên: .
- 15.50–15.72s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.72–15.94s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 15.72–15.94s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.94–15.98s: Low confidence and/or models disagree; từ ứng viên:  thành,  công.
- 15.94–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–21.22s: Low confidence and/or models disagree; từ ứng viên: mầu,  chỉ
- 21.22–27.52s: Low confidence and/or models disagree; từ ứng viên:  phong,  pống
- 27.52–31.90s: Low confidence and/or models disagree; từ ứng viên:  cả,  nạn,  làm
- 16.00–31.90s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.90–31.98s: Low confidence and/or models disagree; từ ứng viên:  ờ.
- 31.90–31.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 32.00–36.60s: Low confidence and/or models disagree; từ ứng viên:  mình
- 36.60–41.76s: Low confidence and/or models disagree; từ ứng viên:  quá,  mất,  ngày
- 41.76–47.84s: Low confidence and/or models disagree; từ ứng viên:  đơn,  đau,  hơn,  ra,  buổi
- 32.00–47.84s: Chunk boundary and singing/dialect require listening; not expert-verified
- 47.84–47.90s: Low confidence and/or models disagree; từ ứng viên:  thì.
- 47.84–47.90s: Chunk boundary and singing/dialect require listening; not expert-verified
- 47.90–47.98s: Low confidence and/or models disagree; từ ứng viên:  ta.
- 47.90–47.98s: Chunk boundary and singing/dialect require listening; not expert-verified

### Câu thai Hội An · Ba · edbfc71f-9f61-4aba-985c-ff8ae528f105

- 0.00–13.26s: Low confidence and/or models disagree; từ ứng viên:  thưa,  mấy,  lâu,  lát,  nứa
- 13.26–15.98s: Low confidence and/or models disagree; từ ứng viên:  con,  à
- 0.00–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–22.82s: Low confidence and/or models disagree; từ ứng viên:  rác,  quốc,  phát,  pa,  ba
- 22.82–23.64s: Low confidence and/or models disagree
- 16.00–23.64s: Chunk boundary and singing/dialect require listening; not expert-verified
- 28.00–29.98s: Low confidence and/or models disagree; từ ứng viên:  lắc,  anh.
- 28.00–29.98s: Chunk boundary and singing/dialect require listening; not expert-verified

### Câu thai Hội An · Xe · 6785a949-79d4-4109-a74b-0e569b343fdb

- 0.00–6.16s: Low confidence and/or models disagree; từ ứng viên:  cho,  nay
- 6.16–15.04s: Low confidence and/or models disagree; từ ứng viên:  làng,  mới
- 0.00–15.04s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.04–15.90s: Low confidence and/or models disagree
- 15.04–15.90s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.90–15.96s: Low confidence and/or models disagree; từ ứng viên: .
- 15.90–15.96s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.96–15.98s: Low confidence and/or models disagree; từ ứng viên: các,  bạn,  đã,  những,  đám,  khác
- 15.96–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–22.00s: Low confidence and/or models disagree; từ ứng viên:  xa,  sa
- 22.00–26.98s: Low confidence and/or models disagree; từ ứng viên:  cả,  sa,  ra,  đẹp.
- 16.00–26.98s: Chunk boundary and singing/dialect require listening; not expert-verified

### Câu thai Hội An · Gối · 39766fd2-0ef0-49d0-b736-e9dc67f8063a

- 0.00–5.88s: Low confidence and/or models disagree; từ ứng viên:  anh,  kim,  mông
- 5.88–12.46s: Low confidence and/or models disagree; từ ứng viên:  ngang,  ý
- 12.46–15.74s: Low confidence and/or models disagree; từ ứng viên:  toàn,  đang
- 0.00–15.74s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.74–15.98s: Low confidence and/or models disagree; từ ứng viên: đó.,  of.,  a.,  of.,  my.,  my.
- 15.74–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–20.26s: Low confidence and/or models disagree; từ ứng viên: nhớ,  không,  ơ
- 20.26–29.34s: Low confidence and/or models disagree; từ ứng viên:  bối,  là,  giờ,  được
- 29.34–31.98s: Low confidence and/or models disagree; từ ứng viên:  trinh
- 16.00–31.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 32.00–32.78s: Low confidence and/or models disagree; từ ứng viên: nước,  of.,  of.,  a,  manila.
- 32.00–32.78s: Chunk boundary and singing/dialect require listening; not expert-verified

### Câu thai Hội An · Đấu · be903a8a-97d7-44af-a117-68759c870e11

- 0.00–5.86s: Low confidence and/or models disagree; từ ứng viên:  còn,  lam,  kiều
- 5.86–13.54s: Low confidence and/or models disagree; từ ứng viên:  còn,  nhìn
- 13.54–15.88s: Low confidence and/or models disagree; từ ứng viên:  đảo,  nha.
- 0.00–15.88s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.88–15.98s: Low confidence and/or models disagree; từ ứng viên:  tha.
- 15.88–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–20.94s: Low confidence and/or models disagree; từ ứng viên: còn,  ngôi,  mai,  đứng
- 16.00–20.94s: Chunk boundary and singing/dialect require listening; not expert-verified
- 20.94–21.66s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 20.94–21.66s: Chunk boundary and singing/dialect require listening; not expert-verified
- 21.66–22.16s: Low confidence and/or models disagree; từ ứng viên:  tập.
- 21.66–22.16s: Chunk boundary and singing/dialect require listening; not expert-verified
- 22.16–22.34s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 22.16–22.34s: Chunk boundary and singing/dialect require listening; not expert-verified
- 22.34–22.38s: Low confidence and/or models disagree; từ ứng viên:  tôi,  mất,  tay,  tốt,  ban,  cho,  biết,  không,  điện.
- 22.34–22.38s: Chunk boundary and singing/dialect require listening; not expert-verified

### Câu thai Hội An · Dọn · 4b1c9487-e934-4f92-bdf4-377ea57c1e0e

- 0.00–8.00s: Low confidence and/or models disagree; từ ứng viên:  đâu,  ốc,  nè
- 8.00–13.64s: Low confidence and/or models disagree; từ ứng viên:  đứnh
- 13.64–15.78s: Low confidence and/or models disagree; từ ứng viên:  năm,  lạnh.
- 0.00–15.78s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.78–15.94s: Low confidence and/or models disagree; từ ứng viên:  thiên.
- 15.78–15.94s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.94–15.96s: Low confidence and/or models disagree; từ ứng viên:  tôi,  muốn,  xem,  đêm,  ở,  mỹ,  nhân.
- 15.94–15.96s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.96–15.98s: Low confidence and/or models disagree; từ ứng viên:  thành
- 15.96–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–20.56s: Low confidence and/or models disagree; từ ứng viên: con,  đàn,  tóc,  hôn,  có
- 20.56–23.76s: Low confidence and/or models disagree; từ ứng viên:  chữ,  nhọn.
- 16.00–23.76s: Chunk boundary and singing/dialect require listening; not expert-verified
- 23.76–23.92s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 23.76–23.92s: Chunk boundary and singing/dialect require listening; not expert-verified
- 23.92–23.96s: Low confidence and/or models disagree; từ ứng viên:  tha.
- 23.92–23.96s: Chunk boundary and singing/dialect require listening; not expert-verified
- 23.96–23.98s: Suspected hallucination/repetition or insufficient ASR confidence; do not publish

### Câu thai Hội An · 8 Tiền · 12562d79-83f8-4e68-a3da-fd2000835818

- 0.78–5.40s: Low confidence and/or models disagree; từ ứng viên:  trọn,  là
- 5.40–10.16s: Low confidence and/or models disagree; từ ứng viên:  tít,  gì
- 10.16–15.38s: Low confidence and/or models disagree; từ ứng viên:  chừa
- 0.78–15.38s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.38–15.44s: Low confidence and/or models disagree; từ ứng viên: .
- 15.38–15.44s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.44–15.60s: Low confidence and/or models disagree; từ ứng viên:  ơ.
- 15.44–15.60s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.60–15.70s: Low confidence and/or models disagree; từ ứng viên:  ờ.
- 15.60–15.70s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.70–15.88s: Low confidence and/or models disagree; từ ứng viên:  thiêm.
- 15.70–15.88s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.88–15.94s: Low confidence and/or models disagree; từ ứng viên:  thôi.,  ofc,  theo,  của,  cậu,  đủ,  sức,  mạnh,  để,  bỏ,  học,  và
- 15.94–15.96s: Low confidence and/or models disagree; từ ứng viên:  làm,  tốt,  cho,  các
- 15.88–15.96s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.96–15.98s: Low confidence and/or models disagree; từ ứng viên:  thành,  công.
- 15.96–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–20.34s: Low confidence and/or models disagree; từ ứng viên: m,  nhớ
- 20.34–26.06s: Low confidence and/or models disagree; từ ứng viên:  cái,  có
- 26.06–31.92s: Low confidence and/or models disagree
- 16.00–31.92s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.92–31.98s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 31.92–31.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 32.00–37.28s: Low confidence and/or models disagree; từ ứng viên:  phải
- 37.28–41.38s: Low confidence and/or models disagree; từ ứng viên:  trong,  mình,  cuống,  piền
- 41.38–45.38s: Low confidence and/or models disagree; từ ứng viên:  tiên,  là,  anh,  mà,  ở
- 32.00–45.38s: Chunk boundary and singing/dialect require listening; not expert-verified
- 45.38–46.04s: Low confidence and/or models disagree; từ ứng viên:  lá,  à.
- 45.38–46.04s: Chunk boundary and singing/dialect require listening; not expert-verified
- 46.04–46.42s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 46.04–46.20s: Chunk boundary and singing/dialect require listening; not expert-verified
- 46.42–47.12s: Suspected hallucination/repetition or insufficient ASR confidence; do not publish
- 47.12–47.20s: Low confidence and/or models disagree; từ ứng viên: ô.
- 47.12–47.20s: Chunk boundary and singing/dialect require listening; not expert-verified
- 47.20–47.66s: Low confidence and/or models disagree; từ ứng viên:  thay.
- 47.20–47.66s: Chunk boundary and singing/dialect require listening; not expert-verified
- 47.66–47.94s: Low confidence and/or models disagree; từ ứng viên:  tiếp
- 47.66–47.94s: Chunk boundary and singing/dialect require listening; not expert-verified
- 47.94–47.98s: Low confidence and/or models disagree; từ ứng viên:  téc
- 47.94–47.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 48.00–50.68s: Low confidence and/or models disagree; từ ứng viên: tiến,  thang
- 48.00–50.68s: Chunk boundary and singing/dialect require listening; not expert-verified
- 50.68–50.94s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 50.68–50.94s: Chunk boundary and singing/dialect require listening; not expert-verified
- 50.94–50.98s: Low confidence and/or models disagree; từ ứng viên:  thì,  làm,  vậy,  thì,  tốt,  lắm.
- 50.94–50.98s: Chunk boundary and singing/dialect require listening; not expert-verified

### Câu thai Hội An · Ngũ · 6ec1f7c6-6696-4379-ada1-c27f841f9d5c

- 0.00–6.40s: Low confidence and/or models disagree; từ ứng viên:  đây
- 6.40–12.44s: Low confidence and/or models disagree; từ ứng viên:  là,  con,  bao,  điện
- 12.44–15.58s: Low confidence and/or models disagree; từ ứng viên:  sau
- 0.00–15.58s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.58–15.74s: Low confidence and/or models disagree; từ ứng viên:  thi.
- 15.58–15.74s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.74–15.92s: Low confidence and/or models disagree; từ ứng viên:  thuốc,  sẩm,  thần,  du,  quản,  trị,  xuất,  từ,  bãi
- 15.92–15.96s: Low confidence and/or models disagree; từ ứng viên:  đông
- 15.74–15.96s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.96–15.98s: Suspected hallucination/repetition or insufficient ASR confidence; do not publish
- 16.00–30.12s: Low confidence and/or models disagree; từ ứng viên:  ta,  lại,  con,  gọi
- 30.12–31.98s: Low confidence and/or models disagree; từ ứng viên:  lấy
- 16.00–31.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 32.00–36.80s: Low confidence and/or models disagree; từ ứng viên:  có,  cả,  có,  nếu,  môn
- 36.80–44.28s: Low confidence and/or models disagree; từ ứng viên:  giục
- 32.00–44.28s: Chunk boundary and singing/dialect require listening; not expert-verified

### Câu thai Hội An · Trò · 561e24ca-f3d9-401c-be20-6a26d10bc485

- 0.00–6.30s: Low confidence and/or models disagree; từ ứng viên:  con,  và
- 6.30–12.52s: Low confidence and/or models disagree; từ ứng viên:  mà
- 12.52–14.16s: Low confidence and/or models disagree; từ ứng viên:  ở
- 0.00–14.16s: Chunk boundary and singing/dialect require listening; not expert-verified
- 14.16–15.98s: Low confidence and/or models disagree; từ ứng viên: xót,  không
- 14.16–15.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–23.54s: Low confidence and/or models disagree; từ ứng viên:  nắng,  lắm,  nuôi,  mà,  đổi,  nghề
- 23.54–28.10s: Low confidence and/or models disagree; từ ứng viên:  thành,  tiền,  nhũc
- 28.10–31.58s: Low confidence and/or models disagree; từ ứng viên:  trò,  mong,  bay,  huế,  sự
- 16.00–31.58s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.58–31.68s: Low confidence and/or models disagree; từ ứng viên:  tha.
- 31.58–31.68s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.68–31.88s: Low confidence and/or models disagree; từ ứng viên:  thánh.
- 31.68–31.88s: Chunk boundary and singing/dialect require listening; not expert-verified
- 32.00–36.14s: Low confidence and/or models disagree; từ ứng viên:  a,  n,  đò
- 32.00–36.14s: Chunk boundary and singing/dialect require listening; not expert-verified
- 36.14–36.28s: Low confidence and/or models disagree; từ ứng viên:  thiên.
- 36.14–36.28s: Chunk boundary and singing/dialect require listening; not expert-verified

### Câu thai Hội An · Giày · 55b92efb-7c55-419b-9ad1-8ec90be6aefc

- 0.00–5.44s: Low confidence and/or models disagree; từ ứng viên:  một
- 5.44–12.30s: Low confidence and/or models disagree; từ ứng viên:  phạn
- 12.30–15.84s: Low confidence and/or models disagree
- 0.00–15.84s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.84–15.92s: Low confidence and/or models disagree; từ ứng viên:  thí.
- 15.84–15.92s: Chunk boundary and singing/dialect require listening; not expert-verified
- 16.00–21.52s: Low confidence and/or models disagree; từ ứng viên: anh,  biết
- 21.52–27.38s: Low confidence and/or models disagree; từ ứng viên:  qua,  ngâu,  để,  xấu,  đây
- 27.38–31.74s: Low confidence and/or models disagree; từ ứng viên:  cái,  bay,  uống,  làm,  bài
- 16.00–31.74s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.74–31.90s: Low confidence and/or models disagree; từ ứng viên:  thôi.
- 31.74–31.90s: Chunk boundary and singing/dialect require listening; not expert-verified
- 31.90–31.98s: Low confidence and/or models disagree; từ ứng viên:  thưa.
- 31.90–31.98s: Chunk boundary and singing/dialect require listening; not expert-verified
- 32.00–41.86s: Low confidence and/or models disagree; từ ứng viên:  hai,  cuối,  lại
- 41.86–42.52s: Low confidence and/or models disagree
- 32.00–42.52s: Chunk boundary and singing/dialect require listening; not expert-verified
- 42.52–42.64s: Low confidence and/or models disagree; từ ứng viên: đi.
- 42.52–42.64s: Chunk boundary and singing/dialect require listening; not expert-verified
- 42.64–42.82s: Low confidence and/or models disagree
- 42.64–42.82s: Chunk boundary and singing/dialect require listening; not expert-verified

### Câu thai Hội An · Ầm · 0f8ab8b7-749b-458b-b293-253d9118596b

- 0.00–5.70s: Low confidence and/or models disagree; từ ứng viên:  ngòi,  giặt,  làm,  gương
- 5.70–13.04s: Low confidence and/or models disagree; từ ứng viên:  hố,  phô,  như,  giặc
- 13.04–15.72s: Low confidence and/or models disagree; từ ứng viên:  ngộc,  lỗi.
- 0.00–15.72s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.72–15.80s: Low confidence and/or models disagree; từ ứng viên: xin.
- 15.72–15.80s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.80–15.94s: Low confidence and/or models disagree; từ ứng viên:  xin.
- 15.80–15.94s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.94–15.96s: Low confidence and/or models disagree; từ ứng viên: phong,  công,  quốc,  đông,  mới.
- 15.94–15.96s: Chunk boundary and singing/dialect require listening; not expert-verified
- 15.96–15.98s: Suspected hallucination/repetition or insufficient ASR confidence; do not publish
- 16.00–21.16s: Low confidence and/or models disagree; từ ứng viên:  lội,  giọng,  ngầu
- 21.16–25.64s: Low confidence and/or models disagree; từ ứng viên:  cọ,  viên,  ngót,  hương
- 25.64–28.68s: Low confidence and/or models disagree; từ ứng viên:  sao,  lại,  thích.
- 16.00–28.68s: Chunk boundary and singing/dialect require listening; not expert-verified

## CMS và công bố

GET Admin chỉ đưa bản nháp có audio/card/chant liên kết và revision audio còn đúng. Tab Phụ đề có thể xem bản nháp ngay, hoặc dùng “Nhập bản nháp từ audio” để lưu hàng loạt vào registry qua API hiện có. Nút chỉ nhập record chưa từng lưu; mọi record đã có, đặc biệt bản confirmed/published, được giữ nguyên. Conflict revision dừng an toàn và báo số bản đã nhập. Không tự import vào production.

Sau khi nghe đối chiếu, Admin sửa những từ cần thiết, xác nhận nguồn/người duyệt/đúng audio rồi mới công bố. Runtime chỉ hiển thị bản confirmed + published ở đúng revision. Không tự biến kết quả ASR thành tư liệu văn hóa được xác nhận.

Raw nhiều lượt và word probabilities nằm trong resources/subtitle-drafts/asr-drafts.json để kiểm chứng. Không đặt file nháp trong public/. Các trường referenceText/referenceSource chỉ dùng tham khảo, không phải transcript đầu vào. Script Python và model chỉ chạy local, không là dependency Vercel.
