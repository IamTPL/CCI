# Công cụ tổng hợp ảnh Check → PDF

Một file HTML độc lập, chạy offline trong Chrome. Nhận bảng Summary dán từ Excel và
ảnh check, xuất ra PDF với mỗi check một trang theo đúng thứ tự Summary.

- Thiết kế: `docs/superpowers/specs/2026-08-20-custom-check-images-design.md`
- Kế hoạch triển khai: `docs/superpowers/plans/2026-08-20-custom-check-images.md`
- Hướng dẫn cho người dùng cuối: `docs/huong-dan-su-dung.md`
- Checklist nghiệm thu (chưa chạy, xem bên dưới): `docs/superpowers/plans/2026-08-20-nghiem-thu.md`

## Lệnh

```bash
npm install
npm run test     # unit test cho src/core
npx tsc --noEmit # kiểm tra kiểu, không sinh file
npm run build    # sinh dist/check-pdf-tool.html
```

## Cấu trúc

- `src/core/` — logic thuần, không đụng DOM, test bằng Vitest trên Node
- `src/app/` — lớp phụ thuộc trình duyệt: jsPDF, canvas, clipboard, IndexedDB, DOM
- `build.mjs` — esbuild bundle rồi nhét inline vào `src/template.html`

## Ràng buộc phải giữ

- Sản phẩm là **một file HTML**, chạy trên `file://`, **không request mạng**
- Không dùng File System Access API — ném `SecurityError` trên `file://`
- Chữ trong PDF chỉ dùng ASCII để khỏi phải nhúng font Unicode
- Sắp xếp tên file phải dùng `Intl.Collator` với `numeric: true`
- `images[]` chỉ nối thêm vào cuối; mapping là hàm thuần của thứ tự đó

## Spike môi trường chưa chạy — đọc trước khi đụng đến `session.ts`

`tools/spike.html` và `docs/superpowers/plans/2026-08-20-spike-ket-qua.md` tồn tại từ Task 1,
nhưng **spike này chưa từng được chạy** trên trình duyệt thật — không có agent nào trong dự án
này có trình duyệt để mở nó. Mọi ô kết quả trong file đó vẫn ghi `CHƯA CHẠY`.

Vì lý do đó, `src/app/session.ts` không dựa vào một kết quả spike đã ghi sẵn. Thay vào đó,
`probeStorage()` (đầu file `session.ts`) tự kiểm tra IndexedDB **lúc chạy thật**, ngay khi
`mountApp()` khởi động: mở database, ghi một `Blob` thăm dò, đọc lại, xoá đi, rồi trả `true`
hoặc `false`. Kết quả đó — không phải một giá trị hằng, không phải một cấu hình build — quyết
định công cụ dùng nhánh lưu tự động (IndexedDB, xem `saveState`/`loadState`) hay nhánh lưu tay
(`Lưu phiên ra file` / `Mở phiên từ file`, xem `exportSessionBlob`/`importSessionFile`).

Cả hai nhánh đã được viết và có trong bundle phát hành — không nhánh nào là "dự phòng chưa
xong". Một lập trình viên đến sau **không nên đi tìm một kết quả spike đã ghi lại**, vì kết
quả đó không tồn tại; hành vi thật của công cụ trên từng máy chỉ được quyết định khi
`probeStorage()` chạy trên đúng máy đó. Muốn biết máy nào rơi vào nhánh nào, chạy
`tools/spike.html` trên máy đó (xem dòng "IndexedDB ghi/doc Blob" — dòng ghi-rồi-đọc-lại, khác
với dòng "IndexedDB" phía trên nó chỉ báo có mở được database hay không) hoặc mở DevTools khi chạy
`check-pdf-tool.html` và xem thanh banner ở đầu trang.

## Phát hành

Chạy `npm run build`, gửi `dist/check-pdf-tool.html` cho người dùng qua Teams hoặc
thư mục dùng chung. Không có cơ chế tự cập nhật — phát hành bản mới bằng cách gửi file mới.

## Còn thiếu trước khi coi là xong hẳn

Cả **12 mục** nghiệm thu ở spec §10 — cộng thêm 3 mục rủi ro cao được bổ sung sau đó (kéo-thả
đổi thứ tự, ô trống ra trang "No image", lưu/mở phiên bằng file), tổng **15 mục** trong
`docs/superpowers/plans/2026-08-20-nghiem-thu.md` — đều cần mở `dist/check-pdf-tool.html`
bằng Chrome thật và tự tay làm. **Không mục nào** trong 15 mục đó được 86 test của Vitest bao
phủ. Bộ test chỉ
chạy các hàm thuần trong `src/core` trên Node, không đụng tới DOM; những phần mà chính 15 mục
đó kiểm tra — chữ trạng thái hiển thị trên trang, thứ tự trong hộp thoại xác nhận, kéo-thả sắp
lại thứ tự thẻ, lưới hiển thị mapping, lưu/mở phiên bằng file — chỉ tồn tại ở `src/app` và
không có test nào chạm tới. `tsc` và `npm run build` sạch cũng không nói lên gì về 15 mục này;
chúng chỉ xác nhận kiểu và bundle, không chạy trang trong trình duyệt.

Vì vậy 15 mục này và spike môi trường ở trên đều **chưa được ai chạy, kết quả còn để trống**.
Xem `docs/superpowers/plans/2026-08-20-nghiem-thu.md` để biết chính xác cần làm gì trên máy kế
toán viên trước khi phát hành bản đầu tiên — đừng coi test tự động là đã thay được bước này.
