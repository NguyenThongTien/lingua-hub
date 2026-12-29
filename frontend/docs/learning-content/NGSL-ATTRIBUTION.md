# Nguồn và giấy phép dữ liệu từ vựng tiếng Anh

## NGSL 1.2

Dữ liệu từ **New General Service List 1.2** của Charles Browne, Brent Culligan và Joseph Phillips, tại [New General Service List Project](https://www.newgeneralservicelist.com/new-general-service-list), theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Các tác giả không bảo trợ hoặc chứng thực ứng dụng này.

Các file nguồn: [bảng giải thích tiếng Anh](https://www.newgeneralservicelist.com/s/NGSL_12_with_English_definitions.xlsx) và [bảng thống kê](https://www.newgeneralservicelist.com/s/NGSL_12_stats.csv). Chúng tôi chuyển bảng thành JSON, chuẩn hóa Unicode/khoảng trắng, đối chiếu headword không phân biệt hoa/thường để lấy rank SFI và loại 11 headword đã có để giữ ID cũ. `e-mail` không khớp chính xác `email` trong bảng rank nên không gán rank. Không gán CEFR, IPA hay nghĩa Việt từ các bảng này.

## NGSL-GR 1.0

**New General Service List — Graded Reader 1.0** của Charles Browne và Brent Culligan, tại [trang dự án](https://www.newgeneralservicelist.com/ngsl-graded-reader), theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Các tác giả không chứng thực ứng dụng này. Từ [file headword nguồn](https://www.newgeneralservicelist.com/s/NGSL-GR_rank.csv), chúng tôi loại các headword đã có, chuẩn hóa, chuyển thành JSON và giữ `WordID` làm **vị trí trong danh sách nguồn**, không đồng nhất với rank SFI hay cấp CEFR.

## Wiktionary tiếng Việt qua Kaikki

Nghĩa, IPA và ví dụ tham khảo được trích từ [Wiktionary tiếng Việt](https://vi.wiktionary.org/) do cộng đồng đóng góp, qua bản [Kaikki/Wiktextract cho tiếng Anh](https://kaikki.org/viwiktionary/Ti%E1%BA%BFng%20Anh/) (dump 2026-12-02; trích xuất 2026-12-19), theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Mỗi mục trong giao diện liên kết tới **mục từ gốc** để xem người đóng góp/lịch sử. Kaikki đề nghị dẫn công trình Tatu Ylonen, *Wiktextract: Wiktionary as Machine-Readable Structured Data*, LREC 2022. [Chính sách bản quyền Wiktionary tiếng Việt](https://vi.wiktionary.org/wiki/Wiktionary:Quy%E1%BB%81n_t%C3%A1c_gi%E1%BA%A3) mô tả việc ghi công và chia sẻ tương tự.

Chúng tôi giữ những mục có headword **khớp chính xác** với NGSL/NGSL-GR, nhóm nghĩa, từ loại và ví dụ theo sense nguồn; bỏ mục dạng biến thể/biến tố được đánh dấu trong nguồn, chuẩn hóa Unicode và loại bản trùng chính xác. Các nghĩa tiếng Việt và IPA chỉ là tham khảo theo headword, **không được suy diễn là tương ứng với định nghĩa NGSL cụ thể**; toàn bộ vẫn chờ kiểm duyệt. Không nhập file âm thanh Wiktionary: nút nghe dùng TTS thiết bị. Các bản chuyển đổi dữ liệu này được chia sẻ theo CC BY-SA 4.0.

Không đưa các file nguồn gốc vào repository. Xem [báo cáo Phase 03](PHASE-03-REPORT.md) để biết hash, số lượng và giới hạn cập nhật.
