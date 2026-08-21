# Hướng dẫn sử dụng — Công cụ tổng hợp ảnh Check → PDF

## Mở công cụ

Double-click file `check-pdf-tool.html`. Trình duyệt Chrome sẽ mở lên.
Không cần cài đặt gì, không cần mạng, dùng được cả khi đang bật VPN.

Nên lưu file vào một chỗ cố định trên máy, ví dụ Desktop, và ghim vào thanh tác vụ.

Trang có một thanh tab ở đầu: tab `Ảnh Check → PDF` (mở lên là thấy ngay, dùng để làm phần
dưới đây) và tab `Trộn PDF` (một công cụ nhỏ khác, xem mục riêng ở cuối bài này). Tab
`Ảnh Check → PDF` chia làm hai khung cuộn riêng, cuộn độc lập với nhau: khung **Summary**
bên trái và khung **Ảnh check** bên phải.

## Dán bảng Summary

1. Mở file Excel chứa danh sách check
2. Bôi đen vùng có ba cột `Item #`, `Number #`, `Amount` (kèm dòng tiêu đề cũng được)
3. Bấm `Ctrl+C`
4. Sang công cụ, bấm `Ctrl+V` vào ô Summary ở khung bên trái

Công cụ hiện ngay số dòng vừa nhận cạnh chữ "Summary" (ví dụ `7 dòng`), và ở khung bên phải
hiện số ảnh còn cần thêm (ví dụ `0 ảnh · 5 cần ảnh`).

Dòng `Total Checks` được tự bỏ. Dòng `Cash` không cần ảnh và không sinh trang trong PDF.

Bạn có thể sửa lại nội dung ô này bất cứ lúc nào — kể cả sau khi đã thêm ảnh ở khung bên phải —
mà không mất phần đã dán trước đó; công cụ luôn giữ nguyên chữ trong ô cho tới khi bạn tự sửa.

## Thêm ảnh check

Có bốn cách, dùng lẫn lộn thoải mái. **Thứ tự luôn theo đúng trình tự bạn thao tác.**

**Cách 1 — Chọn cả folder.** Bấm `Chọn folder`. Công cụ hiện danh sách ảnh theo thứ tự
sẽ được thêm vào để bạn kiểm tra trước khi đồng ý. Ngay trong hộp thoại đó có ô "Sắp xếp
theo" riêng — đổi thử ở đó và nhìn danh sách xếp lại ngay, không cần bấm `Huỷ` rồi chọn lại
folder từ đầu. Ưng thứ tự nào thì bấm `Thêm vào cuối danh sách` để xác nhận, hoặc `Huỷ` nếu
muốn bỏ cả việc thêm folder này.

**Cách 2 — Chọn từng file ảnh riêng lẻ.** Bấm `Chọn file ảnh` (nút cạnh `Chọn folder`) khi
bạn chỉ muốn lấy vài ảnh cụ thể trong một folder, không phải lấy cả folder. Giữ `Ctrl` khi bấm
chọn để chọn nhiều ảnh cùng lúc. Cách này đi qua đúng hộp thoại xác nhận như khi chọn folder,
kể cả ô "Sắp xếp theo" riêng của hộp thoại đó.

**Cách 3 — Chụp màn hình.** Bấm `Win+Shift+S`, khoanh vùng ảnh check trên web ngân hàng,
rồi bấm `Ctrl+V`. Không cần bấm ra ngoài ô Summary trước — công cụ tự nhận biết trong bộ nhớ
tạm đang có ảnh chứ không phải bảng Excel, và thêm ảnh vào đúng vị trí bất kể con trỏ đang ở
đâu trên trang.
(Ngoại lệ: nếu bạn vừa bôi đen và `Ctrl+C` một vùng bảng từ Excel — nhiều cột, nhiều dòng —
`Ctrl+V` luôn hiểu đó là một lần dán Summary, cho dù con trỏ đang ở đâu trên trang; công cụ
không thêm nó thành ảnh. Khi con trỏ đang ở trong ô Summary lúc đó, chữ sẽ dán vào ô như
bình thường; khi con trỏ ở chỗ khác, công cụ chỉ đơn giản bỏ qua lần dán đó thay vì lỡ thêm
một ảnh chụp màn hình Excel vào làm ảnh check.)

