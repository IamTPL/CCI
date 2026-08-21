# Thiết kế: Trang trộn và cắt PDF, và vỏ đa trang

**Ngày:** 2026-08-21
**Trạng thái:** Đã duyệt
**Liên quan:**
- `docs/superpowers/specs/2026-08-21-ui-refactor-astryx-design.md` — ngôn ngữ giao diện Astryx, vẫn áp dụng nguyên vẹn
- `docs/reference/astryx-design-system.md` — token và công thức component
- `.superpowers/pdf-libs-feasibility.md` — kết quả khảo sát thư viện, là cơ sở của mọi quyết định ở §3

---

## 1. Mục tiêu

Công cụ hiện có một trang duy nhất: ghép ảnh check thành PDF. Thêm **trang thứ hai** để trộn nhiều
file PDF thành một và xoá bớt trang, và biến thanh đỉnh thành **thanh điều hướng tính năng**.

Hai trang **độc lập hoàn toàn**. Không truyền dữ liệu qua lại.

Toàn bộ ràng buộc gốc giữ nguyên: một file HTML, chạy `file://`, **zero network request**,
cấm `innerHTML`, giao diện tiếng Việt.

---

## 2. Vì sao chưa có thumbnail

Người dùng muốn xem trước từng trang bằng ảnh. Khảo sát cho thấy làm ngay bây giờ là sai thời điểm:

**Chỗ mấu chốt chưa xác nhận được.** `pdf.js` bắt buộc phải có worker, và cách duy nhất để nhúng nó
vào một file chạy `file://` là dựng worker từ Blob URL. Về lý thuyết chạy được, nhưng không tìm được
tài liệu nào xác nhận đúng trường hợp `file://` trong Chrome — chỉ có suy luận gián tiếp.

**Rủi ro lỗi cứng đúng loại tài liệu của người dùng.** `pdf.js` cần một file WASM riêng để giải mã
ảnh **JBIG2** và JPX. Thiếu nó thì **ném lỗi**, không phải hiển thị xấu. JBIG2 là kiểu nén máy scan
và fax thường dùng, nên PDF check scan từ ngân hàng rất dễ rơi đúng vào đây.

**Chi phí.** File từ 764 KB lên ~3 MB ở mức tối thiểu, hoặc 5,5–7 MB nếu nhúng đủ WASM để không lỗi.

Nên bản này làm **hai bước**:

- **Bước 1 (spec này):** trộn và xoá trang bằng `pdf-lib`, thao tác theo số trang. Chạy được ngay,
  file lên khoảng 1,1 MB, không rủi ro nào. Kèm một trang spike để trả lời câu hỏi Blob worker.
- **Bước 2 (sau, nếu spike đạt):** gắn thumbnail bằng `pdf.js`.

Trang spike là một phần bắt buộc của bản này, không phải việc để sau.

---

## 3. Thư viện

Thêm đúng một dependency: **`pdf-lib`**. Thuần JavaScript, không worker, không tài nguyên tải lúc
chạy, không cần Node built-in. Dùng `PDFDocument.load`, `copyPages`, `removePage`, `save`.

Khảo sát cho biết nó tree-shake kém — dùng ít hay nhiều cũng kéo vào khoảng 350–430 KB. Chấp nhận.

**Không thêm `pdfjs-dist` ở bản này.**

---

## 4. Vỏ đa trang

Thanh đỉnh thành thanh điều hướng tính năng:

