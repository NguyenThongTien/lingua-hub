# Phase 00 — Audit mở rộng nội dung

Ngày khảo sát: 2026-12-29. Phạm vi: đọc cấu hình, tài liệu, mã nguồn và dữ liệu trong repository; đếm JSON và chạy kiểm tra tự động. Không kiểm tra dữ liệu cá nhân trong trình duyệt, không đánh giá ngữ nghĩa từng bản dịch, không xác minh nguồn ngoài hay giấy phép qua Internet, không đo hiệu năng với dataset lớn.

## Kiến trúc hiện tại

React + TypeScript + Vite, tổ chức theo feature (`src/features`), hạ tầng dùng chung trong `src/core`. Dữ liệu mẫu nằm ở `src/content/{en,zh}/*.json`; từng feature có `catalog.ts` import JSON tĩnh, kiểm tra và lọc theo chủ đề. Một số repository xử lý IndexedDB; logic học và UI được tách ở nhiều feature. i18next quản lý giao diện vi/en/zh, còn ngôn ngữ học en/zh lưu riêng trong settings.

Dexie `src/core/database/database.ts` khai báo database `lingua-hub` version 1–6: `learningProgress`, `customConversations`, `customListening`, `exerciseAttempts`, `bookmarks`, `reviewItems`, `reviewHistory`, `studyEvents`. Cài đặt ở LocalStorage `lingua-hub.settings`. Tiến độ dùng chỉ mục duy nhất `[language+contentType+contentId]`; một số thao tác ghi nhiều bảng trong transaction. Các version khai báo bổ sung bảng; chưa xác minh nâng cấp trên trình duyệt với dữ liệu cũ.

Một số tài liệu `docs/PROJECT_OVERVIEW.md`, `docs/ARCHITECTURE.md`, `docs/DATA_SCHEMA.md` vẫn mô tả các phase trước hoặc thiết kế dự kiến; ưu tiên code khi xác định trạng thái thực tế. Roadmap gốc liệt kê backup/restore ở phase 13; chưa tìm thấy implementation backup/restore trong `src`.

## Chức năng tìm thấy trong mã

| Phần | Hiện trạng quan sát được |
| --- | --- |
| Chủ đề | Danh mục và lọc trình độ theo ngôn ngữ. |
| Từ vựng, cụm từ, mẫu câu, ngữ pháp | Catalog, kiểm tra trường và liên kết; học theo chủ đề, ghi tiến độ. |
| Hội thoại | Vai A/B, luyện theo vai và hội thoại tự nhập. |
| Nghe | Transcript, bản dịch, TTS và bài tự nhập. |
| Phát âm | Web Speech API, giọng và tốc độ tùy thiết bị; không phải bộ audio được kiểm duyệt. |
| Bài tập | Sinh từ từ vựng, câu chọn và nhập; đối chiếu đáp án chuẩn hóa có thể bỏ sót đáp án tương đương. |
| Ôn tập, bookmark, lộ trình | Có lịch ôn, dấu trang, thống kê và tính lộ trình theo danh mục; cần kiểm tra giao dịch thực tế trong browser. |
| Tìm kiếm | Có lọc trình độ chủ đề và lọc theo loại ở một số màn hình; chưa thấy tìm kiếm hợp nhất toàn kho. |
| i18n | Tài nguyên giao diện vi/en/zh; lựa chọn giao diện và ngôn ngữ học tách biệt. Chưa audit đầy đủ mọi chuỗi. |

Các mô tả dựa trên code và test, không phải xác nhận mọi luồng UI đã được kiểm thử thủ công.

## Inventory dữ liệu tĩnh

Đếm độ dài mảng từng file JSON, không tính dữ liệu người dùng, câu lồng trong bài hay bài tập được sinh. Mỗi file là một catalog; tổng không phải số từ độc lập theo nghĩa từ điển.

| Loại | English | Chinese | Tổng |
| --- | ---: | ---: | ---: |
| Chủ đề | 4 | 4 | 8 |
| Từ vựng | 12 | 12 | 24 |
| Cụm từ | 4 | 4 | 8 |
| Mẫu câu | 4 | 4 | 8 |
| Bài ngữ pháp | 4 | 4 | 8 |
| Hội thoại | 4 | 4 | 8 |
| Bài nghe | 4 | 4 | 8 |
| Tổng bản ghi học tập, không tính chủ đề | 32 | 32 | 64 |

Kiểm tra ID trùng trong từng file: không phát hiện. So sánh từ vựng `word` và cụm/mẫu câu `text` sau NFC, trim và lowercase trong từng file: không phát hiện trùng chính xác. Đây không phải kiểm tra trùng ngữ nghĩa, trùng chéo loại hoặc chất lượng dịch. Các catalog hiện là dữ liệu mẫu; không có provenance/giấy phép/trạng thái review ở schema catalog đã xem, nên không thể kết luận nguồn gốc hoặc trạng thái kiểm duyệt. Dữ liệu custom nằm trong trình duyệt nên không thể đếm từ repository.

## Schema và liên kết

- Topic: ID, language, level, title/description/goals đa ngôn ngữ. `HSK1` hiện không ghi phiên bản HSK.
- Vocabulary: ID, language, topicId, word, phonetic, meaning vi/en/zh. Không có trường riêng IPA/Pinyin, nguồn, từ loại, phiên bản HSK hay review.
- Phrase: ID, language, topicId, loại CHUNK/SENTENCE_PATTERN, text, phonetic, meaning, vocabularyIds, example tùy loại.
- Grammar: ID, language, topicId, title, explanation, examples và phraseIds.
- Conversation: ID, language, topicId, title và lines gồm vai, text, translation.
- Listening: ID, language, topicId, title, transcript và translation; audio do TTS thiết bị tạo.