**Cách 4 — Kéo-thả.** Kéo ảnh thả vào khung nét đứt có ghi "Kéo-thả ảnh vào đây". Kéo-thả
**không dùng được cho cả một folder** — trình duyệt không cho phép trang đọc trực tiếp một
folder khi công cụ đang mở thẳng từ file trên máy (không qua mạng); nếu bạn thả một folder
vào, công cụ sẽ báo rõ điều này và nhắc dùng `Chọn folder` (Cách 1) thay thế.

### Chọn kiểu sắp xếp cho folder

Ô `Sắp xếp folder theo` ở khung "Ảnh check" bên phải có hai lựa chọn:

- **Tên file** (mặc định) — hiểu số đúng cách, nên `check (2)` đứng trước `check (10)`
- **Ngày tải về (cũ → mới)** — theo thứ tự bạn tải ảnh từ web ngân hàng

Ô này chỉ là lựa chọn **mặc định** cho lần chọn folder tiếp theo. Bạn không bắt buộc phải
đổi ở đây trước — hộp thoại xác nhận hiện ra sau khi chọn folder cũng có đúng ô "Sắp xếp
theo" này, đổi ngay trong đó và nhìn danh sách xếp lại trước mắt là được, không cần huỷ và
làm lại. Công cụ nhớ lựa chọn gần nhất bạn xác nhận trong hộp thoại để làm mặc định cho
lần sau.

Nếu ngân hàng đặt tên file lộn xộn, hãy tải ảnh tuần tự theo đúng thứ tự Summary rồi
chọn **Ngày tải về (cũ → mới)**. Cách này chắc chắn nhất.

### Kiểm tra và sửa

Mỗi thẻ trong lưới hiện ảnh cùng `Item #`, `Check #` và số tiền mà nó được gán.
Ảnh chụp từ web ngân hàng đã có sẵn số check và số tiền — nhìn hai chỗ có khớp nhau không.

- Sai thứ tự: kéo thẻ **thả lên đúng thẻ ở vị trí bạn muốn chuyển tới**. Thẻ đang kéo sẽ
  chuyển vào đúng chỗ đó, các thẻ nằm giữa vị trí cũ và vị trí mới sẽ dịch lại một bậc để
  nhường chỗ — không phải chỉ hai thẻ đổi chỗ cho nhau, nên nếu kéo một thẻ đi xa, nhiều thẻ
  khác cũng sẽ xịch số. Thả vào khung nét đứt hoặc vào khoảng trống giữa các thẻ sẽ không có
  tác dụng gì — phải thả trúng thẻ đích.
- Thừa ảnh: bấm dấu `×` góc trên bên phải thẻ
- Thiếu ảnh ở giữa danh sách (không phải ở cuối): công cụ hiện không còn nút tự tạo "ô trống"
  nữa. Nếu chỉ thiếu ảnh ở cuối danh sách, không cần làm gì — trang đó tự in "No image". Nếu
  thiếu ở giữa, cách giữ đúng thứ tự các ảnh còn lại là chụp tạm một vùng màn hình trống bất kỳ
  (`Win+Shift+S` vào một chỗ nền trắng) rồi dán vào đúng vị trí đó như một ảnh giữ chỗ, kéo nó
  về đúng chỗ thiếu — chỉ khác là trang đó sẽ in ra ảnh trắng, không in chữ "No image" như
  trước đây.

Nếu số ảnh nhiều hơn số check cần ảnh, công cụ báo *"Dư N ảnh không được dùng."* và làm mờ
các thẻ dư ở cuối lưới (chữ *"Không dùng đến"*). Đây không phải lỗi — chỉ là công cụ nhắc bạn
có ảnh chưa dùng tới. Bấm `×` xoá các thẻ dư để cảnh báo tự biến mất.

Nếu số ảnh ít hơn số check cần ảnh, công cụ báo *"Có N check cần ảnh nhưng mới nhận M ảnh
— thiếu (N-M)."* Bạn vẫn xuất PDF được, nhưng trang thiếu ảnh sẽ chỉ in chữ "No image".

## Xuất PDF

Ô "Tên file" và nút `Xuất PDF` nằm cố định ở đáy khung Summary bên trái — cuộn khung đó lên
xuống thế nào, hai thứ này vẫn luôn nhìn thấy được. Sửa tên file nếu muốn rồi bấm `Xuất PDF`.
File được tải về thư mục Downloads.