```
┌──────────────────────────────────────────────────────────────┐
│ CCI Tools  │ Ảnh Check → PDF │ Trộn PDF │      <slot của trang> │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│                    nội dung trang đang mở                    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

Ba phần:

- **Tên sản phẩm** — `CCI Tools`, chữ tĩnh
- **Tab tính năng** — hai mục, mục đang mở được đánh dấu bằng công thức "selected" của Astryx
  (`--color-neutral` làm nền, chữ đậm hơn), không phải gạch chân
- **Slot** — trang đang mở tự điền điều khiển riêng của nó vào đây. Trang ảnh check đặt badge trạng
  thái phiên và nút `Refresh` vào slot này; trang PDF hiện chưa dùng tới

### Vòng đời

Vỏ giữ biến `activeView`. Đổi tab thì vẽ lại vùng nội dung, **không đụng tới state của trang kia**.

State của mỗi trang là biến cấp module trong file của trang đó, nên nó sống qua việc chuyển tab.
Người dùng dán Summary, sang trang PDF, quay lại — mọi thứ còn nguyên.

Quan trọng: `mountApp` hiện làm hai việc trong một hàm — khởi tạo một lần (`probeStorage`,
`loadState`, gắn listener `paste` và `beforeunload`) và vẽ. Phải tách:

- **`initCheckView()`** — chạy **đúng một lần** lúc khởi động ứng dụng
- **`renderCheckView(container)`** — chạy mỗi lần trang được hiện

Nếu không tách, mỗi lần đổi tab sẽ dò lại storage và gắn thêm một listener `paste` nữa.

---

## 5. Trang trộn PDF

```
┌──────────────────────┬───────────────────────────────────────┐
│ FILE ĐÃ NẠP          │ [+ Chọn file PDF]                     │
│                      │ khung kéo-thả                         │
│ 1. hoa-don.pdf       │                                       │
│    4 trang · 1–4     │  Xoá trang: [ 2, 5-7          ]       │
│ 2. phu-luc.pdf       │  → giữ lại 9 / 13 trang               │
│    9 trang · 5–13    │                                       │
│                      │  Tên file: [ merged        ]          │
│ tổng 13 trang        │  [ Trộn và tải về ]                   │
└──────────────────────┴───────────────────────────────────────┘
```

Dùng lại đúng bố cục hai cột và mọi component của trang ảnh check. Không thêm phong cách mới.

### Luồng

1. Người dùng nạp một hoặc nhiều PDF, bằng nút chọn file hoặc kéo-thả
2. Mỗi file thành một dòng ở cột trái: tên, số trang, và **khoảng trang của nó trong tài liệu ghép**
3. Ghép theo đúng thứ tự nạp. Kéo-thả đổi thứ tự file **không có ở bản này**
4. Ô "Xoá trang" nhận số trang theo **đánh số của tài liệu đã ghép**, ví dụ `2, 5-7`
5. Dòng ngay dưới hiện số trang còn lại, cập nhật khi gõ
6. Bấm nút: ghép, bỏ các trang đã chọn, tải về

Việc hiện khoảng trang của từng file ở cột trái là thứ khiến cách nhập theo số trở nên dùng được —
không có nó thì người dùng phải tự cộng nhẩm.

### Xử lý lỗi

- File không phải PDF hoặc PDF hỏng: báo lỗi trên đúng dòng file đó, các file khác vẫn nạp bình thường
- PDF có mật khẩu: `pdf-lib` ném lỗi. Bắt lấy và báo rõ là file có mật khẩu
- Ô "Xoá trang" nhập sai: hiện lỗi dưới ô, không cho bấm nút
- Xoá hết mọi trang: chặn, vì một PDF rỗng không mở được

---

## 6. Phân tích chuỗi số trang — phần lõi test được

`src/core/page-ranges.ts`, thuần, không DOM, test bằng Vitest.

```ts
export type PageRangeResult = { pages: number[]; error: string | null }
export function parsePageRanges(input: string, maxPage: number): PageRangeResult
```

Quy tắc:

- `1-3, 7, 10-12` → `[1,2,3,7,10,11,12]`
- Ngăn cách bằng dấu phẩy; khoảng bằng `-` hoặc `–` (en dash, thứ Word hay tự đổi)
- Bỏ qua khoảng trắng thừa
- Kết quả **sắp tăng dần và loại trùng** — `3,1,2,2` → `[1,2,3]`
- Chuỗi rỗng → `{ pages: [], error: null }`
- Lỗi, mỗi trường hợp một thông báo tiếng Việt riêng: số 0 hoặc âm; số lớn hơn `maxPage`;
  khoảng ngược như `7-3`; ký tự không phải số

Đây là chỗ duy nhất trong tính năng này mà một lỗi âm thầm sẽ xoá nhầm trang, nên nó được viết
theo TDD và là phần duy nhất có test tự động.

---

## 7. Trang spike cho câu hỏi Blob worker

`tools/spike-pdf-worker.html` — một file độc lập, mở bằng cách double-click.

Nó thử: dựng một Worker cổ điển từ Blob URL, dựng một Worker kiểu module từ Blob URL, và báo từng
cái đạt hay hỏng kèm tên lỗi. Ghi rõ `location.protocol` và `origin` để biết đang chạy đúng môi trường.

Kết quả ghi vào `docs/superpowers/plans/2026-08-21-spike-pdf-worker-ket-qua.md`, mọi ô để
`CHƯA CHẠY` cho tới khi có người thật chạy.

Nếu Worker kiểu module chạy được trên `file://`, bước 2 khả thi. Nếu không, thumbnail bằng `pdf.js`
là ngõ cụt và phải tính đường khác.

