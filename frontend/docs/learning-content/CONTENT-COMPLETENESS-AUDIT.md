# Rà soát độ đầy đủ nội dung

Ngày rà soát: 2026-12-31

## Đã sửa trong lượt này

- Bổ sung nghĩa tiếng Việt cho 690 mục từ vựng NGSL/NGSL-GR, bên cạnh 12 mục từ vựng theo chủ đề vốn đã có nghĩa. Các lượt mới viết nghĩa cho từ tần suất cao từ định nghĩa tiếng Anh; metadata ghi rõ nội dung đang chờ biên tập.
- Bổ sung nghĩa tiếng Việt cho toàn bộ 16.470 bản ghi HSK. 26 mục đầu được dịch từ định nghĩa tiếng Anh nguồn; 90 mục tiếp theo được đối chiếu cùng chữ Hán với mục HSK 3.0 đã có nghĩa Việt; các mục còn lại được dịch từ từ/cụm từ và phiên âm Trung. Các trường mới đều đang chờ duyệt.
- Chỉ mục tìm kiếm tiếng Anh hiện đưa nghĩa Việt và ví dụ từ điển Wiktionary vào truy vấn; trước đó các nghĩa này chỉ có trong trang chi tiết từ.
- Hàng chờ NGSL tính nghĩa Việt theo cả bản dịch trực tiếp và gloss Wiktionary; gloss tham khảo vẫn được phân biệt với nghĩa Việt chính.
- Gán cấp học A1–C1 cho 2.797/2.798 từ trong chủ đề NGSL chính theo bảng CEFR-style của Wordecks; `e-mail` chưa có headword khớp nên vẫn chưa phân loại. Mỗi từ đã có provenance và trạng thái chờ hiệu đính; chủ đề NGSL tổng hợp vẫn chứa nhiều cấp nên bản thân chủ đề không mang một level duy nhất.
- Tách membership của từ NGSL vào năm chủ đề học theo level A1–C1; thêm từ NGSL-GR chỉ khi headword khớp cấp tham khảo EnglishCue. Hai catalog gốc vẫn giữ đủ nội dung và được gom dưới tag `Tổng hợp`.
- Danh sách ngữ pháp A1 gồm 29 mục đã chuyển sang dropdown cuộn độc lập; tìm kiếm lọc được các mục trong dropdown và mở trực tiếp màn hình chi tiết.
- Với từ HSK chưa có nghĩa nguồn, giao diện nêu rõ dữ liệu nguồn chưa cung cấp nghĩa; trường hợp chỉ thiếu bản dịch hiển thị thông báo riêng.

## Coverage hiện tại

- Từ vựng tiếng Anh: có nghĩa Việt chính ở 690/5.040 mục NGSL/NGSL-GR và 12 mục từ vựng theo chủ đề. Còn 4.350 mục NGSL/NGSL-GR chưa có nghĩa Việt chính; các mục còn lại có gloss Wiktionary tham khảo riêng, nhưng chưa thể xem là nghĩa đã khớp với định nghĩa nguồn.
- Từ vựng HSK tiếng Trung: đủ nghĩa Việt ở 16.470/16.470 bản ghi. Các bản dịch mới vẫn chờ biên tập; kiểm tra độ tự nhiên và phân biệt nghĩa theo ngữ cảnh vẫn cần tiếp tục.
- Ngữ pháp và cụm/câu mẫu: sidecar hiện có bản dịch Việt cho 586 mục ngữ pháp và 6.498 mục cụm/câu mẫu; các bản dịch máy vẫn chờ biên tập. Có ví dụ nguồn và nội dung bản dịch không đồng nghĩa với việc bản dịch đã được hiệu đính ngôn ngữ.
- Phần giải thích bổ sung theo ngữ cảnh được viết riêng hiện khớp 229/586 bài ngữ pháp. 357 bài còn lại vẫn hiển thị giải thích nguồn và ví dụ dịch, nhưng chưa có ghi chú biên tập riêng về dạng câu, ngữ cảnh và các trường hợp dễ nhầm.
- Hội thoại và bài nghe giữ đủ bản địa hóa theo hợp đồng dữ liệu; bài nghe tái sử dụng câu thoại và bản dịch. Bộ test kiểm tra các trường bắt buộc này.

Các mục HSK còn thiếu cả nghĩa nguồn tiếng Anh lẫn Việt chưa được tự điền theo suy đoán. Các nghĩa ghép từ mục cùng chữ Hán vẫn để `pending` để kiểm tra lại theo cách đọc và ngữ cảnh.

## Kiểm tra

- `npm run test:core`: 94/94 test.
- `npm run lint`.
- `npm run data:review-queue`: 5.040 mục NGSL đang chờ duyệt; thiếu nghĩa Việt 0, thiếu IPA 1.487, thiếu ví dụ đã dịch 1.689.
- `npm run data:build` và `npm run build`.

Nhãn `pending` được giữ cho nội dung nhập và nội dung dịch sinh; không mục nào được đánh dấu đã duyệt tự động.

## Hiệu đính tiếng Việt miền Bắc

