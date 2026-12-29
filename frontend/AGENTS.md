# Hướng dẫn phát triển LinguaHub

- Đọc tài liệu trong `docs/` và giữ phạm vi phase được yêu cầu.
- Dự án frontend-first, local-first; không thêm backend, xác thực, quản lý user hoặc AI khi chưa được yêu cầu.
- Phân tách ngôn ngữ giao diện và ngôn ngữ học; bảo toàn tiến độ riêng của từng ngôn ngữ.
- Không lưu tiến độ vào JSON tĩnh; thiết kế migration IndexedDB để bảo toàn dữ liệu khi thay đổi schema.
- Dùng kiến trúc theo feature, chỉ tạo layer khi cần. Tách logic nghiệp vụ khỏi UI, tránh `any` tùy tiện.
- Đưa chuỗi giao diện vào hệ thống i18n khi triển khai i18n ở phase 2. Phase 1 chỉ có nội dung placeholder tập trung trong một đối tượng.
- Cài dependency khi cần và chạy lint, build sau các thay đổi phù hợp.
