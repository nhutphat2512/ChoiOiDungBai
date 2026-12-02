# FINAL 2 — đèn chòi, hoa đăng và kiểm tra người thứ năm

## Đèn chòi
Ảnh phản ánh vị trí được đặt trong source: addSilkLantern trong buildRealisticBambooHut tại (-1,08; 2,85; -0,85), dưới mái và trong vùng nhìn người ngồi. Đã chuyển đèn sang góc ngoài mép mái (-1,38; 2,35; 1,38), gắn tên hut-eave-lantern để kiểm tra rõ. Áp dụng các chòi cả hai map, không xóa đèn hay đổi cơ chế đêm.

## Hoa đăng
Trước đây đèn nền có thể sinh ở z=18,5 rồi trôi ngang qua bến x=±2,6, z=16,4–21,6; không có né bến. Đã thêm vùng đệm x=±3,2, z>=22,25 khi sinh và khi di chuyển, đủ tránh cả bán kính hoa đăng, mặt bến và đường xuống bến. Hoa đăng vẫn trôi ngang và vòng lại trong vùng sông. Không thay vị trí bến/đường đi của người chơi.

## Người thứ năm — điều xác minh được
Không tìm thấy giới hạn cứng bốn người trong source. Có hai điểm dễ gây nghẽn được sửa: dựng tất cả nhân vật mới trong một frame khi danh sách cập nhật nhiều người; fetch API không có thời hạn chờ, khiến giao diện busy có thể kéo dài vô hạn khi request treo.

OnlineWorld giờ tạo tối đa một avatar mới mỗi frame; vẫn tạo đầy đủ đến chín người, không dùng nhân vật giả. Chỉ cập nhật xương chuyển động avatar từ xa cách frame, vẫn nội suy vị trí mỗi frame và giữ avatar hiện có. multiplayerRequest có timeout 15 giây cho cả fetch và đọc response; lỗi timeout có thông báo, không tự gửi lại POST để tránh lặp thao tác chưa biết đã thành công hay chưa. Không nới bảo mật, không tăng giới hạn slot hoặc bỏ xác thực.

Các thay đổi này và tests chưa chứng minh được nguyên nhân duy nhất của lỗi thiết bị/Production người dùng gặp. Người vận hành đã xác nhận lỗi xảy ra NGAY KHI NGƯỜI THỨ NĂM VÀO PHÒNG CHỜ, trước ready/audio. Vì vậy các sửa lịch audio không được dùng làm bằng chứng sửa lỗi này. Đã kiểm đúng fifth join giữa bốn client poll và dựng avatar lobby 4→5→9; vẫn chưa tái hiện lỗi thiết bị/Production. Cần HTTP status/console từ môi trường thực để xác minh nguyên nhân còn lại. Không tuyên bố đã sửa xong Production.

## Kiểm thử
- npm run typecheck: PASS.
- npm run build: PASS, vẫn cảnh báo chunk lớn hiện có.
- npm test: 268/268 PASS, 0 fail/skip.
- Chín chòi ở cả hai map có đèn nằm ngoài vùng ngồi.
- Mọi hoa đăng, gồm đèn nền và đèn sinh trong vùng bến, được theo dõi 180 giây mô phỏng; không vào vùng bến, vẫn trôi/vòng lại.
- OnlineWorld thực với rig Three.js: 4 người → thêm người thứ 5 → lên 9, mỗi frame thêm tối đa một rig, không thiếu/trùng nhân vật; chuyển sang playing không làm lỗi.
- HTTP thật local: bốn client poll đồng thời với client thứ năm join; mọi request trả 200, năm client thấy cùng năm chỗ; tiếp tục lên chín, mọi client thấy cùng danh sách. Bộ test năm client chơi hết ván từ trước vẫn đạt.
- Request treo được abort sau 15 giây và trả MULTIPLAYER_TIMEOUT.
- Chưa kiểm trực quan trình duyệt/tablet hoặc năm thiết bị vật lý; chưa tái hiện lỗi người thứ năm trên Production trong lượt này. Không lấy tests mô phỏng làm bằng chứng rằng thiết bị thật đã hết đơ.

## Bàn giao
FINAL_2 là gói incremental độc lập, không gộp FINAL hay FINAL_1. Chỉ áp dụng trên V2 đã có các hotfix trước. Một CREATE (báo cáo này), tám REPLACE (ba runtime, bốn tests, UPLOAD_TO_GITHUB.md), không DELETE. Phân loại với source V2 ngay trước đợt sửa, chưa đối chiếu được GitHub main mới nhất (giới hạn quyền đọc đã báo đợt trước). Audit riêng ghi SHA-256 trước/sau/copy. Không dependency, package.json hoặc lockfile thay đổi; không SQL/env/Production/push/deploy.