- Chuẩn hóa các cách nói khẩu ngữ/vùng miền trong sidecar Phase 5: `ổng` → `anh ấy`, `xài` → `dùng`, `trễ` → `muộn`, `xe lửa` → `tàu hỏa`, `đậu xe` → `đỗ xe`, `đậu phộng` → `lạc`.
- Viết lại giải thích ngữ pháp tiếng Anh A2 về câu điều kiện loại 1 và `will`; sửa các câu dịch sai nghĩa như `take care`, `do harm`, `spend money`, `withdraw money`, `break a glass`, `hard copy`, `create a problem`.
- Hiệu đính 14 tiêu đề/giải thích ngữ pháp tiếng Trung HSK 3–6 bị dịch sai hoặc lẫn tiếng Anh, gồm phó từ mức độ/thời gian, bổ ngữ kết quả và các cấu trúc câu.
- Lượt mới dịch thêm 635 từ tiếng Anh tần suất cao, khôi phục nghĩa cho 90 mục HSK có cùng chữ Hán với mục đã dịch trong một chuẩn HSK khác và dịch trực tiếp các mục HSK còn lại từ từ/cụm từ cùng phiên âm.
- Rà thêm từ ngữ miền Nam trong nghĩa Việt tiếng Anh/Trung: `kế bên`, `trễ`, `xe lửa`, `đậu phộng` được thay bằng cách nói phổ thông miền Bắc; hiệu đính nghĩa theo ngữ cảnh cho 土豆, 花生, 倒车, 站台, 晚点 và một số mục liên quan.
- Soát lại các gloss tiếng Anh cũ, đổi cách dùng phương ngữ còn sót như `xe lửa`, `kế bên`, `về nhà trễ` và `xài phí` sang `tàu hỏa`, `sát bên`, `về nhà muộn` và `tiêu phí` ở các bản dịch phù hợp.
- Hiệu đính lại 165 lời giải thích ví dụ trong 29 bài ngữ pháp tiếng Anh A1 dựa trên câu nguồn, sửa các lỗi dịch máy làm sai quy tắc như vị trí tính từ, trợ động từ, dạng phủ định và cấu trúc câu hỏi; thêm test hồi quy cho nhóm này.
- Rà tiếp sidecar tiếng Anh A1–C1, sửa thêm 55 nghĩa ví dụ/lời giải thích theo câu nguồn (mẫu lỗi như `Câu hỏi trước đây`, `Âm tính`, và dịch `make + object + base form` thành chuỗi danh từ rời); bổ sung chặn hồi quy cho các bản dịch sai đã phát hiện.
- Nội dung vẫn được giữ trạng thái chờ biên tập. Đây là lượt hiệu đính có mục tiêu, chưa thay thế việc đọc duyệt toàn bộ 6.498 mục cụm/câu mẫu.

## Xác nhận sau lượt rà soát — 2026-12-31

- `npm run data:validate`, `npm run test:core` (94/94), `npm run lint`, `npm run build` và `git diff --check` đều đạt.
- Smoke test Chrome headless: tìm kiếm và mở chi tiết từ tiếng Anh/Trung, lưu tiến độ học, thanh tiến trình bài nghe, điều khiển phát/tạm dừng/tiếp tục/dừng, khung 390 px; không tràn ngang và không có exception JavaScript.
- Tìm kiếm có hơn 100 kết quả giờ có nút tải thêm theo từng nhóm 100; số kết quả đang hiện và tổng phù hợp với bộ lọc hiện tại. Smoke test đã xác nhận mở rộng 100 lên 200 kết quả và không tràn ngang ở khung 390 px.
- Khi đổi từ khóa hoặc bộ lọc, tìm kiếm trở về nhóm kết quả đầu; test trình duyệt đã kiểm tra giới hạn hiển thị được đặt lại sau khi lọc loại nội dung.
- Rà ảnh chụp ở 760 px phát hiện lưới bộ lọc ba cột bị tràn; đã chuyển sang hai cột ở vùng màn hình hẹp và dịch nhãn level `UNCLASSIFIED` sang ngôn ngữ giao diện. Chrome xác nhận không tràn ở 390/760 px và nhãn không còn lộ tiếng Anh.
- Kiểm tra popup từ vựng và trang chi tiết ngữ pháp: popup nằm gọn trong khung 390 px, nội dung cuộn độc lập; trang ngữ pháp không tràn ở 760 px. Sửa câu hướng dẫn về tính từ sở hữu `my` và thêm kiểm tra hồi quy.
- Ô tìm kiếm được đưa lên thanh đầu trang để luôn dùng được khi chuyển màn hình; kết quả hiển thị trạng thái chưa học/đang học/hoàn thành/thành thạo và số lần học. Chrome xác nhận tìm từ ngay từ Trang chủ, mở lại tìm kiếm sau khi đánh dấu một từ và thấy tiến độ đã cập nhật.
- Chrome headless không có giọng đọc cài sẵn; trạng thái điều khiển âm thanh được kiểm tra bằng callback giả lập, chưa xác nhận âm thanh thực tế.