Mỗi check một trang, đầu trang ghi `Item #`, số check và số tiền. Nút `Xuất PDF` chỉ bấm
được khi đã có ít nhất một dòng khác Cash trong Summary.

Nếu trong lúc dựng PDF có một hoặc vài ảnh không mở được (file ảnh hỏng, bị lỗi), công cụ
**không dừng lại và không mất cả file PDF** — PDF vẫn được tải về đầy đủ, chỉ riêng trang của
(các) ảnh đó in chữ "Image unreadable" thay vì ảnh, và công cụ hiện thêm một thông báo liệt kê
đúng những `Item #` bị ảnh hưởng để bạn biết cần thay ảnh cho đúng check nào rồi xuất lại. Đây
là trường hợp khác với "No image": "No image" là trang của một ô trống chưa có ảnh; "Image
unreadable" là trang có ảnh nhưng công cụ không đọc nổi file đó.

## Trộn PDF

Bấm tab `Trộn PDF` ở đầu trang để chuyển sang một công cụ riêng, dùng khi cần ghép nhiều
file PDF thành một, hoặc bỏ vài trang khỏi bản ghép. Chuyển qua tab này rồi quay lại tab
`Ảnh Check → PDF` không làm mất Summary hay ảnh đang làm ở tab kia, và ngược lại — hai tab
độc lập với nhau.

1. Bấm `Chọn file PDF` hoặc kéo-thả các file PDF vào khung nét đứt. File được thêm theo
   đúng thứ tự đã chọn/kéo vào; khung bên trái liệt kê từng file kèm số trang và số thứ tự
   trang của nó trong bản ghép (ví dụ `12 trang · 1–12`), cùng tổng số trang ở dưới cùng.
2. Muốn bỏ vài trang thì gõ số trang hoặc khoảng trang vào ô "Xoá trang" — đánh số theo
   toàn bộ bản ghép (không phải đánh số lại theo từng file), ví dụ `2, 5-7` để bỏ trang 2 và
   các trang 5 đến 7. Dòng ngay dưới ô cho biết sẽ giữ lại bao nhiêu trang; nếu gõ sai (chữ
   không phải số, khoảng ngược, số trang không có thật) công cụ báo lỗi ngay tại đó.
3. Sửa tên file kết quả nếu muốn, rồi bấm `Trộn và tải về`. File PDF ghép được tải về
   Downloads.

Nếu một file bị lỗi (hỏng, có mật khẩu, hoặc không phải PDF thật dù đổi đuôi thành `.pdf`),
công cụ báo lỗi ngay trên dòng đó và vẫn nạp bình thường các file còn lại.

## Lưu phiên làm việc

Ở góc phải thanh trên cùng có một badge nhỏ cho biết công cụ có tự lưu được hay không:

- Chấm tròn xanh + chữ `Đã lưu tự động`: cứ đóng tab, mở lại là còn nguyên, không cần làm
  gì thêm.
- Chấm tròn vàng + chữ `Chưa lưu tự động`: máy này (hoặc trình duyệt đang dùng) không lưu
  được phiên làm việc tự động. Công cụ hiện **không còn** nút lưu phiên ra file để dự phòng
  cho trường hợp này — tốt nhất là làm xong việc gì thì xuất PDF ngay, đừng để dồn cả buổi
  rồi mới xuất, và đừng đóng tab hay tải lại trang giữa lúc đang làm.

Badge này có thể **tự đổi giữa lúc bạn đang làm việc** — ví dụ khi ổ đĩa máy gần đầy. Nếu
đang giữa buổi mà thấy badge đổi từ `Đã lưu tự động` sang `Chưa lưu tự động`, hãy tin vào
thông báo mới: xuất PDF ngay với những gì đã có, vì từ lúc đó công cụ không còn lưu lại gì
nếu tab bị đóng hay tải lại.

Làm xong một hồ sơ thì bấm `Refresh` (góc phải thanh trên cùng) để xoá sạch trước khi làm
hồ sơ tiếp theo — công cụ sẽ hỏi lại một lần "Xoá toàn bộ Summary và ảnh hiện tại?" trước khi
xoá.

## Giới hạn đã biết

- **Công cụ không tự biết ảnh nào là của check nào.** Nó chỉ xếp ảnh theo đúng thứ tự bạn
  thêm vào, rồi gán ảnh thứ 1 cho check cần ảnh đầu tiên, ảnh thứ 2 cho check thứ hai, và
  tiếp tục như vậy. Vì vậy lưới ảnh ở khung bên phải là nơi duy nhất giúp bạn phát hiện nhầm —
  luôn nhìn số check in trên thẻ và so với số check thấy trong ảnh trước khi xuất PDF.
