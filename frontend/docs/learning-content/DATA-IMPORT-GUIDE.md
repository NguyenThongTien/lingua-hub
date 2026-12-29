# Hướng dẫn import nội dung Phase 02

Công cụ chạy bằng Node tại development/build time, không gửi dữ liệu từ website. Cần Node hỗ trợ chạy TypeScript trực tiếp và `node:zlib.crc32` (đã kiểm tra với Node 26). Đọc giấy phép, điều kiện attribution và nguồn gốc của bản dữ liệu cụ thể trước khi dùng; các tham số metadata không tự chứng minh quyền phân phối.

## Các lệnh

- `npm run data:import -- --help`: hướng dẫn; mặc định dry-run, `--dry-run` có thể chỉ định rõ.
- `npm run data:validate`: kiểm tra manifest, chỉ mục nội dung, ID, topic và catalog hiện tại; đây không phải kiểm duyệt ngôn ngữ hay license.
- `npm run data:typecheck`: kiểm tra TypeScript cho công cụ import.
- `npm run data:build`: tạo lại manifest và chỉ mục nội dung theo topic; `npm run data:stats`: thống kê manifest. `npm run build` sẽ dừng nếu manifest hoặc chỉ mục không khớp dữ liệu.
- Import nhận file local hoặc URL HTTPS trực tiếp; URL redirect bị từ chối, để người dùng xác minh địa chỉ cuối. Đọc GZIP hoặc ZIP một file (không ZIP64, không mã hóa), giới hạn dữ liệu nén và giải nén 64 MiB. Import URL không tự lưu raw file. Lưu raw ngoài Git, có thể dùng thư mục tạm.

Ví dụ dry-run CC-CEDICT (thay version bằng ngày ghi trong header file thực tế):

```sh
npm run data:import -- \
  --input /path/to/cedict.txt.gz --format cedict --language zh \
  --source-id cc-cedict --source-name CC-CEDICT \
  --source-url 'https://www.mdbg.net/chinese/dictionary?page=cc-cedict' \
  --version '2026-12-28T09:15:13Z' --license CC-BY-SA-4.0 \
  --attribution 'CC-CEDICT contributors, published by MDBG' --limit 10
```

Dùng `--apply --out /path/to/output` để xuất file JSON chunk 500 mục. Để thêm vào ứng dụng sau khi đã review, `--out src/content/zh/vocabulary` (hoặc `en`) tự cập nhật manifest; chạy `npm run data:validate`, build và kiểm tra Git diff sau đó. **Không gắn topic tùy tiện:** chỉ truyền `--topic zh-greetings` nếu tất cả bản ghi đã được xác minh thuộc topic đó. Không truyền topic thì các mục chưa xuất hiện trong giao diện học theo chủ đề. Nội dung nhập mặc định `pending`, không tự suy ra đã kiểm duyệt.

## Dữ liệu đầu vào

- `cedict`: dòng `traditional simplified [pinyin numeric] /meaning/.../`; Pinyin giữ dấu số, không chuyển sang IPA hoặc dấu thanh. Chỉ tách các nghĩa tiếng Anh nguồn cung cấp.
- `json`: mảng object; `jsonl`: object mỗi dòng; `csv`/`tsv`: dòng đầu là tên cột, hỗ trợ dấu nháy và dòng mới trong trường được quote. `txt`: một từ mỗi dòng. Đối với JSON, JSONL và bảng, trường tối thiểu là `word`; trường tùy chọn `meaning_vi`, `meaning_en`, `meaning_zh`, `ipa`, `pinyin`, `simplified`, `traditional`, `partOfSpeech`; JSON có thể dùng `meanings` là object các mảng. IPA chỉ cho tiếng Anh, Pinyin/chữ Hán chỉ cho tiếng Trung. Trường tùy chọn bị thiếu không được bịa.
- Đây là schema chung, không phải adapter trực tiếp cho mọi định dạng gốc của Kaikki, NGSL, CMUdict, HSK, CVDICT hay Tatoeba. Cần adapter có kiểm thử và xác minh license cho từng nguồn trước khi import. CEDICT là adapter nguồn cụ thể đầu tiên.

## An toàn và giới hạn

ID lấy SHA-256 từ source ID, ngôn ngữ, từ, cách viết/đọc, từ loại và nghĩa sau chuẩn hóa. Cùng đầu vào và source ID cho cùng ID; các nghĩa khác nhau không bị tự động gộp. **Nếu nguồn sửa nghĩa hoặc cách đọc thì ID có thể thay đổi**, cần bảng mapping và kiểm thử tiến độ trước khi cập nhật dataset đã phát hành. Không dùng hàm này để suy ra ID cũ.

Mỗi chunk dùng tên cố định theo source ID; nếu file cùng tên đã thay đổi thì lệnh dừng, không ghi đè (bao gồm nội dung đã kiểm duyệt). Chạy lại cùng đầu vào được phép. Khi ghi vào thư mục ứng dụng, manifest kiểm tra ID trùng; nếu thất bại, các file mới của lần chạy được xóa. Công cụ không tự hòa trộn các nguồn, không kiểm tra trùng ngữ nghĩa giữa nguồn khác nhau và không tự hợp nhất thay đổi đã kiểm duyệt. `--limit` giới hạn số bản ghi xuất theo thứ tự đầu vào; báo cáo tổng vẫn xét toàn bộ đầu vào. Không dùng `--limit` để khẳng định số lượng đã nhập là tổng nguồn.

Kết quả in JSON chứa SHA-256 file gốc, metadata, tổng số, số chấp nhận, trùng, từ chối, thiếu nghĩa Việt/phiên âm và số thực sự chọn. Trường `line` của bản ghi bị từ chối là **chỉ số bản ghi sau khi parse**, không nhất thiết là số dòng vật lý (đặc biệt CSV nhiều dòng và CEDICT có header). Lỗi parse cấu trúc toàn file có thể dừng cả lệnh. Chưa hỗ trợ streaming; giới hạn 64 MiB giúp tránh nạp file không giới hạn nhưng có thể không phù hợp các dump lớn.
