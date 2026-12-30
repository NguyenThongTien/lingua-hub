# Phase 07 — Nghe, tái sử dụng nội dung và TTS

Trạng thái: **hoàn thành triển khai; đã kiểm thử dữ liệu, điều khiển playback và build**. Không tải, lưu hoặc phân phối audio ghi âm. Playback dùng Web Speech API với giọng có sẵn trên thiết bị và tốc độ đọc cấu hình được.

## Phạm vi đã hoàn thành

- Mở rộng từ 8 lên 39 bài nghe dựng sẵn: 21 tiếng Anh và 18 tiếng Trung. Thêm 31 bài nghe bằng cách tái sử dụng chính xác 31 hội thoại Phase 06.
- Transcript giữ nguyên thứ tự lời A/B theo dòng; bản dịch Việt–Anh–Trung được ghép từ đúng các dòng nguồn. `sourceConversationId` giữ liên kết ổn định về hội thoại gốc; catalog xác thực liên kết theo chủ đề.
- Giữ metadata cấp độ CEFR/HSK và trạng thái `pending` từ hội thoại. Thư viện nghe mở trực tiếp, nhóm theo tình huống, lọc cấp độ, cho biết bài nào dùng lại hội thoại và còn chờ biên tập.
- `scripts/content/prepare_listening_from_conversations.py` mặc định dry-run; chạy `npm run content:listening-from-conversations -- --apply` để thêm các bài còn thiếu. Script không ghi đè ID cũ và an toàn khi chạy lại.
- Chỉ mục tải catalog nghe cùng các hội thoại liên quan, không tải catalog từ vựng. Không có audio ngoài nên không phát sinh giấy phép bản ghi âm cần xác minh.
- Rà soát lại UI playback sau phản hồi: thêm trạng thái sẵn sàng/đang phát/tạm dừng/hoàn tất, nút điều khiển bật đúng trạng thái, thanh tiến trình và thời gian đã nghe so với thời lượng ước tính.

## Kiểm tra và giới hạn

- `npm run test:core`: 88/88 test đạt ở lần rà soát Phase 9. Có kiểm tra nguồn hội thoại, từng dòng transcript/bản dịch, cấp độ, trạng thái review, callback trạng thái/tiến trình TTS mock và callback muộn sau khi dừng.
- `npm run lint`, `npm run data:validate`, `npm run build`, `git diff --check` và kiểm tra Prettier đều đạt.
- Dry-run sau khi apply báo 0 mục còn thiếu, xác nhận script không nhân bản bài nghe.
- Smoke test trên Chrome local xác nhận bài nghe tiếng Anh và tiếng Trung phát, thanh tiến trình tăng theo callback, pause/resume giữ trạng thái và stop đưa tiến trình về 0. Không có lỗi runtime trong lượt test.
- Web Speech API đã chạy với voice hệ thống/trình duyệt thật trong Chrome; chưa có đánh giá nghe chủ quan về độ tự nhiên/chính xác phát âm. Kết quả không đại diện cho thiết bị khác.
- Tiến trình theo `onboundary` khi trình duyệt phát callback; nếu không có callback, thanh dùng ước tính theo thời gian. Web Speech API không cung cấp tổng thời lượng chính xác.
- Speech controller bỏ qua callback muộn của utterance đã bị dừng/thay thế để trạng thái UI không bị đổi ngược sau thao tác Dừng.
- Build có cảnh báo chunk tiếng Trung trên 500 kB.

Nội dung Phase 06/07 mới vẫn mang trạng thái `pending` để tiếp tục biên tập; không đánh dấu chúng là đã duyệt.