---

## 8. Cấu trúc file

| File | Vai trò |
|---|---|
| `src/core/page-ranges.ts` | Phân tích chuỗi số trang. Thuần, có test |
| `src/app/shell.ts` | Thanh đỉnh, tab tính năng, chuyển trang |
| `src/app/pdf/pdf-ops.ts` | Bọc `pdf-lib`: nạp, đếm trang, ghép, bỏ trang, xuất |
| `src/app/pdf/pdf-view.ts` | Giao diện trang trộn PDF |
| `src/app/ui.ts` | Trang ảnh check. Tách `mountApp` thành init và render |
| `src/app/main.ts` | Gọi vỏ |
| `tools/spike-pdf-worker.html` | Trang spike |

`src/core/` giữ nguyên quy tắc: thuần, chạy được dưới Node, không DOM.

---

## 9. Ranh giới với trang ảnh check

Trang ảnh check đang chạy tốt và **không được hỏng**.

**Được phép:** tách `mountApp` thành `initCheckView` và `renderCheckView`; đổi `appRoot` từ `#app`
thành container do vỏ cấp; chuyển badge trạng thái phiên và nút `Refresh` sang slot của vỏ.

**Cấm:** sửa nội dung thân bất kỳ handler nào; thêm, bớt hay đổi thứ tự bất kỳ câu lệnh `state = ...`
nào (hiện có 12); sửa `src/core/` sẵn có, `session.ts`, `pdf-builder.ts`, `image-intake.ts`;
đổi bố cục hay nội dung file PDF check xuất ra.

---

## 10. Nghiệm thu

**Tự động:**

1. Test cho `page-ranges` phủ đủ các quy tắc ở §6, viết trước khi cài đặt
2. 86 test sẵn có vẫn xanh
3. `npx tsc --noEmit` sạch
4. `npm run build` thành công
5. Không có `innerHTML` trong `src/`
6. Không có `src=` hay `href=` trỏ ra ngoài trong file build
7. Diff của `src/app/ui.ts` không chứa thay đổi bên trong handler nào, và vẫn đúng 12 câu lệnh `state =`

**Bằng mắt trên máy thật** — thêm vào checklist sẵn có:

8. Đổi tab qua lại: state của cả hai trang còn nguyên, không mất Summary hay ảnh đã nạp
9. Nạp hai PDF, ghép, mở file kết quả: đúng tổng số trang, đúng thứ tự
10. Nhập `2, 5-7` vào ô xoá trang: số trang còn lại hiện đúng, file xuất ra thiếu đúng bốn trang đó
11. Nhập chuỗi sai như `abc` hoặc `7-3`: hiện lỗi, nút bị vô hiệu
12. Nạp một file không phải PDF: báo lỗi trên dòng đó, các file khác vẫn dùng được
13. `tools/spike-pdf-worker.html` chạy được và cho kết quả rõ ràng cho cả hai kiểu Worker
