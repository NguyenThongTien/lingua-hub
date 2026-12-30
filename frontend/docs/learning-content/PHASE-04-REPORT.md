# Phase 04 — Từ vựng tiếng Trung

Trạng thái: đã tích hợp HSK 3.0 cấp 1–6 và nhóm 7–9 theo đề cương 2025. Nội dung mới chờ kiểm duyệt.

- Dữ liệu [HSK Vocabulary Dataset](https://github.com/marpalo/hsk-vocabulary-dataset), tác giả chinese-typing-practice.com, lớp dữ liệu và phiên âm CC BY 4.0; đề cương 2025, không đồng nhất với danh sách HSK 2.0 hoặc tiêu chuẩn 2021. Trường `full_definitions` từ [CC-CEDICT](https://cc-cedict.org/), CC BY-SA 4.0. Bản dữ liệu được tải 2026-12-30.
- [CVDICT](https://github.com/ph0ngp/CVDICT) của Phong Phan, CC BY-SA 4.0, là bản dịch CC-CEDICT có hỗ trợ AI; nguồn cảnh báo còn khả năng sai. Dữ liệu tiếng Việt chỉ đối chiếu chữ giản thể và Pinyin số sau bỏ khoảng trắng, không xác nhận nghĩa tương ứng từng nghĩa HSK. Tất cả bản ghi vẫn `pending`.
- 5.400 mục nguồn thành 5.402 bản ghi theo cách đọc, có 5.206 nghĩa Việt và 5.211 nghĩa Anh; 196 thiếu nghĩa Việt, 191 thiếu nghĩa Anh. Một số chữ có nhiều cách đọc; tách ID theo ID đề cương và cách đọc thay vì gộp. Cách đọc không có trong đề cương được lấy từ CC-CEDICT; chưa xác minh ngữ nghĩa từng mục. Một số từ có thể trùng dữ liệu mẫu cũ nhưng không đổi ID hoặc tiến độ cũ.
- Sáu chủ đề phân theo cấp và hiển thị rõ HSK 3.0/2025. Dùng lại thẻ, tìm theo từ/nghĩa/phiên âm, popup, TTS thiết bị, ghi tiến độ và ôn tập. Không tự gán chủ đề ngữ nghĩa. Bài tập có thể thiếu câu hỏi khi thiếu bản dịch. Các nguồn và giấy phép được hiển thị ở màn hình từ vựng.
- Chưa kiểm duyệt nội dung, chưa benchmark mạng chậm/máy yếu hoặc kiểm thử giao diện và IndexedDB trên trình duyệt trong lần này.

Tái lập: tải `hsk30-words-{1..6}.json` vào `/tmp/lingua-hsk30-{1..6}.json` và CVDICT vào `/tmp/lingua-cvdict.u8`, sau đó chạy `python3 scripts/content/prepare_hsk30.py --input-dir /tmp --cvdict /tmp/lingua-cvdict.u8` để dry-run. `--apply` chỉ dùng cho thư mục chưa có chunk HSK, từ chối ghi đè; thay đổi dataset đã phát hành cần mapping ID và migration. SHA-256 các file HSK theo cấp 1–6: `5c6bca58528a5a95d7d7881eb9bdfbfab8b9cc5a36852bcaef3883881cd0cc09`, `b3f410b8e2ca00fae983a538bb614402809cad96e0515dbc44799e8256f0a9b3`, `84454bfa6a37838c9799d9f7f6596ecabd2670cbeee9c38c8de5648295eff7a6`, `b8b5895b0633f853cb2a1da5773bb263e322cfd637a98268d4f2a1c4cec79769`, `a6c2bc9846961dc229fcc691201fff31fc8677a12637accab56c271720ce5c79`, `ae3a92ceda2720c4bbef40a48a7a85868555a325b6fe9e93b86b2ee1ce0ad086`. CVDICT: `4dde4b204193efa9c192d7f7daeab1bb579c8ccd7c41ed90d1b6caee22ba0948`.

## Mở rộng HSK 7–9 và chủ đề tham khảo

Nhập 5.600 mục từ danh sách nhóm 7–9 theo đề cương 2025, không tách cấp tùy ý. Trong đó 5.472 có nghĩa Việt, 5.491 có nghĩa Anh; một mục chưa có Pinyin và không tự bịa cách đọc. Giữ ID, dữ liệu và tiến độ đã phát hành. SHA-256 nguồn: `d934bb3f476e034e62239a302f380a07b183ce6a927d06bef72092bd7a756aed`. Công cụ chuẩn bị dùng thêm `--advanced`, mặc định dry-run; `--apply` từ chối ghi đè chunk hiện có.

Chủ đề tham khảo dùng [THUOCL — Tsinghua Open Chinese Lexicon](https://github.com/thunlp/THUOCL), Han et al. 2016, MIT, [giấy phép kèm theo](/THUOCL-LICENSE.txt), đối chiếu chính xác chữ Hán với các danh sách lĩnh vực. Có 1.240/11.002 bản ghi khớp; các bản ghi còn lại có thể lọc theo “chưa phân loại chủ đề”. Chữ giống nhau có thể có nhiều nghĩa, do đó nhóm lĩnh vực chỉ là gợi ý, không khẳng định nghĩa đã kiểm duyệt. Phân loại không chỉnh sửa topic, ID hay metadata nguồn của bản ghi.

## Bổ sung chuẩn 2021 và chủ đề đời sống

[HSK University](https://github.com/ayman-ezz/hsk-3.0-word-list) công bố bản chép chuẩn năng lực GF 0025-2021 theo CC BY 4.0; không phải đề cương thi 2025. Đã thêm 5.456 mục ở sáu chủ đề riêng: 500, 772, 973, 1.000, 1.071 và 1.140 mục mới tương ứng cấp 1–6. Đây là các danh sách riêng theo chuẩn, có mục trùng với dữ liệu 2025; không cộng các số này thành số từ độc lập. Đối chiếu CVDICT theo chữ và Pinyin có dấu, có 5.349 mục với nghĩa Việt; nghĩa Anh lấy từ mục 2025 khớp chữ và cách đọc, có 4.665 mục. Tất cả chờ kiểm duyệt. File nguồn SHA-256 `48c27811c37d6ee708bcadbffeafdb559b026a5a60b4dda7bad0d6e6d9763413`; `scripts/content/prepare_hsk2021.py` mặc định dry-run, từ chối ghi đè.

Bổ sung phân loại 25 chủ đề đời sống từ [Mandarin Most Common Words](https://huggingface.co/datasets/Thoria/mandarin-most-common-words-tr-en) của Stephanie Liu, Kamil Murat Yılmaz và cộng tác viên, CC BY 4.0, được rút gọn và đối chiếu theo chữ cùng Pinyin, không dùng câu hoặc audio nguồn. CSV nguồn SHA-256 `4f95264e5e85b35cf10f30f2a86afc87242916c2f12fe5ed6531f84cdfafe1e0`. Danh mục gợi ý kết hợp THUOCL và nguồn này khớp 2.855/16.458 bản ghi HSK; 13.603 bản ghi chưa khớp vẫn ở nhóm chưa phân loại chủ đề. `scripts/content/prepare_zh_topics.py` tái tạo chỉ mục từ file nguồn trong `/tmp`.

## Bổ sung trực tiếp vào từng cấp HSK

Mỗi danh sách HSK 1–6 hiện liên kết thêm các mục cùng cấp từ phiên bản còn lại khi không trùng cả chữ và Pinyin. Các bản ghi 2021 bổ sung vào danh sách 2025 lần lượt là 247, 697, 889, 776, 713, 666; các bản ghi 2025 bổ sung vào danh sách 2021 lần lượt là 48, 125, 417, 777, 1.243, 1.326. Bản ghi vẫn giữ ID và metadata nguồn; không tạo bản sao hoặc thay đổi tiến độ. Nhãn trên giao diện giải thích đây là danh sách học kết hợp, không phải phạm vi thi chính thức của một phiên bản. Các số là bản ghi, không phải số nghĩa độc lập.

Chủ đề được trình bày trực tiếp bằng các nút kèm số từ trong mỗi danh sách HSK. Chúng là phân loại tham khảo, không phải chủ đề chính thức; các bản ghi chưa được đối chiếu vẫn hiển thị ở nhóm chưa phân loại. Do đã bổ sung quan hệ topic sau import, không chạy lại `--apply` các script chuẩn bị để cập nhật trực tiếp các chunk đã phát hành.

## Gộp mục HSK trên giao diện

Các trang danh sách và lộ trình hiển thị một mục HSK cho mỗi cấp, dùng topic HSK 2025 đã được bổ sung từ cùng cấp trong danh sách 2021. Các topic 2021 cũ vẫn tồn tại để liên kết cũ, ôn tập và dữ liệu tiến độ tiếp tục tham chiếu được; không đổi ID, không gộp hay xóa tiến độ. Một số bản ghi trùng chữ và cách đọc trong cùng nguồn vẫn có thể xuất hiện riêng khi nguồn phân biệt mục/ý nghĩa; chưa gộp tự động vì có thể làm ẩn tiến độ hoặc nghĩa riêng.
