# Phase 02 — Dataset Import Engine

## Kết quả

Đã triển khai pipeline chạy local/development: đọc file local hoặc HTTPS trực tiếp, giải nén GZIP/ZIP một file, parse JSON/JSONL/CSV/TSV/TXT và định dạng CC-CEDICT, chuẩn hóa Unicode/whitespace, tạo ID xác định, lọc trùng cùng identity, xác thực schema Phase 01, xuất chunk JSON, và cập nhật manifest khi ghi vào thư mục nội dung ứng dụng. Mặc định dry-run; lệnh, schema, giới hạn và chính sách ghi đè ở [DATA-IMPORT-GUIDE.md](DATA-IMPORT-GUIDE.md). Không thêm backend, không sửa IndexedDB hoặc tiến độ.

Nội dung đầu ra có metadata nguồn, giấy phép, phiên bản, attribution, trạng thái `pending` và `unclassified`. Manifest thu thập nguồn từ metadata. Công cụ không tự xác minh tính hợp pháp của nguồn do người vận hành khai báo. Giữ nguyên Pinyin số trong CC-CEDICT; không gán IPA, HSK hay bản dịch tiếng Việt.

## Thử dataset thực tế

Ngày 2026-12-29, tải [CC-CEDICT từ MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict); trang nguồn công bố CC BY-SA 4.0. Header bản tải ghi `date=2026-12-28T09:15:13Z`, `entries=125680`; SHA-256 file gzip `e42334e290d44f3c3909f4e40a3daacd0e372e8bcd42915ce629fb5d650be9e2`. Đây là kiểm tra định dạng, không phải xác nhận mọi bản dịch chính xác.

- Dry-run: 125.680 dòng dữ liệu được nhận dạng, 125.680 được chấp nhận, 0 trùng theo identity, 0 bị từ chối; 125.680 thiếu nghĩa tiếng Việt, 0 thiếu phiên âm. Số này không chứng minh dữ liệu đã được kiểm duyệt.
- Chạy dry-run qua URL HTTPS trực tiếp bằng CLI: tải và đọc thành công, SHA-256 trùng file tải local; chọn một bản ghi để kiểm tra. Đây chỉ là một nguồn và một đường dẫn HTTPS.
- Chọn 10 bản ghi, ghi vào thư mục tạm, lặp lại thành công không ghi đè. Thử trong bản sao dự án độc lập: manifest hợp lệ, catalog đọc 22 mục tiếng Trung gồm 12 mục cũ và 10 mục thử. Không có mục thử nào được đưa vào dữ liệu học của repository thật; các mục không gắn topic nên không hiện trong trang học theo chủ đề.
- Không sao lưu raw vào Git. Giấy phép CC BY-SA yêu cầu xem xét điều kiện attribution/share-alike của phần dữ liệu thực sự phân phối; chưa quyết định cách phân phối dataset trong sản phẩm.

## Nguồn khác: trạng thái khảo sát

- [NGSL](https://www.newgeneralservicelist.org/home): trang nêu CC BY-SA 4.0; cần xác minh phiên bản/file và định dạng trước khi triển khai adapter.
- [Kaikki/Wiktionary](https://kaikki.org/dictionary/): trang mô tả dữ liệu theo giấy phép Wiktionary CC BY-SA/GFDL; cần kiểm tra edition, attribution và dữ liệu kết hợp theo bản cụ thể.
- [CMUdict](https://github.com/cmusphinx/cmudict/blob/master/LICENSE): license có điều kiện giữ notice; phát âm là ARPAbet, không phải IPA. Chưa có adapter.
- [HSK dataset](https://github.com/marpalo/hsk-vocabulary-dataset): repository công bố CC BY 4.0, nhưng cũng mô tả dữ liệu từ CC-CEDICT và nguồn chính thức; cần kiểm tra quyền từng thành phần, version HSK và schema trước khi dùng.
- [CVDICT](https://github.com/ph0ngp/CVDICT/blob/main/README.md): README nêu CC BY-SA 4.0 và mô tả dữ liệu dịch từ CC-CEDICT; cần kiểm tra cụ thể attribution và chất lượng từng bản phát hành.
- [Tatoeba](https://tatoeba.org/en/terms_of_use): điều kiện có thể khác theo từng câu/audio; chưa xây dựng adapter hay xác minh các liên kết dịch.
- [Chinese Zero to Hero data](https://github.com/openlanguageprofiles/olp-zh-zerotohero): repository mô tả dữ liệu dựa trên CC-CEDICT; cần xác minh quyền của từng phần và phiên bản trước khi sử dụng.

Không có nguồn nào ngoài CC-CEDICT được import thử; chưa khẳng định các adapter hoặc quyền phân phối cho các nguồn còn lại.

## Kiểm tra và giới hạn

`npm run lint`, `npm run build`, `npm run data:typecheck`, `npm run data:validate`, `npm run data:stats` và 51/51 test core đạt. Các test mới kiểm tra parser, Unicode, bản ghi trùng/khác nghĩa, gzip/zip, an toàn tên ZIP, dry-run, lặp lại và ngăn ghi đè. Chưa có adapter cho từng nguồn khác, mapping cấp độ/từ loại tự động, báo cáo thống kê đa chủ đề nâng cao, hay xử lý streaming file >64 MiB. Report dòng từ chối dùng chỉ số bản ghi sau parse, không bảo đảm số dòng vật lý.

ID dựa trên nội dung, nên thay đổi nghĩa/cách đọc có thể làm đổi ID; không tự cập nhật dataset đã phát hành. Không tự gộp trùng ngữ nghĩa giữa các nguồn; output xung đột dừng và cần xử lý thủ công. Các giới hạn lộ trình/ôn tập Phase 01 khi tải toàn bộ dữ liệu vẫn tồn tại.
