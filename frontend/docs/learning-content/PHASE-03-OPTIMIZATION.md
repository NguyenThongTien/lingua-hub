# Phase 03 — Tối ưu lộ trình và ôn tập

## Thay đổi

- Tạo `src/content/index/{en,zh}.json` từ nội dung tĩnh khi chạy `npm run data:build`/`content:manifest`. Chỉ mục chỉ chứa ID và loại nội dung theo chủ đề; không chứa tiến độ cá nhân. Mỗi lần build, ứng dụng kiểm tra manifest và chỉ mục còn khớp dữ liệu, từ chối build nếu cũ.
- Lộ trình dùng chỉ mục và tiến độ IndexedDB để tính tổng, số đã hoàn thành và phần trăm. Không cần tải nghĩa, IPA, ví dụ hoặc JSON bài học để tính các số này. Test đối chiếu chỉ mục với catalog cho từng chủ đề và cả hai ngôn ngữ.
- Ôn tập mặc định chọn chủ đề chứa mục đến hạn; tab đánh dấu chọn chủ đề chứa bookmark, bao gồm hội thoại/bài nghe tự tạo. Sau đó chỉ tải dữ liệu của các chủ đề đó và lọc theo ID. Tab tất cả vẫn tải toàn bộ nội dung ngôn ngữ; cần thiết cho cách hiển thị hiện tại. Nhãn nội dung chờ kiểm duyệt cũng hiển thị trong ôn tập.
- Không đổi ID, bản ghi học tập, schema Dexie hoặc nội dung từ vựng. Manifest và chỉ mục được tạo từ cùng dữ liệu; khi ghi, công cụ chuẩn bị file tạm và khôi phục file đã thay nếu gặp lỗi.

## Kiểm tra

- `npm run lint`, `npm run data:typecheck`, `npm run data:validate`, `npm run build`, `npm run test:core`: đạt; 60/60 test core đạt.
- Test so sánh ID/type của chỉ mục với catalog cho mọi chủ đề; kiểm tra lọc mục đến hạn, bookmark và nội dung tự tạo, dữ liệu sai/trùng trong chỉ mục, lộ trình không cần nạp vocabulary và phát hiện chỉ mục cũ.
- Chrome headless, profile thử riêng: mở lộ trình tiếng Anh chỉ tải manifest, `en/topics.json` và `index/en.json`, không tải chunk NGSL. Một mục ôn đến hạn ở `en-greetings` chỉ tải file liên quan topic đó; tab tất cả tải NGSL và hiển thị tối đa 30 thẻ. Hai bản ghi tiến độ thử Anh/Trung vẫn có `studyCount` 7.
- Thử thêm một mục NGSL đến hạn: nhãn pending hiển thị, chunk NGSL-GR không tải. Tab bookmark hiển thị hội thoại tự tạo đúng topic. Các phép thử là smoke test, không bao phủ mọi thiết bị hoặc mọi tổ hợp dữ liệu.
- Chỉ mục tiếng Anh hiện khoảng 275.050 byte JSON (79.154 byte gzip đo bằng Node); con số này khác kích thước file JS production và không phải phép đo tốc độ mạng.

## Giới hạn

- Nếu một mục cần ôn nằm trong topic NGSL, hiện vẫn tải **mọi chunk của topic đó**, không chỉ chunk chứa mục. Tab tất cả tải cả kho ngôn ngữ. Cần chỉ mục theo file/ID hoặc phân trang nguồn nếu dữ liệu lớn hơn; tránh tuyên bố đã tối ưu triệt để.
- 5.040 mục tiếng Anh mới vẫn chờ kiểm duyệt; không tự gán CEFR hoặc sửa nghĩa/IPA. Số mục còn thiếu, giấy phép và nguồn xem [PHASE-03-REPORT.md](PHASE-03-REPORT.md).
- Chưa benchmark production trên mạng chậm, thiết bị yếu hoặc 10.000+ bản ghi thực tế. Backup/restore và cơ chế cập nhật dataset bảo toàn ID vẫn chưa hoàn chỉnh như các báo cáo trước đã nêu.
