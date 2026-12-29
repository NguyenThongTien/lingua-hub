# LinguaHub

Website học tiếng Anh và tiếng Trung cá nhân, theo hướng frontend-first và local-first. Dự án hiện có nền tảng, cài đặt, dashboard, danh mục chủ đề, từ vựng, cụm từ, mẫu câu, ngữ pháp, hội thoại, luyện nghe, bài tập, ôn tập, đánh dấu và lộ trình học theo ngôn ngữ và trình độ.

## Yêu cầu

Node.js phiên bản tương thích với Vite trong `package.json` và npm.

## Chạy dự án

```bash
npm install
npm run dev
```

Mở địa chỉ do Vite hiển thị trong terminal.

```bash
npm run lint
npm run format:check
npm run build
npm run preview
```

Tài liệu phạm vi, kiến trúc, dữ liệu và roadmap ở thư mục [docs](docs/). Dữ liệu học tập và các tính năng nghiệp vụ sẽ được phát triển ở các phase sau.

## Kiểm thử core

Chạy `npm run test:core` với Node.js 22.18 trở lên để kiểm tra settings, speech, danh mục chủ đề, dữ liệu học và logic tiến độ. Kiểm thử này không thay thế kiểm tra IndexedDB, i18n và speech trong trình duyệt.

Cài dependency bằng `npm install` trước khi chạy ứng dụng.
