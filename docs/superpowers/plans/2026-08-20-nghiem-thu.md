# Checklist nghiệm thu cuối — chưa có kết quả

**Chưa có agent nào trong dự án này chạy được bước nào ở dưới đây.** Toàn bộ 15 mục là kiểm
thử thủ công cần mở `dist/check-pdf-tool.html` bằng Chrome thật, trên một máy thật — không
agent nào tham gia dự án này có trình duyệt. Mọi ô "Kết quả" trong bảng dưới đây ghi
`CHƯA KIỂM TRA` và phải được một người thật thay bằng `Đạt` / `Không đạt` sau khi tự tay làm
đúng các bước, trên đúng máy của kế toán viên sẽ dùng công cụ (không phải máy dựng code).

**Chạy cùng lúc với spike môi trường.** `tools/spike.html` (từ Task 1) cũng chưa từng được mở
bằng trình duyệt thật — mọi kết quả trong `docs/superpowers/plans/2026-08-20-spike-ket-qua.md`
vẫn ghi `CHƯA CHẠY`. Double-click `tools/spike.html` trên **đúng máy, đúng buổi** làm checklist
này, rồi điền lại kết quả vào file đó theo đúng bảng đã có sẵn ở đó. Mục 9 dưới đây
(`probeStorage()`) trùng với dòng `IndexedDB ghi/doc Blob` của spike (dòng ghi-rồi-đọc-lại,
khác với dòng `IndexedDB` phía trên nó — dòng đó chỉ báo có mở được cơ sở dữ liệu hay không) —
làm một lần, ghi vào cả hai file.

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
| 9 | Thanh trạng thái phiên (`probeStorage()`) | Ngay khi vừa mở công cụ, nhìn thanh màu ở đầu trang, phía trên Bước 1 | Thanh hiện đúng một trong hai câu: "Phiên làm việc được lưu tự động trên máy này." hoặc "Trình duyệt không lưu được phiên tự động. Hãy bấm \"Lưu phiên\" trước khi đóng tab." — không hiện cả hai, không để trống. **Ghi lại máy này rơi vào nhánh nào**, và điền kết quả tương ứng vào dòng "IndexedDB ghi/doc Blob" trong `docs/superpowers/plans/2026-08-20-spike-ket-qua.md` | CHƯA KIỂM TRA |
| 10 | Chụp màn hình dán ảnh, con trỏ đang ở trong ô Summary | Bấm chuột vào trong ô Summary ở Bước 1 (để con trỏ nhấp nháy trong ô đó, chưa bấm ra ngoài). Bấm `Win+Shift+S`, khoanh vùng một ảnh bất kỳ trên màn hình, rồi bấm `Ctrl+V` **mà không bấm ra ngoài ô Summary trước** | Ảnh vừa chụp được thêm vào cuối lưới ảnh ở Bước 2 (số thứ tự lớn nhất hiện tại), chữ trong ô Summary không bị xoá hay đổi | CHƯA KIỂM TRA |
| 11 | Thứ tự trong hộp thoại xác nhận được giữ nguyên sau khi nối vào | Import một folder có nhiều hơn 1 ảnh, nhìn kỹ thứ tự trong hộp thoại xác nhận trước khi bấm `Thêm vào cuối danh sách`, ghi lại thứ tự đó, bấm xác nhận, rồi so với thứ tự thật trong lưới | Thứ tự các thẻ mới trong lưới đúng y như thứ tự đã hiện trong hộp thoại — không bị xáo lại | CHƯA KIỂM TRA |
| 12 | PDF xuất ra đúng 5 trang, đúng thứ tự, header và footer đúng | Từ trạng thái 5 thẻ đã dọn sạch ảnh dư ở mục 7a (5 thẻ khớp đúng 5 dòng Item #3–#7), bấm `Xuất PDF`, mở file PDF. **Ghi chú riêng cho mục này:** 5 ảnh mẫu không đủ để biết công cụ chịu được khối lượng thật. Làm lại một lần nữa với một bộ Summary + ảnh thật khoảng 33 dòng (kích cỡ một bộ check thật một kỳ) — mở Trình quản lý tác vụ của Chrome (Shift+Esc) trước khi bấm `Xuất PDF`, để ý ô nhớ (Memory) của tab tăng bao nhiêu và bấm xong mất bao lâu mới tải PDF về, vì luồng 33 trang chưa từng được chạy thực tế | File mở được bằng trình đọc PDF thường (Edge, Adobe, Chrome). Đúng 5 trang. Trang 1 header "Item #3 · Check #102 · $12,740.56" (hoặc số tiền đã sửa ở mục 2 nếu còn áp dụng), footer "Page 1 of 5"; trang 5 footer "Page 5 of 5". Thứ tự trang đúng Item #3→#7 tăng dần, ảnh trên mỗi trang khớp với ảnh đã gán cho thẻ đó ở Bước 2. Với bộ 33 ảnh: xuất xong trong một khoảng thời gian hợp lý (không treo tab), bộ nhớ tab không tăng vọt bất thường, và PDF vẫn đúng 33 trang, đúng thứ tự | CHƯA KIỂM TRA |
| 13 | Kéo-thả đổi thứ tự thẻ — thẻ dừng đúng vị trí đích, mọi nhãn cập nhật theo | Chuẩn bị 5 ảnh chụp check thật, khác nhau và phân biệt được bằng mắt (ví dụ 5 ảnh chụp từ web ngân hàng, mỗi ảnh có số check hiển thị rõ trong ảnh) — không dùng ảnh chụp bất kỳ như ở mục "Chuẩn bị chung", vì mục này cần theo dõi từng ảnh đi đâu. Dán lại bảng Summary mẫu, thêm đúng 5 ảnh này theo thứ tự bất kỳ để chúng khớp Item #3–#7 (thẻ 1→Item #3 … thẻ 5→Item #7). Trước khi kéo, ghi lại: ảnh nào đang ở thẻ 1. Kéo thẻ 1 rồi thả **lên đúng thẻ 5** | Ảnh vừa kéo (trước đó ở thẻ 1) giờ nằm ở thẻ 5, tức vị trí cuối; 4 ảnh còn lại dịch lên mỗi ảnh một bậc (ảnh cũ ở thẻ 2 giờ ở thẻ 1, v.v.). Số thứ tự góc thẻ vẫn chạy đúng 1..5 liên tục, không nhảy số hay trùng số. Sau đó nhìn từng thẻ một: đọc số check in trên chính ảnh trong thẻ, so với `Check #` in trong phần chữ của thẻ đó — cả 5 thẻ phải khớp đúng, kể cả thẻ 1 và thẻ 5 (hai thẻ vừa đổi chỗ). Đây là bước kiểm tra quan trọng nhất: nếu một ảnh bị kéo nhầm mà không ai đọc lại số check trên ảnh, PDF xuất ra sẽ sai lặng lẽ | CHƯA KIỂM TRA |
| 14 | Ô trống ở giữa lưới ra đúng trang "No image" | Từ trạng thái 5 thẻ ở mục 13 (đã kéo xong), bấm `Chèn ô trống vào cuối` — một thẻ mới ghi "Ô trống" xuất hiện ở cuối lưới (thành thẻ số 6, dư so với 5 dòng cần ảnh). Kéo thẻ "Ô trống" đó thả lên đúng thẻ số 3 (vị trí giữa lưới), để nó chen vào giữa và đẩy các thẻ từ vị trí 3 trở đi lùi lại một bậc — ảnh trước đó ở thẻ 5 giờ bị đẩy ra khỏi 5 vị trí cần ảnh, thành thẻ dư. Nhìn cảnh báo phía trên lưới | Thẻ "Ô trống" nằm đúng ở vị trí 3 sau khi thả (không phải cuối lưới nữa). Phía trên lưới hiện đúng hai dòng cảnh báo, đúng nguyên văn, đúng thứ tự: `Dư 1 ảnh không được dùng.` rồi `Còn 1 ô trống chưa có ảnh — trang tương ứng sẽ ghi "No image".` — dòng "Dư 1 ảnh" xuất hiện vì thẻ vốn ở vị trí 5 bị ô trống đẩy ra khỏi 5 vị trí cần ảnh, **đây là kết quả đúng, không phải lỗi cần sửa**. Bấm `Xuất PDF`, mở file PDF vừa tải: trang thứ 3 vẫn có header đúng Item #/Check #/số tiền của dòng Summary tương ứng ở vị trí đó (không bị bỏ trống header), nhưng phần thân trang không có ảnh — chỉ có chữ nghiêng màu xám "No image" canh giữa, thay cho ảnh check | CHƯA KIỂM TRA |
| 15 | Lưu phiên ra file, bắt đầu phiên mới, mở lại từ file — dữ liệu về lại y nguyên | Tiếp tục từ trạng thái mục 14 (5 ảnh + 1 ô trống ở vị trí 3, cảnh báo "Còn 1 ô trống..." đang hiện). Ghi lại trên giấy: thứ tự 6 thẻ hiện tại (ảnh nào, và vị trí ô trống), toàn bộ chữ trong ô Summary ở Bước 1, và tên file ở ô "Tên file" của Bước 3. Bấm `Lưu phiên ra file` (file `.checksession.json` tải về Downloads). Bấm `Bắt đầu phiên mới`, thấy hộp thoại hỏi "Xoá toàn bộ Summary và ảnh hiện tại?" thì bấm OK. Sau khi trang về trạng thái trống (ô Summary rỗng, lưới không còn thẻ nào), bấm `Mở phiên từ file`, chọn đúng file `.checksession.json` vừa tải ở bước trên | Sau khi mở lại: ô Summary ở Bước 1 có đúng y nguyên chữ đã ghi lại trên giấy, không thiếu không thừa ký tự nào. Lưới ở Bước 2 có lại đúng 6 thẻ theo đúng thứ tự đã ghi lại, ô trống vẫn nằm đúng ở vị trí 3 như trước khi lưu (không bị trôi ra cuối hay đầu lưới). Ô "Tên file" ở Bước 3 có lại đúng tên đã ghi lại. Không thẻ nào bị thiếu ảnh, méo ảnh hay đổi chỗ so với thứ tự đã ghi lại trước khi lưu | CHƯA KIỂM TRA |
| 16 | Chữ tiếng Việt không vỡ dấu, đúng font | Mở `dist/check-pdf-tool.html` bằng Chrome, đọc lướt toàn bộ chữ trên trang: tiêu đề, ba tiêu đề bước, chữ trên các nút, chữ trong khung kéo-thả, thanh trạng thái phiên | Không có ký tự hộp vuông nào, và không có dấu tiếng Việt nào bị tách rời khỏi chữ cái — ở bất kỳ dòng chữ nào trên trang. Ngoài ra, nhìn kiểu chữ: phải là một font hiện đại, nét mảnh, kiểu "variable font" (giống Segoe UI Variable) — **không** phải rơi về một font nặng nề, kiểu cũ (ví dụ Times New Roman hoặc một Segoe UI thô, nét đậm hơn hẳn). Trang chưa từng được mở bằng trình duyệt thật, và font chỉ được gọi theo tên (không nhúng file), nên đây là lần đầu biết chữ có hiện đúng font hay bị rơi về font dự phòng | CHƯA KIỂM TRA |
| 17 | Vòng focus thấy rõ khi đi bằng phím Tab | Bấm chuột vào đầu trang cho chắc không có ô nào đang được chọn, rồi bấm phím Tab liên tục, đi hết qua từng nút, ô nhập và ô chọn trên trang | Mỗi nút, ô nhập và ô chọn khi được chọn bằng Tab đều hiện viền xanh và một quầng sáng xanh nhạt quanh nó. Không có phần tử nào nhận focus mà không thấy dấu hiệu gì trên màn hình | CHƯA KIỂM TRA |
| 18 | Thanh trạng thái phiên đúng màu | Ngay khi vừa mở công cụ (chưa thao tác gì), nhìn màu nền của thanh trạng thái phiên ở đầu trang, phía trên Bước 1, và đọc đúng câu chữ đang hiện trong đó | Nếu thanh ghi "Phiên làm việc được lưu tự động trên máy này." thì nền phải xanh nhạt; nếu ghi "Trình duyệt không lưu được phiên tự động..." thì nền phải vàng nhạt. Trước đây nền luôn vàng ở cả hai trường hợp, nhìn như lúc nào cũng đang lỗi — giờ hai trường hợp phải khác màu nhau rõ ràng | CHƯA KIỂM TRA |
| 19 | Bước 3 dính đáy màn hình, không đè lên thẻ cuối | Thêm đủ ảnh (khoảng 15-20 ảnh trở lên, dùng ảnh bất kỳ trong folder mẫu, lặp lại nếu cần) để lưới ảnh ở Bước 2 dài hơn một màn hình, rồi cuộn chuột lên xuống nhiều lần, **cuộn hẳn xuống đến đáy thật của trang** (không dừng giữa chừng) | Khối "Xuất PDF" (Bước 3) luôn nằm cố định ở đáy cửa sổ trình duyệt trong lúc cuộn, nổi trên lưới ảnh, không bị cuộn trôi mất khỏi màn hình. Khi đã cuộn đến đáy thật: dòng thẻ ảnh cuối cùng **không** bị khối nổi này che khuất — cụ thể là nút `×` xoá ảnh của thẻ ở dòng cuối vẫn nhìn thấy rõ và bấm được, không bị khối "Xuất PDF" đè lên trên. Vì khối nổi không chiếm chỗ trong luồng trang, đây là chỗ dễ lộ ra hiện tượng đè khuất nhất | CHƯA KIỂM TRA |
| 20 | Chuyển tab không mất dữ liệu | Dán Summary và thêm vài ảnh ở trang Ảnh Check, sang trang Trộn PDF, rồi quay lại | Summary và toàn bộ ảnh phải còn nguyên, đúng thứ tự | CHƯA KIỂM TRA |
| 21 | Trộn hai PDF | Nạp hai file, bấm trộn, mở file kết quả | Tổng số trang bằng tổng hai file, thứ tự đúng thứ tự nạp | CHƯA KIỂM TRA |
| 22 | Xoá trang | Với tài liệu ghép 13 trang, nhập `2, 5-7`, xác nhận dòng dưới ghi giữ lại 9 trang, xuất ra và đếm | Đúng 9 trang, thiếu đúng bốn trang đó | CHƯA KIỂM TRA |
| 23 | Chuỗi sai bị chặn | Nhập `abc`, rồi `7-3`, rồi `99` | Mỗi lần phải hiện lỗi và nút trộn bị mờ | CHƯA KIỂM TRA |
| 24 | File hỏng | Đổi đuôi một file ảnh thành `.pdf` rồi nạp | Phải báo lỗi trên đúng dòng đó, các file khác vẫn trộn được bình thường | CHƯA KIỂM TRA |
| 25 | Chạy spike Worker/WebAssembly | Chạy `tools/spike-pdf-worker.html` (double-click, không qua server) và điền kết quả vào `docs/superpowers/plans/2026-08-21-spike-pdf-worker-ket-qua.md` | Mọi dòng trong file kết quả spike có kết quả thật (`OK`/`FAIL`), không còn `CHƯA CHẠY`, và mục "Kết luận" ở đó đã điền **khả thi** hay **ngõ cụt** cho thumbnail bằng `pdf.js` | CHƯA KIỂM TRA |

## Sau khi hoàn tất

- Thay từng ô `CHƯA KIỂM TRA` bằng `Đạt` hoặc `Không đạt` (kèm mô tả ngắn nếu không đạt).
- Ghi ngày làm và tên máy đã test ở đầu file này.
- Cập nhật `docs/superpowers/plans/2026-08-20-spike-ket-qua.md` cùng lúc — nó vẫn ghi
  `CHƯA CHẠY` ở mọi mục và cần chạy trên đúng máy, đúng buổi với checklist này.

---

## Phụ lục — những chỗ 15 mục trên KHÔNG chạm tới

Đợt review cuối chỉ ra một số đường code chưa từng chạy mà checklist này vẫn bỏ sót.
Không bắt buộc, nhưng nếu còn thời gian thì đây là chỗ đáng thử nhất, xếp theo mức rủi ro.

**1. Thả file trượt ra ngoài khung nét đứt.** Kéo một file ảnh rồi cố tình thả vào
tiêu đề trang hoặc vào giữa một thẻ ảnh, thay vì vào khung nét đứt. Trình duyệt
không được phép chuyển trang đi (mất sạch phiên làm việc), và cũng không được
thêm ảnh nào vào lưới — chỉ đơn giản là không có gì xảy ra.

**2. Ảnh hỏng khi xuất PDF.** Bỏ một file `.png` rỗng (0 byte) hoặc bị cắt cụt vào
folder rồi import và xuất PDF. Kỳ vọng: PDF **vẫn tải về được**, trang tương ứng
ghi `Image unreadable`, và có thông báo tiếng Việt cho biết Item nào bị lỗi.
Không được mất cả file PDF chỉ vì một ảnh hỏng.

**3. Folder có file bị Windows khoá.** Nếu tạo được tình huống này (file đang mở bởi
chương trình khác), **kéo-thả** folder đó vào công cụ — không dùng nút `Chọn folder`,
vì chỉ đường kéo-thả mới đếm được. Kỳ vọng: có cảnh báo cho biết bao nhiêu file bị
bỏ qua, để không âm thầm thiếu ảnh.

**4. Gõ tay vào ô Summary thay vì dán.** Mọi mục trên đều dùng `Ctrl+V`. Thử click vào
ô Summary và sửa tay vài ký tự khi lưới đang có 30+ ảnh: xem có giật lag rõ không,
và ô có bị nhảy vị trí cuộn mỗi khi gõ không. Sau đó gõ ký tự cuối rồi bấm `Xuất PDF`
ngay lập tức — PDF phải phản ánh nội dung vừa gõ, không phải nội dung trước đó.

**5. Đổi kiểu sắp xếp ngay trong hộp thoại xác nhận.** Mục 3 và 4 đổi kiểu sắp xếp ở
thanh công cụ *trước khi* chọn folder. Thử đổi ngay *trong* hộp thoại: danh sách xem
trước phải đổi thứ tự tại chỗ, và thứ tự thẻ nối vào lưới phải khớp đúng danh sách
đang hiện lúc bấm xác nhận.

**6. Bản ghi phiên hỏng.** Không kiểm tra được bằng thao tác thường — cần sửa dữ liệu
lưu trữ bằng công cụ dành cho lập trình viên. Bỏ qua, chỉ ghi ở đây cho đầy đủ.