- **Kéo thẻ thả vào khung nét đứt sẽ không di chuyển thẻ.** Muốn chuyển một thẻ tới vị trí
  khác, phải thả nó lên đúng thẻ đang chiếm vị trí đó — các thẻ ở giữa sẽ dịch lại một bậc,
  không phải chỉ hai thẻ tráo đổi cho nhau. Thả vào chỗ trống hay vào khung kéo-thả không có
  tác dụng gì.
- **Không còn nút tự tạo "ô trống" ở giữa lưới ảnh.** Xem cách giữ chỗ tạm bằng một ảnh
  trắng ở mục "Thêm ảnh check" phía trên.
- **Không còn nút lưu phiên ra file / mở phiên từ file.** Chỉ còn autosave — xem mục "Lưu
  phiên làm việc" phía trên.
- **Kéo-thả không dùng được cho cả một folder**, chỉ dùng được cho ảnh lẻ. Nếu bạn lỡ thả
  một folder vào, công cụ báo rõ đây là giới hạn của trình duyệt (không đọc trực tiếp được
  folder khi mở file từ ổ đĩa) và nhắc dùng nút **Chọn folder** (Cách 1) thay thế.
- **Một số file kéo-thả có thể bị Chrome từ chối đọc** (hiếm, ví dụ do quyền của Windows).
  Nếu vậy công cụ đếm và báo rõ số file bị bỏ qua bằng một hộp thoại cảnh báo, ngay trước
  khi hiện danh sách xác nhận. Nếu bạn dùng nút **Chọn folder** hoặc **Chọn file ảnh**
  (Cách 1, Cách 2), việc lọc file diễn ra trước khi tới công cụ nên không có báo riêng —
  vì vậy dù dùng cách nào, sau khi chọn xong luôn nhìn số ảnh hiện trong hộp thoại xác nhận
  và trong lưới xem có đủ như bạn mong đợi không.

## Xử lý sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| Dán Summary vào mà báo sai số dòng | Kiểm tra đã bôi đen đủ ba cột `Item #`, `Number #`, `Amount` chưa |
| Thứ tự ảnh trong folder không đúng | Đổi sang `Ngày tải về (cũ → mới)`, hoặc kéo thẻ thả lên đúng thẻ đích để sửa trực tiếp |
| Nút `Xuất PDF` bị mờ | Chưa dán Summary, hoặc mọi dòng đều là `Cash` |
| Thấy cảnh báo "Dư N ảnh không được dùng" | Không phải lỗi — xoá các thẻ mờ ở cuối lưới (dấu `×`) nếu ảnh đó thật sự không cần |
| Kéo thẻ thả vào khung nét đứt mà thẻ không di chuyển | Thả đúng lên thẻ ở vị trí đích, không thả vào khung nét đứt hay khoảng trống |
| Kéo-thả báo "Không đọc được folder vừa kéo-thả" | Kéo-thả không dùng được cho cả folder — bấm nút `Chọn folder` thay vào đó |
| Kéo-thả báo "Có N file... không đọc được" | Kiểm tra lại folder gốc (quyền Windows, file đang mở ở chương trình khác), thêm ảnh còn thiếu bằng `Chọn file ảnh`, rồi nhìn lại số ảnh trong lưới cho đủ |
| Sau khi xuất PDF, thấy thông báo "N ảnh không đọc được" | PDF vẫn tải về bình thường — mở file, tìm đúng các trang ghi "Image unreadable" theo `Item #` trong thông báo, thay ảnh cho những check đó rồi xuất lại |
| Không thấy nút "Lưu phiên ra file" / "Mở phiên từ file" nữa | Đã bỏ — công cụ giờ chỉ tự lưu (xem mục "Lưu phiên làm việc"). Nếu badge báo "Chưa lưu tự động", xuất PDF ngay, đừng chờ đến cuối buổi |
| Không thấy nút "Chèn ô trống vào cuối" nữa | Đã bỏ — xem cách giữ chỗ tạm bằng ảnh trắng ở mục "Thêm ảnh check" |
| Chrome báo trang bị quản trị viên chặn | Báo IT — cần bản đóng gói `.exe` thay thế |
