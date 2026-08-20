# Hướng dẫn sử dụng — Công cụ tổng hợp ảnh Check → PDF

## Mở công cụ

Double-click file `check-pdf-tool.html`. Trình duyệt Chrome sẽ mở lên.
Không cần cài đặt gì, không cần mạng, dùng được cả khi đang bật VPN.

Nên lưu file vào một chỗ cố định trên máy, ví dụ Desktop, và ghim vào thanh tác vụ.

## Bước 1 — Dán bảng Summary

1. Mở file Excel chứa danh sách check
2. Bôi đen vùng có ba cột `Item #`, `Number #`, `Amount` (kèm dòng tiêu đề cũng được)
3. Bấm `Ctrl+C`
4. Sang công cụ, bấm `Ctrl+V` vào ô lớn ở Bước 1

Công cụ sẽ báo ví dụ: *Đã nhận 7 dòng · 2 dòng Cash (bỏ qua) · 5 check cần ảnh*

Dòng `Total Checks` được tự bỏ. Dòng `Cash` không cần ảnh và không sinh trang trong PDF.

Bạn có thể sửa lại nội dung ô này bất cứ lúc nào — kể cả sau khi đã thêm ảnh ở Bước 2 —
mà không mất phần đã dán trước đó; công cụ luôn giữ nguyên chữ trong ô cho tới khi bạn tự sửa.

## Bước 2 — Thêm ảnh check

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

**Cách 4 — Kéo-thả.** Kéo folder hoặc ảnh thả vào khung nét đứt có ghi
"Kéo-thả folder hoặc ảnh vào đây".

### Chọn kiểu sắp xếp cho folder

Ô `Sắp xếp ảnh trong folder theo` ở thanh công cụ Bước 2 có hai lựa chọn:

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
- Thiếu ảnh ở giữa: bấm `Chèn ô trống vào cuối` rồi kéo ô trống về đúng chỗ (thả lên
  đúng thẻ ở vị trí đích, như trên)

Nếu số ảnh nhiều hơn số check cần ảnh, công cụ báo *"Dư N ảnh không được dùng."* và làm mờ
các thẻ dư ở cuối lưới (chữ *"Không dùng đến"*). Đây không phải lỗi — chỉ là công cụ nhắc bạn
có ảnh chưa dùng tới. Bấm `×` xoá các thẻ dư để cảnh báo tự biến mất.

Nếu số ảnh ít hơn số check cần ảnh, công cụ báo *"Có N check cần ảnh nhưng mới nhận M ảnh
— thiếu (N-M)."* Bạn vẫn xuất PDF được, nhưng trang thiếu ảnh sẽ chỉ in chữ "No image".

## Bước 3 — Xuất PDF

Sửa tên file nếu muốn rồi bấm `Xuất PDF`. File được tải về thư mục Downloads.

Mỗi check một trang, đầu trang ghi `Item #`, số check và số tiền. Nút `Xuất PDF` chỉ bấm
được khi đã có ít nhất một dòng khác Cash trong Summary.

Nếu trong lúc dựng PDF có một hoặc vài ảnh không mở được (file ảnh hỏng, bị lỗi), công cụ
**không dừng lại và không mất cả file PDF** — PDF vẫn được tải về đầy đủ, chỉ riêng trang của
(các) ảnh đó in chữ "Image unreadable" thay vì ảnh, và công cụ hiện thêm một thông báo liệt kê
đúng những `Item #` bị ảnh hưởng để bạn biết cần thay ảnh cho đúng check nào rồi xuất lại. Đây
là trường hợp khác với "No image": "No image" là trang của một ô trống chưa có ảnh; "Image
unreadable" là trang có ảnh nhưng công cụ không đọc nổi file đó.

## Lưu phiên làm việc

Thanh màu ở đầu trang cho biết công cụ có tự lưu được hay không.

- Nếu ghi `Phiên làm việc được lưu tự động trên máy này.`: cứ đóng tab, mở lại là còn nguyên,
  không cần làm gì thêm.
