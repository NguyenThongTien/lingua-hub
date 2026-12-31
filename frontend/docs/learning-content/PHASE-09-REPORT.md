# Phase 09 — Chất lượng, hiệu năng và bảo trì

Trạng thái: **hoàn thành kiểm tra tự động, benchmark cục bộ và tài liệu bảo trì**.

## Rà soát chất lượng

- Tách truy vấn/lọc/xếp hạng thành `src/features/search/model.ts` để kiểm tra độc lập với React. Kết quả có giới hạn 100 mục và cờ `hasMore` chính xác; hỗ trợ nhiều token, chuẩn hóa Unicode, lọc theo loại và trình độ.
- Test search index xác nhận đủ 28.708 bản ghi, type/ID/chủ đề/trình độ hợp lệ và mỗi kết quả có đích trong topic index. Test model xác nhận tìm theo bản dịch và hành vi giới hạn kết quả.
- Smoke test đã phát hiện title chỉ có tiếng Anh bị hiển thị thành ID khi giao diện dùng tiếng Việt; sửa fallback lấy title từ ngôn ngữ có sẵn và thêm assertion ngăn regression.
- Rà lại Phase 07: kiểm tra callback playback của TTS, timer, thanh tiến trình và các nút điều khiển. Thanh theo `onboundary` nếu trình duyệt cung cấp; fallback dùng thời gian ước tính.
- Sửa race khi dừng/thay utterance: callback lỗi/kết thúc muộn từ giọng cũ không còn ghi đè trạng thái playback mới; test hồi quy mô phỏng callback lỗi sau khi dừng.
- Giữ nguyên mô hình progress IndexedDB và ID nội dung; không thêm migration hoặc thay schema tiến độ.

## Benchmark cục bộ

Chạy `npm run data:benchmark-search` trên Node v26.5.0, Darwin arm64. Mỗi truy vấn chạy 25 lần; thời gian query là median/p95 trong process sau khi parse index. File đọc từ local cache, nên số liệu này không đại diện tải mạng hoặc điện thoại.

| Ngôn ngữ |    Mục |        JSON |        Gzip | Parse JSON |       Query median / p95 |
| -------- | -----: | ----------: | ----------: | ---------: | -----------------------: |
| English  |  7.423 | 2.334.158 B |   430.390 B |    4,62 ms | 0,20–0,35 / 0,26–0,55 ms |
| Chinese  | 21.285 | 9.244.648 B | 2.170.386 B |   20,41 ms | 0,49–2,20 / 0,72–2,37 ms |

Index được lấy theo ngôn ngữ và chỉ fetch khi mở trang Tìm kiếm. Các lần query lọc toàn bộ entries rồi xếp hạng matches; benchmark cho thấy p95 tối đa 2,37 ms trên máy đo với các query thường gặp. Index Trung văn vẫn khoảng 2,17 MB gzip; cần đo thiết bị/mạng thật trước khi cân nhắc chia nhỏ index hoặc tạo Web Worker.

## Kiểm tra và giới hạn

- `npm run test:core`: **88/88** đạt.
- `npm run lint`, `npm run data:validate`, kiểm tra index không stale, `npm run build`, `git diff --check` và Prettier đạt.
- Build vẫn cảnh báo chunk catalog tiếng Trung hiện có lớn hơn 500 kB. Search index được phục vụ dạng static JSON, không nằm trong JavaScript bundle ban đầu.
- Smoke test headless Chrome qua loopback đã xác nhận tìm/mở đúng mục English và Chinese, lọc level/type, phát TTS hai ngôn ngữ, cập nhật progress, pause/resume/stop; không có runtime errors. Chưa đo tải qua mạng chậm/thiết bị di động và chưa đánh giá nghe chủ quan.
- Nội dung mới ở các phase trước vẫn chờ biên tập theo metadata; QA cấu trúc không thay thế review ngôn ngữ.

## Tài liệu bảo trì

Quy trình cập nhật catalog, rebuild index, kiểm tra dữ liệu, giữ ID và test giao diện nằm trong [MAINTENANCE.md](MAINTENANCE.md).

## Smoke test trình duyệt bổ sung — 2026-12-31

- Chrome headless: tìm “giấy” ra mục English `paper`, mở chi tiết thấy nghĩa Việt; tìm tiếng Trung `聪明`, mở chi tiết thấy “thông minh”.
- Đánh dấu từ đã học và xác nhận số lần học được lưu, bài nghe mở đúng bài và thanh tiến trình có phạm vi theo transcript.
- Giả lập callback của Speech Synthesis để kiểm tra chuyển trạng thái phát / tạm dừng / tiếp tục / dừng. Chrome headless không có giọng đọc khả dụng nên lượt này không xác nhận âm thanh phát ra thực tế; API báo lỗi phát giọng như thiết kế.
- Khung 390 × 844 không bị tràn ngang; không phát hiện exception JavaScript.
