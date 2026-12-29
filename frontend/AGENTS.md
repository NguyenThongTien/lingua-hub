# Hướng dẫn phát triển LinguaHub

- Đọc tài liệu trong `docs/` và giữ phạm vi phase được yêu cầu.
- Dự án frontend-first, local-first; không thêm backend, xác thực, quản lý user hoặc AI khi chưa được yêu cầu.
- Phân tách ngôn ngữ giao diện và ngôn ngữ học; bảo toàn tiến độ riêng của từng ngôn ngữ.
- Không lưu tiến độ vào JSON tĩnh; thiết kế migration IndexedDB để bảo toàn dữ liệu khi thay đổi schema.
- Dùng kiến trúc theo feature, chỉ tạo layer khi cần. Tách logic nghiệp vụ khỏi UI, tránh `any` tùy tiện.
- Đưa chuỗi giao diện vào hệ thống i18n khi triển khai i18n ở phase 2. Phase 1 chỉ có nội dung placeholder tập trung trong một đối tượng.
- Cài dependency khi cần và chạy lint, build sau các thay đổi phù hợp.
- Nội dung học tập tĩnh tách khỏi tiến độ cá nhân; giữ ID đã phát hành và liên kết tiến độ khi cập nhật dữ liệu.
- Ghi nguồn, phiên bản, giấy phép và attribution khi nhập dữ liệu; không tự tạo dữ liệu hoặc gán cấp độ để đạt chỉ tiêu. Nội dung sinh tự động cần có trạng thái kiểm duyệt rõ ràng.
- Lộ trình mở rộng nội dung nằm trong `docs/learning-content/`; chỉ triển khai phase được yêu cầu và cập nhật tiến độ theo kết quả thực tế.
