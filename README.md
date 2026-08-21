# Công cụ tổng hợp ảnh Check → PDF

Một file HTML độc lập, chạy offline trong Chrome. Nhận bảng Summary dán từ Excel và
ảnh check, xuất ra PDF với mỗi check một trang theo đúng thứ tự Summary.

- Thiết kế: `docs/superpowers/specs/2026-08-20-custom-check-images-design.md`
- Kế hoạch triển khai: `docs/superpowers/plans/2026-08-20-custom-check-images.md`
- Kế hoạch trộn PDF (tính năng thêm sau, tab "Trộn PDF"): `docs/superpowers/plans/2026-08-21-pdf-merge-tool.md`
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
- `src/app/` — lớp phụ thuộc trình duyệt: jsPDF, pdf-lib, canvas, clipboard, IndexedDB, DOM
  (gồm cả `src/app/pdf/` cho tab "Trộn PDF")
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
định badge trạng thái phiên ở góc phải thanh trên cùng hiện "Đã lưu tự động" (xanh) hay
"Chưa lưu tự động" (vàng).

**Lưu ý đã đổi so với bản đầu:** kể từ commit `7580c91` (2026-08-21), các nút "Lưu phiên ra
file" / "Mở phiên từ file" đã bị gỡ khỏi UI. Hai hàm `exportSessionBlob`/`importSessionFile`
vẫn còn trong `session.ts` (dự phòng, có kèm ghi chú vì sao giữ lại) và vẫn nằm trong bundle
phát hành, nhưng **không còn nút nào gọi tới chúng** — nếu `probeStorage()` trả `false` trên
một máy, người dùng hiện không có cách nào trong UI để tự lưu/mở lại phiên làm việc; xem
`docs/huong-dan-su-dung.md` mục "Lưu phiên làm việc" để biết công cụ khuyên làm gì trong
trường hợp đó (xuất PDF ngay, đừng để dồn cả buổi). Một lập trình viên đến sau **không nên đi
tìm một kết quả spike đã ghi lại**, vì kết quả đó không tồn tại; hành vi thật của công cụ trên
từng máy chỉ được quyết định khi `probeStorage()` chạy trên đúng máy đó. Muốn biết máy nào rơi
vào nhánh nào, chạy `tools/spike.html` trên máy đó (xem dòng "IndexedDB ghi/doc Blob" — dòng
ghi-rồi-đọc-lại, khác với dòng "IndexedDB" phía trên nó chỉ báo có mở được database hay không)
hoặc mở `check-pdf-tool.html` và nhìn badge trạng thái phiên ở góc phải thanh trên cùng.

## Phát hành

Chạy `npm run build`, gửi `dist/check-pdf-tool.html` cho người dùng qua Teams hoặc
thư mục dùng chung. Không có cơ chế tự cập nhật — phát hành bản mới bằng cách gửi file mới.

## Còn thiếu trước khi coi là xong hẳn

Checklist nghiệm thu ở `docs/superpowers/plans/2026-08-20-nghiem-thu.md` hiện có **26 mục**
(lớn dần từ 12 mục gốc ở spec §10 qua nhiều đợt bổ sung — thêm rủi ro cao, thêm tab "Trộn PDF";
2 trong 26 mục đó — mục 14, 15 — không còn áp dụng vì tính năng đã bị gỡ, xem ghi chú tại đó).
Toàn bộ đều cần mở `dist/check-pdf-tool.html` bằng Chrome thật và tự tay làm. **Không mục nào**
trong số đó được 113 test của Vitest (10 file, `tests/*.test.ts`) bao phủ. Bộ test chủ yếu
chạy các hàm thuần trong `src/core` trên Node, không đụng tới DOM; hai file test gần đây
(`pdf-ops.test.ts`, `pdf-builder-format.test.ts`) cũng chạy trên Node và chạm tới vài hàm thuần
bên `src/app` (trộn/xoá trang PDF bằng `pdf-lib`, định dạng số tiền) — nhưng phần tương tác
thật trên trang (`src/app/ui.ts`, `src/app/shell.ts`, `src/app/pdf/pdf-view.ts`) — chữ trạng
thái hiển thị, thứ tự trong hộp thoại xác nhận, kéo-thả sắp lại thứ tự thẻ, lưới hiển thị
mapping, badge trạng thái phiên, trộn PDF trên trang thật — không có test nào chạm tới. `tsc`
và `npm run build` sạch cũng không nói lên gì về các mục đó; chúng chỉ xác nhận kiểu và bundle,
không chạy trang trong trình duyệt.

Vì vậy 26 mục này và cả hai spike môi trường (`tools/spike.html`,
`tools/spike-pdf-worker.html`) đều **chưa được ai chạy, kết quả còn để trống**. Xem
`docs/superpowers/plans/2026-08-20-nghiem-thu.md` để biết chính xác cần làm gì trên máy kế
toán viên trước khi phát hành bản đầu tiên — đừng coi test tự động là đã thay được bước này.
