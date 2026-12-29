# Định hướng dữ liệu

Đây là thiết kế dự kiến, chưa phải schema đã triển khai. Nội dung JSON được phân chia theo ngôn ngữ, chủ đề và loại, với ID ổn định.

IndexedDB dự kiến gồm `learningProgress`, `lessonProgress`, `reviewItems`, `reviewHistory`, `bookmarks`, `studySessions`, `exerciseAttempts`, `customContent`. Tiến độ gắn với language (`en` hoặc `zh`), content ID và content type; lưu trạng thái, số lần học, kết quả và thời điểm học/ôn. Xác định khóa và migration khi triển khai thực tế; không xóa dữ liệu khi nâng cấp schema.

LocalStorage dự kiến chứa ngôn ngữ giao diện, ngôn ngữ học, theme, trình độ, mục tiêu, tùy chọn phát âm và hiển thị. Backup/restore JSON sẽ bao gồm dữ liệu cá nhân và cài đặt, được thiết kế và xác thực ở phase 13.

## Schema đang chuẩn bị ở Phase 2

Database `lingua-hub`, version 1, khai báo bảng `learningProgress` với khóa `id` và chỉ mục duy nhất `[language+contentType+contentId]`. Các bảng khác chưa được tạo và sẽ được bổ sung theo tính năng. Khi thay đổi schema, thêm version/migration; không xóa database cũ. Chưa kiểm thử schema trên trình duyệt do dependency chưa cài được.

LocalStorage dùng khóa `lingua-hub.settings`, kiểm tra từng trường khi đọc và dùng mặc định nếu dữ liệu hỏng. Lỗi khi ghi được chuyển cho bên gọi để thông báo.

## Nội dung chủ đề ở Phase 4

Danh mục tĩnh nằm tại `src/content/en/topics.json` và `src/content/zh/topics.json`, được đọc qua `src/features/topics/catalog.ts`. Mỗi chủ đề có `id` ổn định với tiền tố ngôn ngữ, `language`, `level`, cùng `title`, `description` và danh sách mục tiêu `goals` dịch sang `vi`, `en`, `zh`. Lớp truy cập kiểm tra dữ liệu, tính duy nhất của ID và trình độ hợp lệ trước khi hiển thị. Khi bổ sung hoặc đổi nội dung, giữ nguyên ID của chủ đề đã phát hành.

Danh mục chỉ chứa thông tin chủ đề, không chứa tiến độ cá nhân. Nội dung bài học và từ vựng sẽ được triển khai ở các phase tiếp theo; không thay đổi schema IndexedDB trong phase này.

## Từ vựng ở Phase 5

Dữ liệu mẫu nằm trong `src/content/en/vocabulary.json` và `src/content/zh/vocabulary.json`. Mỗi mục có ID ổn định, ngôn ngữ học, ID chủ đề, từ, phiên âm và nghĩa theo ba ngôn ngữ giao diện. Lớp truy cập kiểm tra ID, chủ đề và các trường bắt buộc; giữ nguyên ID khi sửa nội dung để bảo toàn liên kết với tiến độ.

Khi người học đánh dấu đã học, ứng dụng ghi vào bảng `learningProgress` hiện có với `contentType` là `VOCABULARY`, trạng thái `COMPLETED`, tăng `studyCount` và cập nhật `lastStudiedAt`. Bản ghi `MASTERED` và các bộ đếm, lịch ôn đã có được giữ lại; mỗi lần ghi sử dụng transaction và chỉ mục kết hợp ngôn ngữ, loại nội dung và ID. Không thay đổi schema IndexedDB. Tính năng ôn tập và bài tập thuộc các phase sau.

## Cụm từ và mẫu câu ở Phase 6

Dữ liệu mẫu nằm trong `src/content/en/phrases.json` và `src/content/zh/phrases.json`. Mỗi mục có ID ổn định, ngôn ngữ, chủ đề, loại `CHUNK` hoặc `SENTENCE_PATTERN`, nội dung, phiên âm, nghĩa ba ngôn ngữ và ID từ vựng liên quan trong cùng chủ đề. Mẫu câu có thêm câu ví dụ hoàn chỉnh để đọc phát âm. Lớp truy cập xác thực dữ liệu và các liên kết trước khi hiển thị.

Tiến độ được ghi vào `learningProgress` theo khóa kết hợp ngôn ngữ, loại và ID nội dung; các loại `CHUNK` và `SENTENCE_PATTERN` đã được hỗ trợ bởi schema version 1. Ghi trong transaction, bảo toàn bản ghi và dữ liệu khác; không thay đổi schema. Giữ nguyên ID khi cập nhật nội dung đã phát hành.

## Ngữ pháp ở Phase 7

Các bài mẫu được lưu trong `src/content/en/grammar.json` và `src/content/zh/grammar.json`. Mỗi bài có ID ổn định, ngôn ngữ, chủ đề, tiêu đề và giải thích cho ba ngôn ngữ giao diện, các ví dụ kèm bản dịch, cùng ID mẫu câu liên quan. Lớp truy cập kiểm tra các trường và liên kết mẫu câu trong cùng ngôn ngữ, chủ đề trước khi hiển thị. Giữ nguyên ID khi chỉnh sửa nội dung đã phát hành.

Tiến độ dùng `learningProgress` với loại `GRAMMAR`, được ghi qua transaction dùng chỉ mục kết hợp có sẵn trong schema version 1. Không thay đổi schema hoặc dữ liệu học hiện có; ôn tập và bài tập thuộc các phase sau.

## Hội thoại ở Phase 8

