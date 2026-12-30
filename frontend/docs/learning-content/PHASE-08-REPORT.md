# Phase 08 — Tìm kiếm, lọc và khám phá

Trạng thái: **hoàn thành triển khai và kiểm thử tự động**.

## Phạm vi

- Thêm trang Tìm kiếm, truy vấn theo nội dung gốc, nghĩa/bản dịch Việt–Anh–Trung, phiên âm và ví dụ. Bộ lọc loại nội dung gồm từ vựng, cụm từ, mẫu câu, ngữ pháp, hội thoại và bài nghe; bộ lọc trình độ dùng CEFR/HSK của dữ liệu.
- Kết quả có nhãn loại, trình độ, chủ đề và phần xem trước. Chọn kết quả mở thẳng đúng mục trong màn hình học hiện có.
- Chỉ mục tìm kiếm được dựng từ catalog tĩnh; giữ ID và quan hệ nguồn. Không ghi hoặc thay đổi dữ liệu/tiến độ IndexedDB.
- Chỉ mục từng ngôn ngữ được tải riêng khi người học mở trang Tìm kiếm. Các catalog học tập tiếp tục được tải theo scope/chủ đề hiện có.
- `scripts/content/search-index.mjs` kiểm tra tính mới của index ở build. `npm run data:build` cập nhật manifest và search index sau khi dữ liệu nguồn thay đổi.

## Đo lường và kiểm tra

- Index bao phủ **7.423 mục tiếng Anh** và **21.285 mục tiếng Trung**, tổng cộng 28.708 mục.
- Kích thước JSON: English 2,33 MB (430.390 byte gzip); Chinese 9,24 MB (2.170.386 byte gzip). Đây là kích thước file index, không phải thời gian tải; chỉ một ngôn ngữ được yêu cầu trên mỗi phiên tìm kiếm.
- Trước khi chuyển index thành static JSON fetch-on-demand, Vite đã tạo chunk JavaScript 8,69 MB cho index tiếng Trung. Sau thay đổi, index được phục vụ như asset JSON; không nằm trong chunk JS ban đầu. Build vẫn báo chunk dữ liệu tiếng Trung hiện có lớn hơn 500 kB.
- `npm run test:core`: 88/88 đạt sau rà soát Phase 9, gồm coverage khớp số mục manifest, topic index target, đủ loại nội dung, ID/chủ đề/trình độ, tìm theo chữ gốc/nghĩa dịch, lọc và giới hạn kết quả.
- `npm run lint`, `npm run build`, kiểm tra index không stale và `git diff --check` đạt.
- Smoke test Chrome local: tìm “hello”, lọc vocabulary và mở đúng từ trong dialog; chuyển sang tiếng Trung, tìm “thực hiện”, lọc HSK5/vocabulary và mở đúng mục HSK.
- Benchmark cục bộ và giới hạn thiết bị/mạng được ghi trong [PHASE-09-REPORT.md](PHASE-09-REPORT.md). Tìm kiếm giới hạn 100 kết quả đầu; có thể thu hẹp bằng loại nội dung/trình độ.
- Giới hạn: chưa benchmark thời gian tải qua mạng chậm hoặc hiệu năng thiết bị di động.
