# Phase 06 — Hội thoại theo tình huống

Trạng thái: **hoàn thành triển khai và kiểm thử**. Nội dung mới do dự án biên soạn, không nhập hội thoại có bản quyền từ nguồn ngoài và không thêm AI runtime. Các bản ghi mới mang `origin: generated` và `reviewStatus: pending`; nhãn này được hiển thị trong danh sách và chi tiết để người học biết chúng còn chờ biên tập.

## Phạm vi đã hoàn thành

- Mở rộng từ 8 lên 39 hội thoại dựng sẵn: 21 tiếng Anh và 18 tiếng Trung. Thư viện tổ chức trực tiếp theo nhóm tình huống; các nhóm hiện có gồm Chào hỏi, Gia đình, Ăn uống, Du lịch, Sức khỏe, Nhà ở, Công việc, Học tập và Cộng đồng.
- Thêm 31 hội thoại, mỗi hội thoại có 8 lượt A/B, nội dung và bản dịch Việt–Anh–Trung. Tình huống gồm trao đổi ngôn ngữ, kết nối tại hội nghị, chăm sóc gia đình, gọi món, xử lý sự cố du lịch, khám bệnh, sửa chữa nhà ở, phối hợp dự án, phỏng vấn, nghiên cứu và hoạt động cộng đồng.
- Hội thoại tiếng Anh phủ CEFR A1–C2; hội thoại tiếng Trung phủ HSK 3.0 cấp 1–6. Cấp độ từng hội thoại được lưu trong metadata và dùng để lọc thư viện.
- Giữ cách luyện vai A/B, phát âm, lưu tiến độ và hội thoại tự tạo hiện có. Hội thoại mới dùng ID ổn định riêng; learning path tính thêm chúng vào tổng số mục của chủ đề.
- Trang Hội thoại mở thẳng thư viện, nhóm theo tình huống, có bộ lọc cấp độ và nhãn CEFR/HSK ngay trên từng thẻ; chọn thẻ để mở trực tiếp tình huống. Dữ liệu hội thoại được tải riêng, không kéo toàn bộ catalog từ vựng theo.
- Trạng thái chờ biên tập hiển thị bằng nhãn Việt/Anh/Trung ở thư viện và màn hình chi tiết.

## Kiểm tra

- `npm run test:core`: 85/85 test đạt, gồm kiểm tra thư viện tải riêng catalog hội thoại, 31 hội thoại mới, số lượt, bản dịch đủ ba ngôn ngữ, nhóm tình huống, phủ cấp độ và trạng thái review.
- `npm run lint`, `npm run data:validate`, `npm run build` và `git diff --check` đều đạt.
- Build có cảnh báo chunk tiếng Trung trên 500 kB; đây là cảnh báo kích thước bundle đã tồn tại trước Phase 06.
- Browser smoke test trên headless Chrome xác nhận thư viện nhóm chủ đề, mở trực tiếp một hội thoại, quay lại thư viện, đổi ngôn ngữ và không có lỗi runtime.

Các bản dịch là bản tham khảo do dự án biên soạn và vẫn chờ người biên tập duyệt; không coi nhãn pending là reviewed.
