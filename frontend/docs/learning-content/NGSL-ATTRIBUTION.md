# Nguồn và giấy phép dữ liệu từ vựng tiếng Anh

## NGSL 1.2

Dữ liệu từ **New General Service List 1.2** của Charles Browne, Brent Culligan và Joseph Phillips, tại [New General Service List Project](https://www.newgeneralservicelist.com/new-general-service-list), theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Các tác giả không bảo trợ hoặc chứng thực ứng dụng này.

Các file nguồn: [bảng giải thích tiếng Anh](https://www.newgeneralservicelist.com/s/NGSL_12_with_English_definitions.xlsx) và [bảng thống kê](https://www.newgeneralservicelist.com/s/NGSL_12_stats.csv). Chúng tôi chuyển bảng thành JSON, chuẩn hóa Unicode/khoảng trắng, đối chiếu headword không phân biệt hoa/thường để lấy rank SFI và loại headword trùng nội dung đã có nhằm giữ ID cũ. `e-mail` không khớp chính xác `email` trong bảng rank nên không gán rank.

### Cấp độ học cho NGSL

CEFR-style level được gán bằng cách đối chiếu chính xác, không phân biệt hoa/thường, với [bảng NGSL và level của Wordecks](https://wordecks.app/ngsl/), cập nhật ngày 21-10-2026 và phát hành theo CC BY-SA 4.0. Snapshot CSV nằm tại `src/content/sources/wordecks-ngsl-levels.csv`; script tái tạo là `scripts/content/apply_ngsl_levels.py`. Kết quả hiện gán level cho 2.809 headword khớp chính xác. Trong chủ đề NGSL chính, 2.797/2.798 từ được gán A1–C1; `e-mail` giữ trạng thái chưa phân loại do không có headword khớp chính xác. 11 headword vốn nằm trong các chủ đề cũ và một headword có trong NGSL-GR cũng nhận level theo bảng khi khớp chính xác.

Đây là **cách phân nhóm CEFR-style do Wordecks biên soạn**, không phải đánh giá level chính thức của Cambridge/CEFR cho từng nghĩa. Mỗi assignment được ghi provenance, giữ trạng thái `pending` và cần hiệu đính. Chủ đề NGSL vẫn để `UNCLASSIFIED` vì nó chứa nhiều level; level được gán cho từng mục từ.

Để học theo cấp, `scripts/content/split_ngsl_by_level.mjs` thêm thành viên chủ đề A1–C1 cho các mục NGSL có level CEFR-style chính xác. Với NGSL-GR, script chỉ thêm vào chủ đề level khi headword khớp phân loại tham khảo EnglishCue; từ không khớp vẫn chỉ nằm trong danh sách tổng hợp. Các mục vẫn được giữ trong hai catalog tổng hợp `en-ngsl-common` và `en-ngsl-gr`. Chạy `npm run data:split-ngsl -- --apply` để tái tạo membership theo level. Các chủ đề cấp độ không tạo bản sao từ hay ID mới.

## NGSL-GR 1.0

**New General Service List — Graded Reader 1.0** của Charles Browne và Brent Culligan, tại [trang dự án](https://www.newgeneralservicelist.com/ngsl-graded-reader), theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Các tác giả không chứng thực ứng dụng này. Từ [file headword nguồn](https://www.newgeneralservicelist.com/s/NGSL-GR_rank.csv), chúng tôi loại các headword đã có, chuẩn hóa, chuyển thành JSON và giữ `WordID` làm **vị trí trong danh sách nguồn**, không đồng nhất với rank SFI hay cấp CEFR.

## Wiktionary tiếng Việt qua Kaikki

Nghĩa, IPA và ví dụ tham khảo được trích từ [Wiktionary tiếng Việt](https://vi.wiktionary.org/) do cộng đồng đóng góp, qua bản [Kaikki/Wiktextract cho tiếng Anh](https://kaikki.org/viwiktionary/Ti%E1%BA%BFng%20Anh/) (dump 2026-12-02; trích xuất 2026-12-19), theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Mỗi mục trong giao diện liên kết tới **mục từ gốc** để xem người đóng góp/lịch sử. Kaikki đề nghị dẫn công trình Tatu Ylonen, *Wiktextract: Wiktionary as Machine-Readable Structured Data*, LREC 2022. [Chính sách bản quyền Wiktionary tiếng Việt](https://vi.wiktionary.org/wiki/Wiktionary:Quy%E1%BB%81n_t%C3%A1c_gi%E1%BA%A3) mô tả việc ghi công và chia sẻ tương tự.

Chúng tôi giữ những mục có headword **khớp chính xác** với NGSL/NGSL-GR, nhóm nghĩa, từ loại và ví dụ theo sense nguồn; bỏ mục dạng biến thể/biến tố được đánh dấu trong nguồn, chuẩn hóa Unicode và loại bản trùng chính xác. Các nghĩa tiếng Việt và IPA chỉ là tham khảo theo headword, **không được suy diễn là tương ứng với định nghĩa NGSL cụ thể**; toàn bộ vẫn chờ kiểm duyệt. Không nhập file âm thanh Wiktionary: nút nghe dùng TTS thiết bị. Các bản chuyển đổi dữ liệu này được chia sẻ theo CC BY-SA 4.0.

Không đưa các file nguồn gốc vào repository. Xem [báo cáo Phase 03](PHASE-03-REPORT.md) để biết hash, số lượng và giới hạn cập nhật.
