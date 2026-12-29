# Phase 01 — Báo cáo kiến trúc nội dung

Trạng thái: hoàn thành phần nền tảng, tải theo chủ đề và kiểm thử trong phạm vi dưới đây; các giới hạn quy mô và tính năng còn lại được ghi rõ.

## Thay đổi

- `src/core/content/repository.ts` tải bất đồng bộ qua manifest và cache từng file. Danh sách chỉ tải catalog chủ đề; khi học một chủ đề, tải những file liên quan. Lộ trình và ôn tập hiện tải toàn bộ nội dung ngôn ngữ để tính toán tổng hợp. Catalog feature tiếp tục xác thực dữ liệu và liên kết.
- Dữ liệu mẫu đã chia theo ngôn ngữ, loại và chủ đề. So sánh từng bản ghi trước và sau khi chia: 64 bản ghi học tập giữ nguyên ID và nội dung. Các file có nhiều chủ đề hoặc nội dung chung vẫn phải tải toàn bộ file khi liên quan.
- Từ vựng và ôn tập hiển thị tối đa 30 thẻ mỗi trang; câu chọn đáp án tối đa 4 lựa chọn khác nhau. Lộ trình và ôn tập dùng tra cứu theo khóa thay vì quét toàn bộ tiến độ cho mỗi mục.
- `src/content/manifest.json` ghi version manifest, đường dẫn, ngôn ngữ, loại, số lượng và các cấp của topic liên quan. `npm run content:manifest` tạo lại; `npm run content:check` phát hiện manifest cũ. Manifest điều khiển tải runtime, hỗ trợ file trong thư mục theo loại nội dung; sau khi thêm file phải cập nhật manifest và build lại. Cấp HSK có sẵn chưa ghi phiên bản và không được coi là chứng nhận cấp cho từng bản ghi. Nguồn mẫu chưa được xác minh.
- `vocabulary-schema.ts` định nghĩa và xác thực record nhập, hỗ trợ thiếu bản dịch/phiên âm, nhiều nghĩa, IPA, Pinyin và chữ giản thể/phồn thể. Catalog chuyển record mới thành dạng UI hiện tại, giữ ID, hiển thị các nghĩa và cách đọc, và hỗ trợ mục có nhiều topic. Khi thiếu nghĩa theo ngôn ngữ giao diện, UI và ôn tập thông báo; bài tập bỏ qua mục thiếu nghĩa. Các record chưa gắn topic chưa xuất hiện trong trang học theo chủ đề.
- Metadata tùy chọn cho nguồn, giấy phép, nguồn gốc, review, topic bổ sung và cấp độ CEFR/HSK 2.0/3.0; áp dụng kiểm tra cho vocabulary, phrase, grammar, conversation và listening. Dữ liệu cũ vẫn hợp lệ, không tự gán nguồn hoặc trạng thái review.
- Giữ nguyên nội dung bản ghi, ID, content type và schema Dexie version 1–6 dù chia lại file JSON; không import dataset mới vào dự án, không thực hiện migration ứng dụng hay sửa tiến độ cá nhân.

## Kiểm tra

- `npm run lint`, `npm run build` (gồm typecheck), `npm run content:check`: đạt.
- `npm run test:core`: 47/47 đạt, bao gồm adapter, trường thiếu, phạm vi tải, từ chối ID trùng giữa các file và giới hạn lựa chọn bài tập. Node cảnh báo localStorage không có `--localstorage-file`; các bài test không thay thế kiểm thử browser.
- Chrome headless: danh sách topic tiếng Anh và tiếng Trung hiển thị sau khi đổi ngôn ngữ; lộ trình và trang ôn tập mở được. Đây là smoke test, không bao phủ mọi tính năng.
- Chrome headless sau khi chia theo chủ đề: danh sách Anh chỉ tải manifest và topics; mở từ vựng Chào hỏi tải các file thuộc chủ đề đó. Kiểm tra mở cụm từ, mẫu câu, ngữ pháp, hội thoại, nghe, bài tập, lộ trình, ôn tập và từ vựng tiếng Trung; ghi thử và xác nhận bản ghi tiến độ tiếng Anh trong IndexedDB của profile thử. Đây là smoke test trên dữ liệu mẫu, không xác nhận mọi thao tác và thiết bị.
- Chrome headless: fixture `tests/browser/phase01-indexeddb.html` tạo database thử version 1, ghi một tiến độ cho mỗi ngôn ngữ, nâng lên version 6 và kiểm tra cả hai bản ghi cùng thao tác ghi bảng mới; đạt. Để chạy lại, mở fixture bằng Vite dev server. Fixture dùng database tên ngẫu nhiên và xóa database đó khi thành công. Không kiểm tra mọi version trung gian hay dữ liệu người dùng thật.
- Chrome headless, Vite dev trên máy kiểm thử, bản sao độc lập tại `/private/tmp`: tạo 10.000 từ tổng hợp mỗi ngôn ngữ trong một chủ đề, không đưa dữ liệu giả vào dự án. Trước phân trang, trang từ vựng tạo 10.003 thẻ; sau thay đổi tạo 30 thẻ, chuyển trang hoạt động. Tab tất cả của ôn tập tạo 30 thẻ và chuyển trang hoạt động. Bài tập với 10.000 từ hiển thị bốn lựa chọn.
- Trong cùng bản thử, kiểm tra từ thiếu nghĩa tiếng Việt, hai cách đọc Pinyin, chữ phồn thể và một từ thuộc hai chủ đề: nội dung và thông báo tương ứng hiển thị; phần ôn tập cũng thông báo khi thiếu nghĩa. Số liệu thăm dò giao diện khoảng 102 ms để phát hiện thẻ từ vựng và 311–434 ms cho lộ trình sau khi dữ liệu đã được tải; bộ đo polling 100 ms, Vite dev và cache khiến các con số này chỉ có tính tham khảo, không đại diện thiết bị khác hoặc tải lần đầu.
- Kiểm tra tổng hợp trên Node xác thực 10.000 bản ghi trong 3.07 ms; đây không phải benchmark mạng hoặc tìm kiếm. Chưa đo memory, build production trên mạng chậm, hoặc dữ liệu nhiều chủ đề với phân bố thực tế.

## Giới hạn còn lại

- Lộ trình và ôn tập vẫn tải toàn bộ nội dung của ngôn ngữ trước khi tính toán, dù số thẻ hiển thị đã giới hạn. File có nhiều chủ đề vẫn tải trọn file; cần chỉ mục tóm tắt hoặc truy xuất từng phần ở phase tối ưu tiếp theo nếu dữ liệu thực tế lớn.
- Thử nghiệm 10.000 từ/ngôn ngữ chỉ dùng dữ liệu tổng hợp, chủ yếu một chủ đề, với ít tiến độ cá nhân; không chứng minh hiệu năng với dữ liệu thực tế phân bố phức tạp hoặc trên máy yếu. Validator dữ liệu mẫu cũ vẫn giữ quy tắc cũ để tương thích.
- Mở rộng kiểm thử browser tới toàn bộ luồng học, dữ liệu custom, bookmark/review, các version database trung gian và trường hợp lỗi tải; backup/restore chưa triển khai. Không triển khai Phase 02 trong lượt này.
