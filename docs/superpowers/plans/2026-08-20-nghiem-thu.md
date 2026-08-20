# Checklist nghiệm thu cuối — chưa có kết quả

**Chưa có agent nào trong dự án này chạy được bước nào ở dưới đây.** Toàn bộ 12 mục là kiểm
thử thủ công cần mở `dist/check-pdf-tool.html` bằng Chrome thật, trên một máy thật — không
agent nào tham gia dự án này có trình duyệt. Mọi ô "Kết quả" trong bảng dưới đây ghi
`CHƯA KIỂM TRA` và phải được một người thật thay bằng `Đạt` / `Không đạt` sau khi tự tay làm
đúng các bước, trên đúng máy của kế toán viên sẽ dùng công cụ (không phải máy dựng code).

**Chạy cùng lúc với spike môi trường.** `tools/spike.html` (từ Task 1) cũng chưa từng được mở
bằng trình duyệt thật — mọi kết quả trong `docs/superpowers/plans/2026-08-20-spike-ket-qua.md`
vẫn ghi `CHƯA CHẠY`. Double-click `tools/spike.html` trên **đúng máy, đúng buổi** làm checklist
này, rồi điền lại kết quả vào file đó theo đúng bảng đã có sẵn ở đó. Mục 9 dưới đây
(`probeStorage()`) trùng với phần IndexedDB của spike — làm một lần, ghi vào cả hai file.

Đừng tự đoán hoặc tự điền kết quả "chắc là đạt" — nếu chưa tự tay làm, cứ để `CHƯA KIỂM TRA`.
Ghi sai một kết quả ở đây nguy hiểm hơn là để trống, vì người đọc sau sẽ tin vào nó.

## Chuẩn bị chung

- Mở `dist/check-pdf-tool.html` bằng cách double-click (không qua server, không kéo vào Chrome
  đang mở — mở file trực tiếp để đúng môi trường `file://` mà kế toán viên sẽ dùng).
- Chuẩn bị sẵn một folder trên máy có vài ảnh nhỏ (ảnh chụp bất kỳ, .jpg/.png đều được) để dùng
  cho các mục cần import folder. Đặt tên file theo hướng dẫn ở từng mục.