- Nếu ghi `Trình duyệt không lưu được phiên tự động. Hãy bấm "Lưu phiên" trước khi đóng tab.`:
  bấm `Lưu phiên ra file` trước khi đóng tab, lần sau bấm `Mở phiên từ file` để làm tiếp.

Thông điệp này có thể **tự đổi giữa lúc bạn đang làm việc** — ví dụ khi ổ đĩa máy gần đầy.
Nếu đang giữa buổi mà thấy thanh đổi từ "được lưu tự động" sang "không lưu được phiên tự động",
hãy tin vào thông báo mới: từ lúc đó, bấm `Lưu phiên ra file` trước khi đóng tab, đừng chỉ
trông chờ vào tự lưu như lúc đầu buổi nữa.

Làm xong một hồ sơ thì bấm `Bắt đầu phiên mới` để xoá sạch trước khi làm hồ sơ tiếp theo.

## Giới hạn đã biết

- **Công cụ không tự biết ảnh nào là của check nào.** Nó chỉ xếp ảnh theo đúng thứ tự bạn
  thêm vào, rồi gán ảnh thứ 1 cho check cần ảnh đầu tiên, ảnh thứ 2 cho check thứ hai, và
  tiếp tục như vậy. Vì vậy lưới xem trước ở Bước 2 là nơi duy nhất giúp bạn phát hiện nhầm —
  luôn nhìn số check in trên thẻ và so với số check thấy trong ảnh trước khi xuất PDF.
- **Kéo thẻ thả vào khung nét đứt sẽ không di chuyển thẻ.** Muốn chuyển một thẻ tới vị trí
  khác, phải thả nó lên đúng thẻ đang chiếm vị trí đó — các thẻ ở giữa sẽ dịch lại một bậc,
  không phải chỉ hai thẻ tráo đổi cho nhau. Thả vào chỗ trống hay vào khung kéo-thả không có
  tác dụng gì.
- **Một số folder có file mà Chrome không đọc được** (ví dụ do quyền của Windows). Nếu bạn
  **kéo-thả** folder đó vào (Cách 4), công cụ đếm và báo rõ số file bị bỏ qua bằng một hộp
  thoại cảnh báo, ngay trước khi hiện danh sách xác nhận. Nếu bạn dùng nút **Chọn folder**
  hoặc **Chọn file ảnh** (Cách 1, Cách 2), việc lọc file diễn ra trước khi tới công cụ nên
  không có báo riêng — vì vậy dù dùng cách nào, sau khi chọn xong luôn nhìn số ảnh hiện
  trong hộp thoại xác nhận và trong lưới xem có đủ như bạn mong đợi không.

## Xử lý sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| Dán Summary vào mà báo sai số dòng | Kiểm tra đã bôi đen đủ ba cột `Item #`, `Number #`, `Amount` chưa |
| Thứ tự ảnh trong folder không đúng | Đổi sang `Ngày tải về (cũ → mới)`, hoặc kéo thẻ thả lên đúng thẻ đích để sửa trực tiếp |
| Nút `Xuất PDF` bị mờ | Chưa dán Summary, hoặc mọi dòng đều là `Cash` |
| Thấy cảnh báo "Dư N ảnh không được dùng" | Không phải lỗi — xoá các thẻ mờ ở cuối lưới (dấu `×`) nếu ảnh đó thật sự không cần |
| Kéo thẻ thả vào khung nét đứt mà thẻ không di chuyển | Thả đúng lên thẻ ở vị trí đích, không thả vào khung nét đứt hay khoảng trống |
| Kéo-thả folder báo "Có N file... không đọc được" | Kiểm tra lại folder gốc (quyền Windows, file đang mở ở chương trình khác), thêm ảnh còn thiếu bằng `Chọn file ảnh`, rồi nhìn lại số ảnh trong lưới cho đủ |
| Sau khi xuất PDF, thấy thông báo "N ảnh không đọc được" | PDF vẫn tải về bình thường — mở file, tìm đúng các trang ghi "Image unreadable" theo `Item #` trong thông báo, thay ảnh cho những check đó rồi xuất lại |
| Chrome báo trang bị quản trị viên chặn | Báo IT — cần bản đóng gói `.exe` thay thế |