Catalog xác thực nhiều trường, ID và liên kết cùng chủ đề; từ vựng và phrase yêu cầu phiên âm và bản dịch ba ngôn ngữ, điều này có thể từ chối nguồn thực tế thiếu trường. ID có tiền tố ngôn ngữ và được lưu trong JSON, nhưng tính ổn định qua các lần import chưa có cơ chế bảo đảm. Phrase phụ thuộc ID vocabulary; grammar phụ thuộc ID phrase. Tiến độ, bookmark, review và câu hỏi bài tập cũng phụ thuộc ID. Đổi hoặc xóa ID có thể làm mất liên kết; cần kiểm kê cả nội dung tự tạo và ID bài tập trước migration.

## Hạn chế và rủi ro mở rộng

1. Các catalog import tĩnh cả en và zh; build hiện xuất một JS chính, không chứng minh lazy loading theo ngôn ngữ/chủ đề. Chưa đo riêng dung lượng dữ liệu. Danh mục lớn có nguy cơ tăng tải ban đầu.
2. `getPhrases` duyệt tất cả chủ đề và gọi `getVocabulary`; `getGrammar` lại gọi `getPhrases` theo từng chủ đề. Review và learning path tập hợp danh mục theo chủ đề; `getLearningPath` tìm tiến độ bằng `some` cho từng mục. Việc xác thực và quét lặp có nguy cơ tăng chi phí; chưa benchmark 10.000 bản ghi.
3. Một `topicId` cho mỗi mục, trường bắt buộc cứng và không có provenance làm khó nhập nguồn đa nghĩa/thiếu dữ liệu. Không nên gán ngẫu nhiên nghĩa, cấp độ hoặc phiên âm. Nguồn và quyền phân phối từng dataset vẫn chưa được xác minh.
4. Các bản ghi listening có nội dung gần với nội dung khác; chưa kiểm tra trùng ngữ nghĩa. Việc tham chiếu thay cho nhân bản cần xem xét riêng để không phá tiến độ.
5. Không có backup/restore được nhận diện trong source; dữ liệu local có thể mất nếu dữ liệu trình duyệt bị xóa. Đây là rủi ro trước khi migration hoặc nhập dữ liệu lớn.
6. Test Node chủ yếu kiểm tra logic, catalog và speech mock; không chứng minh migration Dexie, giao dịch, voice thiết bị hay UI trên trình duyệt thực. Chưa kiểm thử các điều kiện offline hoặc quota.

## Định hướng và migration

Ưu tiên mở rộng catalog/validation hiện có theo từng lát cắt, duy trì API đang dùng nếu khả thi. Thiết kế metadata nguồn, giấy phép, trạng thái review và cấp độ có căn cứ; hỗ trợ trường thiếu theo nhu cầu thực tế. Chỉ thêm adapter/service thống nhất khi chứng minh giúp giảm phụ thuộc hoặc hỗ trợ tải từng phần; thử dynamic import/chunking và đo build, tìm kiếm, bộ nhớ trước khi chọn manifest hay index. Không giả định mọi dataset dùng được hoặc có nghĩa tiếng Việt.

Giữ nguyên ID và contentType cũ. Trước bất kỳ thay đổi ID/schema nào: lập mapping có thể kiểm tra, bảo toàn quan hệ phrase/grammar, bài tập, progress/bookmark/review và custom content; tạo fixture dữ liệu cũ, thử nâng cấp IndexedDB trên trình duyệt, rollback và xác minh theo từng ngôn ngữ. Không tăng version Dexie khi chỉ thay cách đọc JSON. Thiết kế backup/restore và xác thực riêng trước migration có rủi ro; hiện chưa có bằng chứng tính năng đó hoạt động. Thay đổi mẫu số lộ trình khi bổ sung nội dung cũng có thể làm giảm phần trăm hiển thị dù tiến độ cũ được giữ.

## Kế hoạch tiếp theo và dependencies

Xem [ROADMAP.md](ROADMAP.md). Phase 01 nên bắt đầu bằng kiểm thử browser và đo baseline, sau đó chọn thay đổi nhỏ nhất cho schema/truy cập nội dung; không nhập dataset lớn. Phase 02 chỉ hỗ trợ các định dạng cần cho nguồn đầu tiên đã xác minh; license, attribution, khả năng tải và tái phân phối là điều kiện tiên quyết. Các phase nội dung phải báo số lượng thực tế và dữ liệu thiếu/chưa review.

## Kiểm tra Phase 00

- `npm run lint`: đạt.
- `npm run build`: đạt, gồm `tsc -b`; Vite báo JS chính 460.22 kB, gzip 140.28 kB, CSS 16.32 kB, gzip 4.12 kB. Đây là kích thước build tổng, không phải phép đo mạng, thời gian tải hay hiệu năng trên thiết bị.
- `npm run test:core`: 39/39 đạt; Node cảnh báo localStorage không khả dụng do không cung cấp `--localstorage-file`. Test sử dụng môi trường Node, không thay thế browser test.
- Không chạy kiểm thử thủ công trên trình duyệt, migration IndexedDB thực tế, benchmark dataset lớn hoặc audit giấy phép bên ngoài.
