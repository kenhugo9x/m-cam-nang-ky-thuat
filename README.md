# M-Cẩm Nang Kỹ Thuật 1.0.0

Cẩm nang tự học kỹ thuật công nghiệp từ con số 0. HTML, CSS, JavaScript thuần, không cần cài thư viện.

## Chạy thử
`npx http-server . -p 8080` rồi mở `http://localhost:8080`. Mở thẳng tệp `index.html` sẽ không chạy. Đưa lên mạng thì cần HTTPS.

## Hai phiên bản tách riêng
- Ứng dụng: `js/config.js` (`version`). Đổi khi sửa giao diện, chức năng.
- Nội dung: `data/meta.json` (`dataVersion`). Đổi khi thêm, sửa bài, hình, ký hiệu.
- Sau mỗi thay đổi phải chạy `node tools/build.mjs`. Lệnh này kiểm tra dữ liệu, tạo `data/index.json` và đóng dấu `sw.js`. Không sửa tay hai chỗ đó.
- Tiến độ, ghi chú, bài đã lưu nằm trong IndexedDB `mcn-user`, theo mã bài. **Không đổi, không dùng lại mã bài đã phát hành.**

## Thêm một bài
1. Tên và thứ tự bài nằm ở `data/curriculum.json`: `[tên bài, chủ đề, chủ đề...]`. Mã bài tự sinh: `HP04-03` là bài thứ 3 của học phần 04. Chỉ thêm bài vào **cuối** học phần.
2. Tạo `data/lessons/HP04-03.json`. `title` phải giống hệt `curriculum.json`. Chưa có tệp thì ứng dụng tự ghi "Chưa có nội dung".
3. Vẽ hai hình SVG vào `assets/diagrams/`: `hp04-03-cau-tao.svg` và `hp04-03-so-do.svg`.
4. Chạy `node tools/build.mjs`, sửa hết lỗi báo ra, rồi chạy `tools/test.mjs`.

### Khuôn bài học
| Trường | Mục trong bài |
|---|---|
| `goals[]` | 1 Mục tiêu |
| `explain[]` khối | 2 Giải thích, mở đầu bằng khối `like` |
| `photos[]` `{src,alt,caption,credit,license,licenseUrl?,sourceUrl,w,h}` hoặc `photoNote` | 3 Ảnh thật. Chỉ ảnh chụp thật có giấy phép, WebP. Ảnh và nguồn khai báo trong `tools/nguon/anh.py` |
| `structure` `{diagram,caption,parts:[{n,vi,desc}]}` | 4 và 5. Trong SVG mỗi số là `<g data-n="1">`, phải khớp `parts` |
| `vocab[]` `{en,say,vi}` | 6 Tên Anh - Việt |
| `principle[]` khối | 7 Nguyên lý |
| `schematic` `{diagram,caption,blocks}` | 8 Sơ đồ |
| `example[]` khối | 9 Ví dụ |
| `practice` `{mode,safety,tools,sim,steps:[{do,look,choose,press,input,expect,ifWrong}]}` | 10. `mode`: theory, sim, lowvolt, supervised |
| `expected[]`, `mistakes[]` `{wrong,why,fix}`, `check[]`, `mnemonic` | 11 đến 14 |
| `quiz[5]` `{q,options,answer,explain}` | 15 và 16. Đáp án được trộn khi hiện |
| `summary, minutes, keywords[], remember, symbols[], sources[]` | Thông tin chung, câu ghi nhớ trong ngày, mã ký hiệu, nguồn |

Khối nội dung: chuỗi chữ, hoặc `{type}` là `like`, `note`, `warn` (`text`), `list` (`items`, `ordered`), `table` (`head`, `rows`), `formula` (`formula`, `where`, `calc`), `diagram` (`src`, `caption`).
Trong chữ: `**đậm**`, `[[kh:mã|chữ]]` tới ký hiệu, `[[bai:HP02-03|chữ]]` tới bài.

Mô phỏng (`practice.sim`): `ohm`, `steps` (tô sáng `id`, di chuyển `mv-…`, ẩn hiện `show-…` trong SVG), `ladder` (`rungs:[{in:["S1","!S2",{"or":[["K1"],["S3"]]}],out:{id,type}}]`, `type`: coil, set, reset, ton). Tuỳ chọn cho `ladder`: `rung.hidden: true` (bậc tính ngầm, giả lập máy), `out.init: true` (bật sẵn lúc mở bài), `diagram` (hình SVG phía trên), `bind: {hot:{id:[điều kiện]}, show:{id:[điều kiện]}, move:{id:[{when:[điều kiện],to:[x,y]}]}}`, điều kiện viết như `rung.in`. Xem mẫu ở HP01-03, HP01-04, HP02-03.

`tools/nguon/` là mã Python dùng để vẽ hình và viết 8 bài đầu (không bắt buộc). Sửa bài đã có thì sửa thẳng JSON.

## Thêm ký hiệu, từ
- Ký hiệu: `data/symbols/<nhóm>.json`. `verify`: `lib` (thư viện đánh số EN 60617), `sign` (ISO 7010), `web` (tài liệu kỹ thuật, chưa so bản gốc), `common` (thông dụng, không gọi là chuẩn).
- Từ: `data/glossary.json`.

## Chạy kiểm tra
`PLAYWRIGHT=/đường/dẫn/playwright node tools/test.mjs [thư-mục-ảnh]`. `PART=A` quét mọi trang, `PART=B` thử chức năng, tắt mạng, cập nhật.

## Nguồn
Ký hiệu: The QElectroTech team (CC BY 3.0). Biển báo ISO 7010: iso-safety-signs, Karl Norling (MIT).
