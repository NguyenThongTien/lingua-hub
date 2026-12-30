# Phase 03 — Mở rộng từ vựng tiếng Anh

Trạng thái: **hoàn thành mục tiêu ban đầu về số lượng và tích hợp**, với các giới hạn chất lượng, trường dữ liệu và hiệu năng dưới đây. Mục tiêu mở rộng 10.000+ chưa đạt và không được ép bằng dữ liệu giả. Tất cả nội dung mới vẫn chờ kiểm duyệt.

## Nội dung đã thêm

- Trước: 12 mục từ vựng tiếng Anh. Sau: **5.052 mục** (12 cũ + **5.040 mới**), đạt mục tiêu ban đầu 3.000+ theo số mục, không phải 5.052 nghĩa đã kiểm duyệt.
- [NGSL 1.2](https://www.newgeneralservicelist.com/new-general-service-list): **2.798 mục mới** có giải thích tiếng Anh; nguồn có 2.809 headword, 11 headword trùng chính xác không phân biệt hoa/thường được bỏ qua để giữ ID và tiến độ cũ. 2.797 mục có rank SFI; `e-mail` không đối chiếu tùy tiện với `email`.
- [NGSL-GR 1.0](https://www.newgeneralservicelist.com/ngsl-graded-reader): **2.242 mục mới** sau khi bỏ 2.808 headword đã có khỏi file nguồn 5.050 dòng. Trường `WordID` là vị trí trong file, không coi 50 mục bổ sung đầu file là rank tần suất hay cấp CEFR. Nguồn liệt kê khoảng 5.000 từ; báo cáo dùng số dòng thực tế đã đọc.
- Đối chiếu **headword khớp chính xác, phân biệt hoa/thường**, với [Wiktionary tiếng Việt qua Kaikki](https://kaikki.org/viwiktionary/Ti%E1%BA%BFng%20Anh/): trong 5.040 mục mới, **4.985** có nghĩa tiếng Việt tham khảo, **3.553** có IPA tham khảo, **3.351** có ít nhất một ví dụ kèm bản dịch trong cùng sense nguồn; 50 mục không có reference. Có **55** mục thiếu nghĩa tham khảo, **1.487** thiếu IPA, **1.689** thiếu ví dụ. Phần NGSL-GR không có giải thích tiếng Anh trong nguồn đã dùng.
- Nghĩa được hiển thị theo từ loại và liên kết tới mục từ gốc. Không khẳng định nghĩa Việt tương ứng với một định nghĩa NGSL cụ thể; IPA cũng có thể thay đổi theo ngữ cảnh/giọng. Cả nguồn từ điển và bản ghép đều cần người kiểm duyệt. Không gán CEFR, không dùng ARPAbet như IPA, không tự dịch, không dùng audio nguồn.
- Hai chủ đề riêng có cấp `UNCLASSIFIED`, hỗ trợ tìm theo từ và nghĩa tham khảo, phân trang, TTS thiết bị, hiển thị nguồn/giấy phép/trạng thái pending. Bài tập chỉ dùng các trường nghĩa tương thích hiện có, không tự gán một nghĩa Việt tham khảo vào định nghĩa tiếng Anh. Nếu thiếu nghĩa ở ngôn ngữ giao diện, một số bài tập có thể chưa có câu hỏi.

## Nguồn, license và tái lập

Xem [NGSL-ATTRIBUTION.md](NGSL-ATTRIBUTION.md) để biết tác giả, URL, CC BY-SA 4.0 và thay đổi. Hash SHA-256 các file nguồn:

- NGSL 1.2 definitions XLSX: `27f8bb4e0948719ffef01a42de0f9e01089b78a12bd576b480d5f14df5e3341c`.
- NGSL 1.2 statistics CSV: `2098bab8955a120a9766c6282a51d7d578c6cb0a7d946600d2ffb73ba25a0b44`.
- NGSL-GR CSV: `5c4f7bb84b5d74d7481d43483b811f1591bd667b86a6131f1566fdf07cade91e`.
- Kaikki English, Vietnamese Wiktionary edition JSONL: `befa7830b0aeddb6dc7cb4e8ada2ebc936c3f700afe32a87d593f9a213062531`; dump 2026-12-02, extraction 2026-12-19.

Các script `prepare_ngsl.py`, `prepare_ngsl_gr.py` tạo dữ liệu đầu vào cho pipeline import; `enrich_wiktionary.py` đọc dump dạng streaming và mặc định dry-run, từ chối ghi đè reference khác hoặc mục đã kiểm duyệt. Sau enrichment, các file được chia thành 34 chunk tối đa 150 mục, giữ nguyên từng bản ghi. Đã so sánh cả ID và nghĩa nguồn NGSL trước/sau: 5.040 ID và nghĩa gốc không đổi. Dry-run lại enrichment và chuẩn bị NGSL-GR thu được kết quả nhất quán. File gốc không lưu trong Git. Do dữ liệu đã được bổ sung và chia chunk, **không chạy lại `--apply` import ban đầu để cập nhật trực tiếp**; bản nguồn thay đổi cần mapping ID, phương án migration và kiểm tra tiến độ trước khi cập nhật.

## Kiểm thử và giới hạn

- `npm run lint`, `npm run data:typecheck`, `npm run data:validate`, `npm run build`, `npm run test:core`: đạt; 55/55 test core đạt. Không có bài test nào xác nhận ngữ nghĩa của toàn bộ nghĩa, IPA hoặc ví dụ.
- Trên bản sao thử, đổi một mục sang `reviewed` rồi chạy enrichment `--apply`: lệnh từ chối; hash file trước và sau không đổi. Đây là kiểm thử bảo vệ một trường hợp, không phải cơ chế cập nhật dataset hoàn chỉnh.
- Chrome headless trên profile IndexedDB thử: danh sách chủ đề không tải chunk NGSL; mở chủ đề hiển thị 30 thẻ/trang, IPA, nghĩa theo từ loại, ví dụ, nguồn, giấy phép và pending; tìm theo nghĩa tiếng Việt, mở ôn tập và chủ đề NGSL-GR thành công. Ghi tiến độ một mục mới và xác nhận mục cũ vẫn có `studyCount` 7. Đây là smoke test trên một trình duyệt.
- Build có 34 chunk NGSL, tổng khoảng 10,16 MB JavaScript chưa nén hoặc 1,66 MB gzip khi cộng các chunk. Chúng chưa tải ở trang danh sách; khi mở một chủ đề hiện tải mọi chunk của chủ đề. Sau lần tối ưu tiếp theo, lộ trình dùng chỉ mục ID và ôn tập mặc định chỉ tải topic có nội dung liên quan; tab tất cả vẫn tải toàn bộ dữ liệu. Xem [báo cáo tối ưu](PHASE-03-OPTIMIZATION.md). Chưa đo trên mạng chậm, máy yếu hay dữ liệu 10.000+ mục thực tế.
- Tất cả 5.040 mục `pending`; chưa kiểm duyệt nội dung, chưa có CEFR, còn dữ liệu thiếu. Phân loại chi tiết theo nhiều chủ đề, nguồn từ loại/tần suất và ví dụ độc lập hơn cần tiếp tục có căn cứ ở phase sau. Không tự động triển khai Phase 04.

## Danh sách hỗ trợ kiểm duyệt

Chạy `npm run data:review-queue` để thống kê trực tiếp từ các chunk NGSL hiện có. Chạy `npm run --silent data:review-queue -- --csv > /tmp/lingua-review-queue.csv` để xuất danh sách từng mục, trạng thái, trường thiếu, URL nguồn và file chứa mục. Công cụ chỉ đọc, không tự thay đổi nội dung hoặc trạng thái kiểm duyệt. Các cờ trường thiếu phản ánh sự hiện diện của dữ liệu tham khảo, không xác nhận tính chính xác hay sự tương ứng giữa các nghĩa.

## Bảo vệ identity đã phát hành

`src/content/ngsl-identity-baseline.json` lưu ID, từ và tên nguồn của 5.040 mục NGSL tại thời điểm tạo baseline. `npm run data:identity` chạy trong build và validate, từ chối xóa ID, đổi từ hoặc nguồn, và phát hiện ID trùng trong các chunk NGSL; thêm mục mới vẫn được phép. Có thể chia lại chunk mà không đổi identity. Đây là hàng rào phát hiện thay đổi, không phải migration hoặc kiểm chứng nghĩa; không sửa baseline để bỏ qua lỗi. Khi cần thay đổi identity phải thiết kế mapping, migration và kiểm tra tiến độ trước khi cập nhật baseline.

## Phân loại tham khảo theo chủ đề và level

Danh sách tra cứu `src/content/englishcue-classification.json` được rút gọn từ [EnglishCue — English vocabulary by topic and level](https://englishcue.app/datasets/english-vocabulary-by-topic), CC BY 4.0, tải ngày 2026-12-30; SHA-256 bản JSON gốc `e16a70bdf0b4d06387bab2fe2efde692dc27dcde69f724a32988039f43950003`. Bản rút gọn chỉ giữ từ, chủ đề và level, chuẩn hóa NFKC và chữ thường, loại các cặp trùng. Giao diện đối chiếu cách viết chính xác sau chuẩn hóa và ghi rõ đây là gợi ý tham khảo cần kiểm duyệt, vì nhiều từ có nhiều nghĩa hoặc level. Không ghi level vào metadata, không thay đổi ID, topic hay tiến độ và không khẳng định nghĩa nguồn EnglishCue trùng nghĩa NGSL. Các mục không khớp vẫn chưa phân loại. Đây không phải kiểm duyệt nội dung.
