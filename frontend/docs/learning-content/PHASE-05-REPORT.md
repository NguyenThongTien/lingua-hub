# Phase 05 — Mẫu câu và ngữ pháp

Trạng thái: **hoàn thành triển khai Phase 05**. Nội dung, bản dịch tham khảo, liên kết nguồn, giao diện chi tiết và kiểm tra tự động đã được tích hợp. Bản dịch sinh bằng máy vẫn giữ trạng thái `pending` để tiếp tục biên tập; trạng thái này không bị coi nhầm là đã duyệt.

## Dữ liệu đã tích hợp

- 173 nhóm ngữ pháp gồm 1.027 cặp câu sai/câu đúng và giải thích theo cấp A1–C2, từ [EnglishCue — English grammar mistakes by CEFR level](https://englishcue.app/datasets/english-grammar-mistakes-by-cefr-level), CC BY 4.0. Giữ từng câu sai, câu đúng và lời giải thích cùng nhau; không coi câu sai là mẫu đúng. Nhóm được tạo từ level và URL bài học nguồn. Các chủ đề và cấp độ do nguồn công bố, không phải phân loại tự suy diễn.
- 429 collocation thông dụng từ [EnglishCue — English collocations](https://englishcue.app/datasets/english-collocations), CC BY 4.0. Giữ nguyên level CEFR nguồn, nghĩa, ví dụ, attribution và ID ổn định; đây là cụm từ (`CHUNK`), không gán nhầm thành mẫu câu cấu trúc (`SENTENCE_PATTERN`).
- Thêm 689 collocation học thuật duy nhất từ [ColloCaid Sample Data](https://doi.org/10.6084/m9.figshare.13028207.v2), CC BY 4.0; hai hàng lặp ID trong file nguồn được bỏ. Có 198 mục giữ đủ ba ví dụ gốc (594 câu). Nguồn không có định nghĩa riêng cho phần lớn mục và không gán cấp CEFR, nên định nghĩa không được tự tạo. Theo yêu cầu giao diện, các cụm được đưa vào topic trình độ A1–B2 dựa trên CEFR của base lemma trong [LexiCore-5000](https://github.com/X-Trivle/LexiCore), CC BY 4.0; `evaluate` và `summarise` dùng ước tính B2 vì không có trong wordlist. Đây là cấp độ ước tính cho từ gốc, không phải CEFR phrase-level do ColloCaid công bố, và đang chờ duyệt. Phân bổ: A1 158, A2 130, B1 360, B2 41; nguồn này không bổ sung C1/C2. Tổng cộng có 1.118 cụm từ tiếng Anh.
- Các bản dịch Việt cho 689 cụm từ và 594 ví dụ ColloCaid được sinh ngoại tuyến, chờ biên tập. Phần học tiếng Anh chỉ hiển thị tiếng Anh và tiếng Việt; không hiển thị các bản dịch tiếng Trung. 491 mục ColloCaid không có ví dụ trong file nguồn, và định nghĩa riêng không được bịa thêm. Nguồn/giấy phép được lưu theo từng mục; không dùng audio nguồn.

## Bảo trì và giới hạn

Parser giữ xác thực nghiêm ngặt dữ liệu cũ; với bản ghi có metadata nguồn cho phép trường dịch, phiên âm và liên kết không có sẵn. Liên kết khi được khai báo vẫn được xác thực; không thay đổi ID hay IndexedDB. Các script `prepare_englishcue_grammar.py` và `prepare_englishcue_collocations.py` mặc định dry-run, từ chối ghi đè các chunk đã phát hành. Thay đổi nguồn sau phát hành vẫn cần phương án bảo toàn ID/tiến độ; chưa có cơ chế cập nhật tự động.

Các file nguồn lấy ngày 2026-12-30: grammar JSON SHA-256 `42a626fd3eeea6f4332a86e93a779d7312312d8d6c0d211d3df182e629d6597c`; EnglishCue collocations JSON SHA-256 `acefc6b02722563120739e9075d0f854c934662fc7e74290d55fcadb2d6770d3`; ColloCaid ZIP SHA-256 `9c9689ab83653f76765979107423e193ebb281739ec47a1f7e1cf211bd42d880`. License CC BY 4.0 được ghi nhận trong [NLM Dataset Catalog](https://datasetcatalog.nlm.nih.gov/dataset?q=0002832787). Các bản dịch mới vẫn chờ duyệt ngôn ngữ; không coi Phase 05 đã hoàn tất.

## Mở rộng câu ví dụ và ngữ pháp Trung

- Bổ sung 1.026 câu ví dụ tiếng Anh lấy từ câu đúng của bộ EnglishCue (một bản ghi trùng chính xác được loại). Phần ghi nghĩa là lời giải thích bằng tiếng Anh, không phải bản dịch. Đây là câu ví dụ nguyên vẹn, không khẳng định mỗi câu là một khuôn mẫu có biến số.
- Bổ sung 4.354 câu ví dụ tiếng Trung và bản dịch tiếng Anh giữ theo từng câu; 386 mục ngữ pháp có ví dụ, trong đó có liên kết tới tối đa ba câu cùng cấp được gắn mã ngữ pháp bởi nguồn. Nguồn [HSK Sentences Audio](https://github.com/no7z/hsk-sentences-audio), CC BY-SA 4.0, theo chuẩn năng lực GF0025-2021; phiên bản này khác đề cương thi 2025. Không nhập audio. Dữ liệu mới gắn với sáu topic HSK hiện tại để người học tìm thấy, nhưng metadata và ghi chú vẫn xác định rõ nguồn 2021.
- Nguồn liệt kê 413 điểm ngữ pháp; 27 điểm chưa có ví dụ cùng cấp hoặc ví dụ trong registry được để lại thay vì tự tạo câu. Sidecar hiện đã có bản dịch Việt tham khảo cho các trường văn bản; toàn bộ vẫn `pending` để chờ duyệt. Bản dịch tiếng Anh và phiên âm nguồn chưa được kiểm duyệt độc lập tại dự án.
- Màn hình mẫu câu và ngữ pháp hiển thị tối đa 60 mục ban đầu và có nút xem thêm. Link nguồn và giấy phép được hiển thị theo từng bản ghi. `scripts/content/prepare_phase05_sentences.py` mặc định dry-run, từ chối ghi đè; liên kết ngữ pháp được giới hạn trong cùng topic HSK, có thể có ít hơn ba ví dụ.

SHA-256 nguồn câu Trung: `ea92e71cedf553daf49c2b362e90eb564b8cf171e3859c662ff75940ad3d3289`; registry ngữ pháp: `088c3847d5e6ce0a47b56162c102eaa87e9f49d2ac3ae5fda531fd050067aa52`; nhãn tiếng Anh: `68341134a8219ac3ed53bea4d5749743283ca4492526d652814cea98d74c30c5`. Nội dung và bản dịch mới còn chờ kiểm duyệt; đã smoke-test luồng giao diện chính trên trình duyệt, chưa benchmark thiết bị yếu.

## Bản dịch tiếng Việt tham khảo

Các câu mẫu được bổ sung bản dịch riêng theo đúng câu nguồn trong `src/content/phase05-vi-reference.json`; không sửa ID hoặc tự ghép các câu gần giống. Hiện có 10 câu tiếng Anh khớp trực tiếp với bản dịch tiếng Việt trong [Tatoeba qua ManyThings](https://www.manythings.org/anki/), CC BY 2.0 France; attribution và ID người đóng góp hiển thị cùng bản dịch. Thêm 20 bản dịch câu Trung và phần giải thích Việt cho 10 mục ngữ pháp Anh/Trung được hỗ trợ tạo, gắn nhãn chờ kiểm duyệt. Các bản dịch đã biên tập này được ưu tiên hơn nội dung máy.

## Bổ sung hiển thị Việt–Anh–Trung

Giao diện hiển thị các ngôn ngữ hiện có của nghĩa và ví dụ, bao gồm tiếng Trung không phụ thuộc ngôn ngữ giao diện; đánh dấu phần thiếu và tách lời giải thích khỏi bản dịch câu. File tham khảo hiện có 75 chuỗi với bản Việt (65 chuỗi do AI hỗ trợ và 10 chuỗi từ Tatoeba); trong đó 55 chuỗi tiếng Anh có thêm bản Trung, và 14 câu tiếng Anh có giải thích Việt/Trung. Có 20 câu tiếng Trung kèm nghĩa Việt và nghĩa Anh từ nguồn. Bản dịch tự động đang chờ kiểm duyệt. Các câu và ngữ pháp còn lại đã được dịch ngoại tuyến vào sidecar theo ID ổn định; không có dịch tự động runtime.

## Duyệt mẫu câu theo chủ đề

Bộ lọc chủ đề câu dùng nhãn có sẵn trong các bản dữ liệu EnglishCue và HSK Sentences Audio, thông qua `src/content/phrase-topics.json`, khóa theo ID câu. Chỉ mục bao gồm 1.026 câu Anh và 4.354 câu Trung. `scripts/content/prepare_phrase_topics.py` tạo lại chỉ mục từ hai file nguồn đã ghi hash ở trên, mặc định dry-run. Màn hình hiển thị thẻ gọn, tìm kiếm, lọc, phân trang 60 mục và popup chi tiết; nguồn, trạng thái, bản dịch và tiến độ vẫn theo ID gốc.

Các cụm EnglishCue được phân loại theo 89 nhóm nghĩa `group` có sẵn trong nguồn `src/content/sources/englishcue-collocations.json`. Các cụm ColloCaid được phân loại theo 7 kiểu quan hệ cú pháp có sẵn trong workbook. Tổng cộng có 96 nhóm hiển thị với tên tiếng Việt; 1.118/1.118 collocation có ít nhất một nhãn. `scripts/content/prepare_collocation_topics.py` tái tạo chỉ mục từ hai nguồn; chạy `npm run data:collocation-topics -- --apply` để ghi chỉ mục. Cấp độ ColloCaid được gắn riêng với provenance ước tính trong metadata và vẫn chờ duyệt.

## Bổ sung bản dịch và giải thích A1

Đã bổ sung thêm 30 câu ví dụ tiếng Anh với nghĩa Việt, Trung và giải thích Việt/Trung, 30 câu ví dụ tiếng Trung với nghĩa Việt, cùng 30 giải thích ngữ pháp A1 bằng tiếng Việt (15 mục tiếng Anh có thêm giải thích tiếng Trung). Các bản dịch và giải thích này do AI hỗ trợ tạo, đánh dấu `pending`; không đổi câu gốc, ID hoặc tiến độ. Trong nội dung nguồn và bản tham khảo được biên tập có 59 câu tiếng Anh và 54 câu tiếng Trung; ngoài ra sidecar ngoại tuyến đã bổ sung bản dịch tham khảo cho toàn bộ 6.498 câu/cụm. Bản dịch máy vẫn cần tiếp tục kiểm duyệt ngôn ngữ.

## Màn hình chi tiết mẫu câu và ngữ pháp

Danh sách mẫu câu và ngữ pháp có dạng thẻ gọn, lọc/tìm kiếm và phân trang. Chọn một mục mở màn hình chi tiết trong ứng dụng; quay lại giữ bộ lọc và trang hiện tại. Không thay đổi ID hay cơ chế ghi tiến độ. Chi tiết mẫu câu hiển thị bản dịch, nguồn, liên kết ngữ pháp có sẵn và câu sai/giải thích nếu nguồn cung cấp; không suy đoán cấu trúc cho câu chưa có dữ liệu.

Màn hình chi tiết ngữ pháp tách phần “Cách dùng” khỏi “Ngữ cảnh sử dụng”: quy tắc cụ thể được gom từ lời giải thích gắn với từng ví dụ nguồn, còn phần ngữ cảnh hiển thị câu hoàn chỉnh, bản dịch và lỗi/cách sửa khi dữ liệu nguồn có. Chi tiết mẫu câu có tiêu đề “Cách dùng mẫu câu” cho phần nghĩa và liên kết ngữ pháp, cùng mục ngữ cảnh hiển thị câu ví dụ và bản dịch. Khi học tiếng Anh, các trường tiếng Trung tiếp tục được ẩn.

Với 4.354 câu HSK 1–6, `src/content/phrase-tokens/hsk{1..6}.json` chứa cách tách từ, Pinyin và nghĩa từ điển tiếng Anh trích từ nguồn HSK Sentences Audio (CC BY-SA 4.0). Nghĩa từ điển có thể khác nghĩa trong câu và được ghi rõ trong giao diện. Chỉ mục `phrase-grammar-index.json` giữ 562 liên kết nguồn cho 406 câu trong cùng cấp; câu khác vẫn có thể liên kết qua ID hoặc câu ví dụ chính xác. Hai script `prepare_phrase_tokens.py` và `prepare_phrase_grammar_index.py` mặc định dry-run, sử dụng file nguồn đã ghi hash phía trên. Cần kiểm duyệt ngữ nghĩa và bản dịch; không coi phân tích tự động của nguồn là đã xác minh.


## Phủ bản dịch ngoại tuyến và những phần còn phải duyệt

- `phase05-generated/{topicId}.json` có bản Việt và Trung cho 6.498/6.498 câu/cụm (2.144 tiếng Anh, 4.354 tiếng Trung), gồm nghĩa và ví dụ khi nguồn cung cấp. Có 586/586 mục ngữ pháp (173 EnglishCue, 413 HSK 2021) với bản dịch tiêu đề, giải thích và từng ví dụ/câu sai nguồn cung cấp. 27 mục ngữ pháp HSK không có ví dụ trong nguồn vẫn được giữ nguyên là không có ví dụ; không tạo câu minh họa mới.
- `phrase-token-translations/hsk1..6.json` dịch 5.313 nghĩa từ điển tiếng Anh riêng biệt xuất hiện trong 23.072 vị trí từ đã phân tách. Giao diện hiển thị cả nghĩa từ điển tiếng Anh và bản Việt tự động, kèm ghi chú rằng nghĩa từ điển có thể khác nghĩa của từ trong câu.
- Bản dịch sinh ngoại tuyến bằng OPUS-MT/Argos Translate, model CC BY 4.0 của Jörg Tiedemann và Santhosh Thottingal; tên, tác giả, giấy phép, URL model, phương pháp và trạng thái `generated`/`pending` được lưu trong sidecar. Dịch Việt cho câu tiếng Trung đi qua bản tiếng Anh khi nguồn chỉ có tiếng Anh. Mọi nội dung máy vẫn cần người có chuyên môn duyệt nghĩa, cách dùng, thuật ngữ và văn phong. Có thể còn sai hoặc lủng củng; độ phủ đầy đủ không đồng nghĩa chất lượng đã đạt.
- Không đổi ID dữ liệu học hoặc khóa tiến độ. Các bản dịch tách riêng với nội dung nguồn để có thể hiệu chỉnh mà không thay đổi danh tính bản ghi. Kiểm thử dữ liệu kiểm tra độ phủ ID, ví dụ, gloss và trạng thái/nguồn của bản dịch.

Kiểm tra hiện tại: `npm run test:core` (81/81), `npm run lint`, `npm run data:validate`, `npm run build`. Kiểm thử xác nhận 689 mục ColloCaid, ví dụ, bản dịch, 1.118 nhãn collocation và nguồn/giấy phép. Kiểm tra trình duyệt với tiếng Anh/tiếng Việt xác nhận trang danh sách và popup cụm từ, mẫu câu, ngữ pháp không hiển thị chữ Trung. Rà soát bổ sung đã sửa 36 bản dịch collocation sai rõ ràng, 7 mục ngữ pháp Trung bị lỗi dịch và 77 ký tự nhạc rác; test dữ liệu ngăn ký tự rác quay lại. Các bản dịch máy khác vẫn được gắn `pending` để người biên tập có thể tiếp tục duyệt nghĩa và văn phong.
