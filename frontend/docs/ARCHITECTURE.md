# Kiến trúc

React + TypeScript + Vite, Tailwind CSS; phát triển theo feature với phân tách trách nhiệm vừa đủ. `src/core` dành cho hạ tầng dùng chung, `src/shared` cho thành phần dùng lại, `src/features` cho nghiệp vụ, `src/routes` cho điều hướng và `src/store` cho trạng thái chia sẻ. Chỉ thêm file và layer khi thực sự sử dụng; repository interface khi phù hợp.

Nội dung tĩnh JSON sẽ đi qua lớp truy cập nội dung; dữ liệu cá nhân dự kiến lưu IndexedDB qua Dexie, cài đặt qua LocalStorage. Business logic không phụ thuộc trực tiếp vào UI. i18n, speech, lưu trữ và navigation sẽ được bổ sung ở các phase tương ứng.

Frontend là hệ thống duy nhất hiện tại; không có backend hoặc module AI placeholder. Dữ liệu local không tự đồng bộ giữa thiết bị.