- Bảng Summary mẫu dùng chung cho nhiều mục — gõ đúng vào Excel, mỗi giá trị một ô, theo bảng
  sau (7 dòng dữ liệu + 1 dòng tổng), rồi bôi đen cả khối kể cả dòng tiêu đề và `Ctrl+C`:

  | Item # | Number # | Amount |
  |---|---|---|
  | 1 | Cash | 15400 |
  | 2 | Cash | 15400 |
  | 3 | 102 | 12740.56 |
  | 4 | 103 | 7623.63 |
  | 5 | 104 | 6389.97 |
  | 6 | 105 | 5202.2 |
  | 7 | 106 | 4770.64 |
  | Total Checks | | 67527 |

  Bảng này có 7 dòng dữ liệu, 2 dòng `Cash` (Item #1, #2), và 5 dòng cần ảnh (Item #3–#7).
  Dòng `Total Checks` sẽ tự bị bỏ khi dán vào công cụ — không tính vào 7 dòng.

## Bảng kết quả

| # | Mục kiểm tra | Bước thực hiện | Kỳ vọng | Kết quả |
|---|---|---|---|---|
| 1 | Dán Summary mẫu 7 dòng | Dán bảng mẫu ở trên vào ô Bước 1 (`Ctrl+V`) | Dòng trạng thái hiện đúng: "Đã nhận 7 dòng · 2 dòng Cash (bỏ qua) · 5 check cần ảnh" | CHƯA KIỂM TRA |
| 2 | Amount có `$` và dấu phẩy | Trong Excel, đổi ô Amount của dòng Item #3 thành `$12,740.56` (định dạng tiền có dấu `$` và phẩy ngăn nghìn), dán lại bảng vào công cụ, sau đó thêm đủ ảnh để dòng đó có thẻ, và nhìn số tiền hiện trên thẻ ở Bước 2 và trên đầu trang PDF | Số tiền hiện là `$12,740.56`, không phải chữ thô còn dấu `$`/`,` chưa xử lý, không phải lỗi/NaN | CHƯA KIỂM TRA |
| 3 | Import folder — sắp theo tên | Tạo một folder chứa 3 ảnh đặt tên chính xác `check (1).png`, `check (2).png`, `check (10).png`. Ở Bước 2, để ô "Sắp xếp ảnh trong folder theo" ở giá trị mặc định "Tên file", bấm `Chọn folder`, chọn folder đó | Hộp thoại xác nhận liệt kê đúng thứ tự `check (1)`, `check (2)`, `check (10)` — **không** phải `(1), (10), (2)` | CHƯA KIỂM TRA |
| 4 | Import folder — sắp theo ngày | Dùng lại folder ở mục 3, nhưng trước khi bấm `Chọn folder`, đổi ô "Sắp xếp ảnh trong folder theo" sang "Ngày tải về (cũ → mới)". Trước đó, chỉnh lại ngày sửa đổi (Properties → Details, hoặc mở và lưu lại) của 3 file theo thứ tự cố ý khác thứ tự tên: ví dụ làm cho `check (10).png` có ngày sửa cũ nhất, rồi `check (1).png`, rồi `check (2).png` mới nhất | Hộp thoại xác nhận liệt kê theo đúng thứ tự ngày sửa đổi tăng dần (cũ → mới), tức `check (10)`, `check (1)`, `check (2)` trong ví dụ này — khác thứ tự bảng chữ cái | CHƯA KIỂM TRA |
| 5 | Kịch bản 3+2+2, xếp thứ tự và cảnh báo dư ảnh | (a) Dán bảng Summary mẫu ở trên. (b) Chuẩn bị folder A gồm 3 ảnh, folder B gồm 2 ảnh, và có 1 ảnh check để copy vào clipboard (chụp màn hình hoặc `Ctrl+C` một ảnh trong File Explorer). (c) Bấm `Chọn folder`, chọn folder A (3 ảnh), xác nhận. (d) Copy ảnh vào clipboard rồi bấm `Ctrl+V` hai lần liên tiếp (mỗi lần một ảnh riêng, hoặc cùng một ảnh hai lần) để dán 2 ảnh. (e) Bấm `Chọn folder`, chọn folder B (2 ảnh), xác nhận | Lưới hiện đúng 7 thẻ, đánh số 1–7 theo đúng thứ tự vừa làm ở trên (3 ảnh từ A, rồi 2 ảnh dán, rồi 2 ảnh từ B) | CHƯA KIỂM TRA |
| 6 | Mapping chỉ gán vào dòng non-Cash, và cảnh báo dư ảnh là đúng (không phải lỗi) | Tiếp tục từ mục 5, không đổi gì thêm | Thẻ 1 hiện `Item #3` / `Check #102`; thẻ 2 → `Item #4`/`#103`; thẻ 3 → `Item #5`/`#104`; thẻ 4 → `Item #6`/`#105`; thẻ 5 → `Item #7`/`#106`. Thẻ 6 và 7 hiện mờ, chữ "Không dùng đến". Phía trên lưới có cảnh báo đúng nguyên văn "Dư 2 ảnh không được dùng." — **đây là kết quả đúng, không phải lỗi cần sửa** | CHƯA KIỂM TRA |
| 7a | Xoá ảnh dư → cảnh báo biến mất | Tiếp tục từ mục 6: bấm dấu `×` ở góc thẻ 7, rồi bấm `×` ở thẻ 6 (thẻ số hiển thị có thể tự đánh lại số sau mỗi lần xoá — cứ xoá 2 thẻ mờ cuối cùng) | Sau khi xoá cả hai, cảnh báo "Dư ... ảnh không được dùng" biến mất. Lưới còn đúng 5 thẻ, khớp với 5 dòng cần ảnh (Item #3–#7), không còn thẻ mờ nào | CHƯA KIỂM TRA |
| 7b | Xoá bớt ảnh → cảnh báo thiếu ảnh | Từ trạng thái 5 thẻ ở mục 7a, xoá tiếp 1 thẻ bất kỳ (bấm `×`) | Xuất hiện cảnh báo đúng dạng "Có 5 check cần ảnh nhưng mới nhận 4 ảnh — thiếu 1." Nút `Xuất PDF` vẫn bấm được | CHƯA KIỂM TRA |
| 8 | Ảnh ngang và ảnh dọc đều vừa trang PDF | Thêm ít nhất một ảnh chụp theo chiều ngang (landscape, rộng hơn cao) và một ảnh theo chiều dọc (portrait, cao hơn rộng) vào danh sách, đủ để mỗi dòng cần ảnh có một ảnh, rồi bấm `Xuất PDF` và mở file PDF vừa tải về | Cả ảnh ngang và ảnh dọc đều nằm gọn trong vùng ảnh của trang, không bị kéo méo tỷ lệ, không tràn ra ngoài lề trang, không bị cắt xén | CHƯA KIỂM TRA |
| 9 | Thanh trạng thái phiên (`probeStorage()`) | Ngay khi vừa mở công cụ, nhìn thanh màu ở đầu trang, phía trên Bước 1 | Thanh hiện đúng một trong hai câu: "Phiên làm việc được lưu tự động trên máy này." hoặc "Trình duyệt không lưu được phiên tự động. Hãy bấm \"Lưu phiên\" trước khi đóng tab." — không hiện cả hai, không để trống. **Ghi lại máy này rơi vào nhánh nào**, và điền kết quả tương ứng vào dòng "IndexedDB ghi/đọc Blob" trong `docs/superpowers/plans/2026-08-20-spike-ket-qua.md` | CHƯA KIỂM TRA |
| 10 | Chụp màn hình dán ảnh, con trỏ đang ở trong ô Summary | Bấm chuột vào trong ô Summary ở Bước 1 (để con trỏ nhấp nháy trong ô đó, chưa bấm ra ngoài). Bấm `Win+Shift+S`, khoanh vùng một ảnh bất kỳ trên màn hình, rồi bấm `Ctrl+V` **mà không bấm ra ngoài ô Summary trước** | Ảnh vừa chụp được thêm vào cuối lưới ảnh ở Bước 2 (số thứ tự lớn nhất hiện tại), chữ trong ô Summary không bị xoá hay đổi | CHƯA KIỂM TRA |
| 11 | Thứ tự trong hộp thoại xác nhận được giữ nguyên sau khi nối vào | Import một folder có nhiều hơn 1 ảnh, nhìn kỹ thứ tự trong hộp thoại xác nhận trước khi bấm `Thêm vào cuối danh sách`, ghi lại thứ tự đó, bấm xác nhận, rồi so với thứ tự thật trong lưới | Thứ tự các thẻ mới trong lưới đúng y như thứ tự đã hiện trong hộp thoại — không bị xáo lại | CHƯA KIỂM TRA |
| 12 | PDF xuất ra đúng 5 trang, đúng thứ tự, header và footer đúng | Từ trạng thái 5 thẻ đã dọn sạch ảnh dư ở mục 7a (5 thẻ khớp đúng 5 dòng Item #3–#7), bấm `Xuất PDF`, mở file PDF | File mở được bằng trình đọc PDF thường (Edge, Adobe, Chrome). Đúng 5 trang. Trang 1 header "Item #3 · Check #102 · $12,740.56" (hoặc số tiền đã sửa ở mục 2 nếu còn áp dụng), footer "Page 1 of 5"; trang 5 footer "Page 5 of 5". Thứ tự trang đúng Item #3→#7 tăng dần, ảnh trên mỗi trang khớp với ảnh đã gán cho thẻ đó ở Bước 2 | CHƯA KIỂM TRA |

## Sau khi hoàn tất

- Thay từng ô `CHƯA KIỂM TRA` bằng `Đạt` hoặc `Không đạt` (kèm mô tả ngắn nếu không đạt).
- Ghi ngày làm và tên máy đã test ở đầu file này.
- Cập nhật `docs/superpowers/plans/2026-08-20-spike-ket-qua.md` cùng lúc — nó vẫn ghi
  `CHƯA CHẠY` ở mọi mục và cần chạy trên đúng máy, đúng buổi với checklist này.
