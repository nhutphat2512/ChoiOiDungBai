# FINAL 10 — Đúng ảnh từng quân trên tay Bình Định

Nguyên nhân: playerHandImages.json mapping Bình Định dùng URL ảnh thẻ lớn nguyên bản; column chỉ là metadata, HumanoidRig.setHeldCards không cắt ảnh theo column. Sau FINAL_9 chuyển sang bộ ba ngẫu nhiên, ba URL thẻ lớn bị vẽ như ba quân riêng, tạo ba thẻ lớn thu nhỏ và sai biểu tượng so với HUD.

Sửa deckFromResources: handImageUrl của từng card Bình Định trỏ trực tiếp /api/game-resources/files/{card.id}, đúng ảnh quân riêng lẻ đã published. Không chỉnh hay tạo ảnh mới. Hội An giữ mapping cũ; thẻ lớn nguyên bản vẫn dùng ảnh gốc khi được hiển thị như thẻ lớn. Đường dùng chung deck phục vụ player/NPC single và catalogue multiplayer; không đổi luật, state, audio, claim hoặc dữ liệu tài nguyên.

Đã xem trực tiếp file nguồn Chín Gối và xác nhận là một quân riêng có đúng tên. Test mới kiểm tất cả quân Bình Định: handImageUrl=imageUrl và ID thuộc resource kind=card published; kiểm ba ảnh khác nhau trong tay người chơi và từng NPC. Typecheck PASS; production build PASS (cảnh báo chunk lớn hiện có); 275/275 tests PASS, 0 fail/skip. Chưa kiểm trực quan lại toàn cảnh 3D trên browser/thiết bị thật hoặc Production đợt này, không khẳng định test URL thay cho kiểm mắt trong game.

Theo yêu cầu mới, đóng gói FINAL_10 riêng, không sửa nội dung gói FINAL_9. Đã kiểm SHA-256 toàn bộ gói FINAL_9 vẫn khớp audit cũ. Áp dụng nối tiếp FINAL_9 trên V2 mới nhất. Chưa xác minh GitHub main hiện tại; phân loại theo source trước đợt sửa. Không dependency/package/lockfile/env/SQL mới, không push/deploy/Production.
