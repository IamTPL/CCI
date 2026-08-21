# Checklist nghiệm thu cuối — chưa có kết quả

**Chưa có agent nào trong dự án này chạy được bước nào ở dưới đây.** Toàn bộ 26 mục là kiểm
thử thủ công (2 trong đó — mục 14, 15 — không còn áp dụng vì tính năng đã bị gỡ, xem ngay tại
mục đó) cần mở `dist/check-pdf-tool.html` bằng Chrome thật, trên một máy thật — không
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
- Trang có một thanh tab ở đầu (`Ảnh Check → PDF` là tab mặc định khi mở trang, và `Trộn PDF`).
  Mục 1–19 dưới đây đều làm ở tab `Ảnh Check → PDF`: tab này chia làm hai khung cuộn độc lập —
  khung **Summary** bên trái (ô dán Summary, và phía dưới, dính đáy khung, là ô "Tên file" cùng
  nút `Xuất PDF`) và khung **Ảnh check** bên phải (nơi thêm ảnh, xem lưới thẻ ảnh, đọc cảnh báo
  và dòng trạng thái xuất PDF). Mục 20–25 chuyển sang tab `Trộn PDF`.

## Bảng kết quả

| # | Mục kiểm tra | Bước thực hiện | Kỳ vọng | Kết quả |
|---|---|---|---|---|
| 1 | Dán Summary mẫu 7 dòng | Dán bảng mẫu ở trên vào ô Summary trong khung bên trái (`Ctrl+V`) | Badge cạnh tiêu đề "Summary" (khung bên trái) hiện đúng "7 dòng". Badge cạnh tiêu đề "Ảnh check" (khung bên phải) hiện đúng "0 ảnh · 5 cần ảnh". Ngay trên lưới ảnh ở khung bên phải có banner đúng nguyên văn "File PDF sẽ có 5 trang. Các dòng Cash không sinh trang." — không còn dòng "Đã nhận N dòng..." như bản cũ | CHƯA KIỂM TRA |
| 2 | Amount có `$` và dấu phẩy | Trong Excel, đổi ô Amount của dòng Item #3 thành `$12,740.56` (định dạng tiền có dấu `$` và phẩy ngăn nghìn), dán lại bảng vào công cụ, sau đó thêm đủ ảnh để dòng đó có thẻ, và nhìn số tiền hiện trên thẻ trong khung "Ảnh check" bên phải, và trên đầu trang PDF | Số tiền hiện là `$12,740.56`, không phải chữ thô còn dấu `$`/`,` chưa xử lý, không phải lỗi/NaN | CHƯA KIỂM TRA |
| 3 | Import folder — sắp theo tên | Tạo một folder chứa 3 ảnh đặt tên chính xác `check (1).png`, `check (2).png`, `check (10).png`. Ở khung "Ảnh check" bên phải, để ô "Sắp xếp folder theo" ở giá trị mặc định "Tên file", bấm `Chọn folder`, chọn folder đó | Hộp thoại xác nhận liệt kê đúng thứ tự `check (1)`, `check (2)`, `check (10)` — **không** phải `(1), (10), (2)` | CHƯA KIỂM TRA |
| 4 | Import folder — sắp theo ngày | Dùng lại folder ở mục 3, nhưng trước khi bấm `Chọn folder`, đổi ô "Sắp xếp folder theo" sang "Ngày tải về (cũ → mới)". Trước đó, chỉnh lại ngày sửa đổi (Properties → Details, hoặc mở và lưu lại) của 3 file theo thứ tự cố ý khác thứ tự tên: ví dụ làm cho `check (10).png` có ngày sửa cũ nhất, rồi `check (1).png`, rồi `check (2).png` mới nhất | Hộp thoại xác nhận liệt kê theo đúng thứ tự ngày sửa đổi tăng dần (cũ → mới), tức `check (10)`, `check (1)`, `check (2)` trong ví dụ này — khác thứ tự bảng chữ cái | CHƯA KIỂM TRA |
| 5 | Kịch bản 3+2+2, xếp thứ tự và cảnh báo dư ảnh | (a) Dán bảng Summary mẫu ở trên. (b) Chuẩn bị folder A gồm 3 ảnh, folder B gồm 2 ảnh, và có 1 ảnh check để copy vào clipboard (chụp màn hình hoặc `Ctrl+C` một ảnh trong File Explorer). (c) Bấm `Chọn folder`, chọn folder A (3 ảnh), xác nhận. (d) Copy ảnh vào clipboard rồi bấm `Ctrl+V` hai lần liên tiếp (mỗi lần một ảnh riêng, hoặc cùng một ảnh hai lần) để dán 2 ảnh. (e) Bấm `Chọn folder`, chọn folder B (2 ảnh), xác nhận | Lưới hiện đúng 7 thẻ, đánh số 1–7 theo đúng thứ tự vừa làm ở trên (3 ảnh từ A, rồi 2 ảnh dán, rồi 2 ảnh từ B) | CHƯA KIỂM TRA |
| 6 | Mapping chỉ gán vào dòng non-Cash, và cảnh báo dư ảnh là đúng (không phải lỗi) | Tiếp tục từ mục 5, không đổi gì thêm | Thẻ 1 hiện `Item #3` / `Check #102`; thẻ 2 → `Item #4`/`#103`; thẻ 3 → `Item #5`/`#104`; thẻ 4 → `Item #6`/`#105`; thẻ 5 → `Item #7`/`#106`. Thẻ 6 và 7 hiện mờ, chữ "Không dùng đến". Phía trên lưới có cảnh báo đúng nguyên văn "Dư 2 ảnh không được dùng." — **đây là kết quả đúng, không phải lỗi cần sửa** | CHƯA KIỂM TRA |
| 7a | Xoá ảnh dư → cảnh báo biến mất | Tiếp tục từ mục 6: bấm dấu `×` ở góc thẻ 7, rồi bấm `×` ở thẻ 6 (thẻ số hiển thị có thể tự đánh lại số sau mỗi lần xoá — cứ xoá 2 thẻ mờ cuối cùng) | Sau khi xoá cả hai, cảnh báo "Dư ... ảnh không được dùng" biến mất. Lưới còn đúng 5 thẻ, khớp với 5 dòng cần ảnh (Item #3–#7), không còn thẻ mờ nào | CHƯA KIỂM TRA |
| 7b | Xoá bớt ảnh → cảnh báo thiếu ảnh | Từ trạng thái 5 thẻ ở mục 7a, xoá tiếp 1 thẻ bất kỳ (bấm `×`) | Xuất hiện cảnh báo đúng dạng "Có 5 check cần ảnh nhưng mới nhận 4 ảnh — thiếu 1." Nút `Xuất PDF` vẫn bấm được | CHƯA KIỂM TRA |
| 8 | Ảnh ngang và ảnh dọc đều vừa trang PDF | Thêm ít nhất một ảnh chụp theo chiều ngang (landscape, rộng hơn cao) và một ảnh theo chiều dọc (portrait, cao hơn rộng) vào danh sách, đủ để mỗi dòng cần ảnh có một ảnh, rồi bấm `Xuất PDF` và mở file PDF vừa tải về | Cả ảnh ngang và ảnh dọc đều nằm gọn trong vùng ảnh của trang, không bị kéo méo tỷ lệ, không tràn ra ngoài lề trang, không bị cắt xén | CHƯA KIỂM TRA |
| 9 | Badge trạng thái phiên (`probeStorage()`) | Ngay khi vừa mở công cụ, nhìn vào badge nhỏ ở góc phải thanh trên cùng (cạnh nút `Refresh`) | Badge hiện đúng một trong hai dạng: chấm tròn xanh + chữ "Đã lưu tự động", hoặc chấm tròn vàng (amber) + chữ "Chưa lưu tự động" — không hiện cả hai, không để trống, không còn là một câu văn dài như bản cũ. **Ghi lại máy này rơi vào nhánh nào**, và điền kết quả tương ứng vào dòng "IndexedDB ghi/doc Blob" trong `docs/superpowers/plans/2026-08-20-spike-ket-qua.md` | CHƯA KIỂM TRA |
| 10 | Chụp màn hình dán ảnh, con trỏ đang ở trong ô Summary | Bấm chuột vào trong ô Summary ở khung bên trái (để con trỏ nhấp nháy trong ô đó, chưa bấm ra ngoài). Bấm `Win+Shift+S`, khoanh vùng một ảnh bất kỳ trên màn hình, rồi bấm `Ctrl+V` **mà không bấm ra ngoài ô Summary trước** | Ảnh vừa chụp được thêm vào cuối lưới ảnh trong khung "Ảnh check" bên phải (số thứ tự lớn nhất hiện tại), chữ trong ô Summary không bị xoá hay đổi | CHƯA KIỂM TRA |
| 11 | Thứ tự trong hộp thoại xác nhận được giữ nguyên sau khi nối vào | Import một folder có nhiều hơn 1 ảnh, nhìn kỹ thứ tự trong hộp thoại xác nhận trước khi bấm `Thêm vào cuối danh sách`, ghi lại thứ tự đó, bấm xác nhận, rồi so với thứ tự thật trong lưới | Thứ tự các thẻ mới trong lưới đúng y như thứ tự đã hiện trong hộp thoại — không bị xáo lại | CHƯA KIỂM TRA |
| 12 | PDF xuất ra đúng 5 trang, đúng thứ tự, header và footer đúng | Từ trạng thái 5 thẻ đã dọn sạch ảnh dư ở mục 7a (5 thẻ khớp đúng 5 dòng Item #3–#7), bấm `Xuất PDF`, mở file PDF. **Ghi chú riêng cho mục này:** 5 ảnh mẫu không đủ để biết công cụ chịu được khối lượng thật. Làm lại một lần nữa với một bộ Summary + ảnh thật khoảng 33 dòng (kích cỡ một bộ check thật một kỳ) — mở Trình quản lý tác vụ của Chrome (Shift+Esc) trước khi bấm `Xuất PDF`, để ý ô nhớ (Memory) của tab tăng bao nhiêu và bấm xong mất bao lâu mới tải PDF về, vì luồng 33 trang chưa từng được chạy thực tế | File mở được bằng trình đọc PDF thường (Edge, Adobe, Chrome). Đúng 5 trang. Trang 1 header "Item #3 · Check #102 · $12,740.56" (hoặc số tiền đã sửa ở mục 2 nếu còn áp dụng), footer "Page 1 of 5"; trang 5 footer "Page 5 of 5". Thứ tự trang đúng Item #3→#7 tăng dần, ảnh trên mỗi trang khớp với ảnh đã gán cho thẻ đó trong khung "Ảnh check" bên phải. Với bộ 33 ảnh: xuất xong trong một khoảng thời gian hợp lý (không treo tab), bộ nhớ tab không tăng vọt bất thường, và PDF vẫn đúng 33 trang, đúng thứ tự | CHƯA KIỂM TRA |
| 13 | Kéo-thả đổi thứ tự thẻ — thẻ dừng đúng vị trí đích, mọi nhãn cập nhật theo | Chuẩn bị 5 ảnh chụp check thật, khác nhau và phân biệt được bằng mắt (ví dụ 5 ảnh chụp từ web ngân hàng, mỗi ảnh có số check hiển thị rõ trong ảnh) — không dùng ảnh chụp bất kỳ như ở mục "Chuẩn bị chung", vì mục này cần theo dõi từng ảnh đi đâu. Dán lại bảng Summary mẫu, thêm đúng 5 ảnh này theo thứ tự bất kỳ để chúng khớp Item #3–#7 (thẻ 1→Item #3 … thẻ 5→Item #7). Trước khi kéo, ghi lại: ảnh nào đang ở thẻ 1. Kéo thẻ 1 rồi thả **lên đúng thẻ 5** | Ảnh vừa kéo (trước đó ở thẻ 1) giờ nằm ở thẻ 5, tức vị trí cuối; 4 ảnh còn lại dịch lên mỗi ảnh một bậc (ảnh cũ ở thẻ 2 giờ ở thẻ 1, v.v.). Số thứ tự góc thẻ vẫn chạy đúng 1..5 liên tục, không nhảy số hay trùng số. Sau đó nhìn từng thẻ một: đọc số check in trên chính ảnh trong thẻ, so với `Check #` in trong phần chữ của thẻ đó — cả 5 thẻ phải khớp đúng, kể cả thẻ 1 và thẻ 5 (hai thẻ vừa đổi chỗ). Đây là bước kiểm tra quan trọng nhất: nếu một ảnh bị kéo nhầm mà không ai đọc lại số check trên ảnh, PDF xuất ra sẽ sai lặng lẽ | CHƯA KIỂM TRA |
| 14 | ~~Ô trống ở giữa lưới ra đúng trang "No image"~~ — **KHÔNG CÒN ÁP DỤNG** (gỡ bỏ 2026-08-21, commit `7580c91`) | Nút `Chèn ô trống vào cuối` đã bị gỡ khỏi giao diện — không còn cách nào trong UI để tự tạo một ô trống mới. (Phần code vẽ ô trống cho các phiên đã lưu từ trước vẫn còn trong `renderCard`/`buildMapping`, nhưng không có đường tạo ô trống mới trong bản hiện tại.) Mục này không thể thực hiện được nữa — không cần làm, đừng tưởng bị bỏ sót | Không áp dụng — không có bước nào để làm | CHƯA KIỂM TRA |
| 15 | ~~Lưu phiên ra file, bắt đầu phiên mới, mở lại từ file — dữ liệu về lại y nguyên~~ — **KHÔNG CÒN ÁP DỤNG** (gỡ bỏ 2026-08-21, commit `7580c91`) | Các nút `Lưu phiên ra file` và `Mở phiên từ file` đã bị gỡ khỏi giao diện. Nút xoá phiên còn lại đổi tên từ "Bắt đầu phiên mới" thành `Refresh` (hành vi giữ nguyên, không liên quan tới lưu/mở file thủ công) — xem mục 9 cho cơ chế lưu tự động hiện còn lại duy nhất. Không còn cách nào trong UI để lưu phiên ra file rồi mở lại, nên mục này không thể thực hiện được nữa — không cần làm, đừng tưởng bị bỏ sót | Không áp dụng — không có bước nào để làm | CHƯA KIỂM TRA |
| 16 | Chữ tiếng Việt không vỡ dấu, đúng font | Mở `dist/check-pdf-tool.html` bằng Chrome, đọc lướt toàn bộ chữ trên cả hai tab ("Ảnh Check → PDF" và "Trộn PDF"): tiêu đề trang, tên tab, tiêu đề từng khung ("Summary", "Ảnh check", "File đã nạp", "Trộn PDF"), chữ trên các nút, chữ trong khung kéo-thả, badge trạng thái phiên | Không có ký tự hộp vuông nào, và không có dấu tiếng Việt nào bị tách rời khỏi chữ cái — ở bất kỳ dòng chữ nào trên trang. Ngoài ra, nhìn kiểu chữ: phải là một font hiện đại, nét mảnh, kiểu "variable font" (giống Segoe UI Variable) — **không** phải rơi về một font nặng nề, kiểu cũ (ví dụ Times New Roman hoặc một Segoe UI thô, nét đậm hơn hẳn). Trang chưa từng được mở bằng trình duyệt thật, và font chỉ được gọi theo tên (không nhúng file), nên đây là lần đầu biết chữ có hiện đúng font hay bị rơi về font dự phòng | CHƯA KIỂM TRA |
| 17 | Vòng focus thấy rõ khi đi bằng phím Tab | Bấm chuột vào đầu trang cho chắc không có ô nào đang được chọn, rồi bấm phím Tab liên tục, đi hết qua từng nút, ô nhập và ô chọn trên trang | Mỗi nút, ô nhập và ô chọn khi được chọn bằng Tab đều hiện viền xanh và một quầng sáng xanh nhạt quanh nó. Không có phần tử nào nhận focus mà không thấy dấu hiệu gì trên màn hình | CHƯA KIỂM TRA |
| 18 | Badge trạng thái phiên đúng màu | Ngay khi vừa mở công cụ (chưa thao tác gì), nhìn màu của chấm tròn nhỏ (dot) bên trong badge trạng thái phiên ở góc phải thanh trên cùng, và đọc đúng chữ đang hiện cạnh nó | Nếu badge ghi "Đã lưu tự động" thì chấm tròn phải màu xanh lá; nếu ghi "Chưa lưu tự động" thì chấm tròn phải màu vàng (amber). Nền của cả khối badge luôn là một khối màu xám trung tính giống nhau ở cả hai trường hợp — chỉ riêng màu chấm tròn là khác nhau. Trước đây cả thanh luôn có nền vàng ở cả hai trường hợp, nhìn như lúc nào cũng đang lỗi — giờ phải phân biệt được hai trường hợp qua màu chấm tròn, không phải qua màu nền | CHƯA KIỂM TRA |
| 19 | Khối Xuất PDF dính đáy khung Summary bên trái, không đè lên dòng cuối bảng Summary | Dán một bảng Summary có khoảng 30 dòng trở lên (dùng dữ liệu Excel thật nếu có, hoặc thêm nhiều dòng vào bảng mẫu ở trên trước khi dán) để bảng Summary hiện trong khung bên trái dài hơn chính khung đó, rồi cuộn chuột **trong khung Summary bên trái** (không phải khung "Ảnh check" bên phải) lên xuống nhiều lần, **cuộn hẳn xuống đến đáy thật của khung đó** (không dừng giữa chừng) | Khối gồm ô "Tên file" và nút `Xuất PDF` luôn nằm cố định ở đáy khung Summary bên trái trong lúc cuộn, nổi trên bảng Summary, không bị cuộn trôi mất khỏi khung. Khi đã cuộn đến đáy thật của khung: dòng cuối bảng Summary (dòng "Tổng") **không** bị khối nổi này che khuất — nhìn thấy rõ toàn bộ dòng đó. Vì hai khung cuộn độc lập với nhau, khối Xuất PDF chỉ nằm trong khung bên trái — không đè lên bất kỳ thẻ ảnh nào ở khung bên phải | CHƯA KIỂM TRA |
| 20 | Chuyển tab không mất dữ liệu | Ở tab "Ảnh Check → PDF", dán Summary mẫu và thêm vài ảnh, bấm sang tab "Trộn PDF", rồi bấm lại tab "Ảnh Check → PDF" | Summary và toàn bộ ảnh phải còn nguyên, đúng thứ tự như trước khi chuyển tab | CHƯA KIỂM TRA |
| 21 | Trộn hai PDF | Ở tab "Trộn PDF", bấm `Chọn file PDF` (hoặc kéo-thả) để nạp hai file PDF bất kỳ (mỗi file nhiều hơn 1 trang), để ô "Xoá trang" trống, bấm `Trộn và tải về`, mở file PDF vừa tải về | Tổng số trang của file kết quả bằng tổng số trang hai file gốc cộng lại, thứ tự trang đúng theo thứ tự đã nạp hai file (file nạp trước ở trước) | CHƯA KIỂM TRA |
| 22 | Xoá trang | Nạp đủ file PDF để khung bên trái hiện đúng `Tổng 13 trang`, gõ `2, 5-7` vào ô "Xoá trang", đọc dòng trạng thái ngay dưới ô đó, bấm `Trộn và tải về`, mở file kết quả và đếm số trang | Dòng trạng thái hiện đúng nguyên văn `Giữ lại 9 / 13 trang`. File kết quả đúng 9 trang, thiếu đúng 4 trang đã xoá (2, 5, 6, 7) | CHƯA KIỂM TRA |
| 23 | Chuỗi sai bị chặn | Vẫn ở ô "Xoá trang" (còn 13 trang như mục 22), xoá hết nội dung ô rồi gõ lần lượt từng chuỗi sau, đọc lại thông báo sau mỗi lần: `abc`, rồi `7-3`, rồi `99` | Mỗi lần gõ đều hiện đúng một dòng lỗi tương ứng (`Không hiểu "abc". Chỉ nhận số trang và khoảng, ví dụ 1-3, 7.`; `Khoảng "7-3" ngược — số đầu phải nhỏ hơn số cuối.`; `Tài liệu chỉ có 13 trang, không có trang 99.`) và nút `Trộn và tải về` bị mờ, không bấm được | CHƯA KIỂM TRA |
| 24 | File hỏng | Đổi đuôi một file ảnh (.jpg/.png) thành `.pdf`, bấm `Chọn file PDF` và nạp file đó cùng lúc với 1-2 file PDF hợp lệ khác | Hiện banner cảnh báo đúng dạng `<tên file đã đổi đuôi>: Không đọc được file này — có thể không phải PDF hoặc đã hỏng.`, các file PDF hợp lệ khác vẫn được nạp vào danh sách bên trái và trộn được bình thường | CHƯA KIỂM TRA |
| 25 | Chạy spike Worker/WebAssembly | Chạy `tools/spike-pdf-worker.html` (double-click, không qua server) và điền kết quả vào `docs/superpowers/plans/2026-08-21-spike-pdf-worker-ket-qua.md` | Mọi dòng trong file kết quả spike có kết quả thật (`OK`/`FAIL`), không còn `CHƯA CHẠY`, và mục "Kết luận" ở đó đã điền **khả thi** hay **ngõ cụt** cho thumbnail bằng `pdf.js` | CHƯA KIỂM TRA |

## Sau khi hoàn tất

- Thay từng ô `CHƯA KIỂM TRA` bằng `Đạt` hoặc `Không đạt` (kèm mô tả ngắn nếu không đạt).
- Ghi ngày làm và tên máy đã test ở đầu file này.
- Cập nhật `docs/superpowers/plans/2026-08-20-spike-ket-qua.md` cùng lúc — nó vẫn ghi
  `CHƯA CHẠY` ở mọi mục và cần chạy trên đúng máy, đúng buổi với checklist này.

---

## Phụ lục — những chỗ 26 mục trên KHÔNG chạm tới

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