Hội thoại mẫu được lưu tại `src/content/en/conversations.json` và `src/content/zh/conversations.json`. Mỗi mục có ID ổn định, ngôn ngữ, chủ đề, tiêu đề đa ngôn ngữ và danh sách lời thoại của hai vai A/B kèm bản dịch. Lớp truy cập xác thực ID, chủ đề và các lời thoại. Người học có thể chọn một vai để ẩn lời và tự mở lại từng dòng; đây là luyện tập tự đánh giá, không tự chấm câu trả lời.

IndexedDB version 2 bổ sung bảng `customConversations` (`id, [language+topicId]`), giữ nguyên bảng và dữ liệu version 1. Hội thoại tự tạo có tiêu đề, ngôn ngữ, chủ đề và lời thoại; không tự tạo bản dịch. Tiến độ dùng `learningProgress` với loại `CONVERSATION`. Khi người dùng xác nhận xóa hội thoại tự tạo, ứng dụng xóa hội thoại và tiến độ tương ứng trong cùng transaction. Cần kiểm thử migration và thao tác IndexedDB trên trình duyệt thực tế.

## Luyện nghe ở Phase 9

Danh mục bài nghe mẫu nằm tại `src/content/en/listening.json` và `src/content/zh/listening.json`, gồm ID ổn định, ngôn ngữ, chủ đề, tiêu đề, transcript và bản dịch. Âm thanh được đọc từ transcript bằng Web Speech API của thiết bị; tốc độ mới áp dụng khi phát lại. Người học có thể hiện hoặc ẩn transcript. Giữ nguyên ID đã phát hành để bảo toàn tiến độ.

IndexedDB version 3 bổ sung bảng `customListening` (`id, [language+topicId]`) và giữ các bảng ở version trước. Bài nghe tự nhập lưu tiêu đề và transcript, không tự tạo bản dịch. Tiến độ lưu trong `learningProgress` với loại `LISTENING`; khi xác nhận xóa bài tự tạo, bài và tiến độ tương ứng được xóa trong cùng transaction. Migration và thao tác IndexedDB cần được kiểm thử trên trình duyệt thực tế.

## Bài tập ở Phase 10

Bài tập được tạo từ từ vựng đã xác thực theo từng chủ đề: một câu chọn đáp án và một câu nhập từ. Câu hỏi hiển thị nghĩa theo ngôn ngữ giao diện; ID câu hỏi dựa trên ngôn ngữ học, chủ đề, loại câu hỏi và ID từ vựng, không đổi khi đổi ngôn ngữ giao diện. Chấm câu trả lời bằng cách chuẩn hóa Unicode, chữ hoa/thường và khoảng trắng rồi so khớp với đáp án mẫu. Các đáp án tương đương khác có thể không được nhận diện.

IndexedDB version 4 bổ sung `exerciseAttempts` với khóa `id` và các chỉ mục `[language+topicId]`, `[language+exerciseId]`, `attemptedAt`; mỗi lần gửi lưu câu trả lời, kết quả và thời điểm, không sửa các bảng cũ. Lịch sử đếm số lượt gửi và lượt đúng theo ngôn ngữ và chủ đề. Migration và ghi/đọc dữ liệu vẫn cần kiểm thử trên trình duyệt thực tế.

## Ôn tập và đánh dấu ở Phase 11

IndexedDB version 5 bổ sung `bookmarks`, `reviewItems`, `reviewHistory`; dữ liệu của các version trước được giữ nguyên. Đánh dấu và trạng thái ôn dùng khóa kết hợp ngôn ngữ, loại và ID nội dung. Khi tự đánh giá đã nhớ, lịch ôn tăng theo 1, 3, 7, 14 và tối đa 30 ngày; khi cần ôn lại, lịch trở về một ngày. Một transaction ghi trạng thái, lịch sử và `nextReviewAt` trong `learningProgress`. Nội dung đã học nhưng chưa có ngày ôn được xem là đến hạn, không cần di chuyển dữ liệu cũ.

Danh mục ôn bao gồm nội dung mẫu và hội thoại, bài nghe tự tạo. Khi xóa nội dung tự tạo, bookmark, trạng thái và lịch sử ôn tương ứng cũng được xóa trong transaction. Migration và các giao dịch cần kiểm thử trên trình duyệt thực tế.

## Lộ trình và tiến độ ở Phase 12

Lộ trình được tính từ danh mục chủ đề và nội dung mẫu, sắp theo trình độ; nội dung tự tạo và bài tập không nằm trong mẫu số. Nội dung được tính hoàn thành khi `learningProgress.status` là `COMPLETED` hoặc `MASTERED`, có cùng ngôn ngữ, loại và ID. Phần trăm chủ đề và tổng số được tính lại từ dữ liệu hiện có, không nhân bản hoặc sửa tiến độ cũ.

IndexedDB version 6 bổ sung `studyEvents` (`id, language, occurredAt`) và giữ nguyên các bảng cũ. Mỗi lần đánh dấu nội dung đã học, làm bài tập hoặc ôn tập ghi sự kiện cùng transaction với thay đổi tương ứng. Số ngày hoạt động và chuỗi ngày được tính theo ngày cục bộ của thiết bị, riêng cho mỗi ngôn ngữ. Để tận dụng dữ liệu trước version 6, ứng dụng cũng đọc ngày từ `lastStudiedAt`, lịch sử ôn và bài tập; `lastStudiedAt` chỉ giữ lần gần nhất nên lịch sử cũ có thể chưa đầy đủ. Không ước lượng thời lượng học. Migration và các giao dịch cần kiểm thử trên trình duyệt thực tế.
