# Bảo trì dữ liệu học tập

## Cập nhật catalog

1. Sửa catalog trong `src/content/{en,zh}/`; giữ ID đã phát hành và kiểm tra mọi liên kết đến từ vựng, cụm từ, hội thoại và tiến độ.
2. Khi catalog nguồn thay đổi, chạy `npm run data:build` để cập nhật manifest, topic index và search index. Lệnh này chỉ dựng dữ liệu tĩnh; không sửa IndexedDB.
3. Chạy `npm run data:validate`, `npm run test:core`, `npm run lint` và `npm run build`.
4. Chạy `npm run data:benchmark-search` khi thay schema/index tìm kiếm hoặc thay đổi logic lọc. Kết quả đo cục bộ không thay thế đo mạng hoặc thiết bị di động.

## Dữ liệu và review

- Ghi nguồn, phiên bản, giấy phép và attribution trong metadata khi nhập dữ liệu. Không tự suy ra trường thiếu và không đánh dấu nội dung generated là `reviewed` khi chưa có duyệt biên tập.
- Giữ ổn định `id`, `language`, `contentType` và quan hệ nguồn. Thay ID có thể làm đứt tiến độ, bookmark và liên kết nội dung.
- Tiến độ người học thuộc IndexedDB, tách khỏi catalog JSON. Thay đổi schema tiến độ cần migration riêng cùng fixture dữ liệu cũ và kiểm thử trình duyệt.
- Search index trong `public/search-index/` là artifact sinh từ catalog. Không sửa tay; `npm run content:search-index` kiểm tra độ mới và `npm run data:build` sinh lại.

## Kiểm tra giao diện

Sau thay đổi UI, smoke test các luồng: mở Tìm kiếm, tìm theo nghĩa dịch, lọc loại/trình độ, mở đúng mục học; mở bài nghe, phát/tạm dừng/tiếp tục/dừng và kiểm tra tiến trình. Kiểm tra thêm ở cả hai ngôn ngữ học và giao diện. TTS phụ thuộc callback và giọng có trên thiết bị.
