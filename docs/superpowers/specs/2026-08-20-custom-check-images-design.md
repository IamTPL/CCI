# Thiết kế: Công cụ tổng hợp ảnh Check thành PDF

**Ngày:** 2026-08-20
**Trạng thái:** Đã duyệt
**Nguồn requirement:** `tmp/custom_check_image.xlsx`, sheet "Customs check images WBS"

---

## 1. Bối cảnh và mục tiêu

Kế toán viên hiện phải làm thủ công: tải ảnh check từ website ngân hàng, đặt tên từng ảnh,
sắp xếp đúng thứ tự, rồi ghép thành file PDF để lưu hồ sơ. Mỗi kỳ xử lý 55 client.

Công cụ này tự động hoá phần sắp xếp và ghép PDF.

**Phạm vi:** Nhận bảng Summary (dán từ Excel) + ảnh check (import/paste), xuất ra một file PDF
với mỗi check trên một trang, đúng thứ tự Summary.

**Ngoài phạm vi:** Không tải ảnh từ web ngân hàng. Không lưu ảnh vào thư mục hệ thống.
Không tích hợp với hệ thống nội bộ công ty.

---

## 2. Ràng buộc

| Ràng buộc | Hệ quả thiết kế |
|---|---|
| User bật VPN của ngân hàng khi làm việc → không truy cập được server công ty | Công cụ phải chạy 100% offline, không gọi mạng |
| Máy user không được cài phần mềm (chỉ chạy được `.exe` portable) | Ưu tiên giải pháp không cần cài đặt |
| Trình duyệt có sẵn: Google Chrome | Được phép dùng API riêng của Chromium |
| User chụp màn hình bằng `Win+Shift+S` rồi dán vào công cụ | Phải nhận ảnh từ clipboard |
| Ảnh chụp không đồng nhất kích thước | PDF phải co ảnh giữ tỷ lệ, không cắt/méo |
| Chỉ cần output là file PDF | Không cần ghi file vào thư mục tuỳ ý |

---

## 3. Quyết định kiến trúc

### 3.1 Hình thái sản phẩm: một file HTML duy nhất

Sản phẩm là **một file `.html` khoảng 2 MB**, user double-click mở bằng Chrome (giao thức `file://`).
Toàn bộ JavaScript và CSS được nhúng inline. Không server, không cài đặt, không gọi mạng.

**Lý do chọn:** Vì output chỉ cần là file PDF, mọi nhu cầu ghi đĩa tuỳ ý biến mất. Không còn lý do
kỹ thuật nào bắt buộc phải dùng Electron hay local server. File HTML có chi phí phát hành thấp nhất
(gửi qua Teams/shared drive), không bị antivirus/SmartScreen chặn, không cần code-signing,
không cần cơ chế cập nhật.

**Đường lui:** Toàn bộ logic nằm trong HTML/JS. Nếu sau này phát sinh nhu cầu ghi thẳng vào thư mục
mạng, có thể bọc chính file này vào Electron mà không phải viết lại.

### 3.2 Khả năng đã kiểm chứng trên `file://`

| Khả năng | Kết quả | Ghi chú |
|---|---|---|
| Sự kiện `paste` nhận ảnh từ clipboard | Dùng được | Không cần xin quyền; Ctrl+V được coi là user consent |
| `<input type="file" webkitdirectory>` | Dùng được | **Thứ tự trả về KHÔNG đảm bảo** — xem §5 |
| Kéo-thả folder qua `webkitGetAsEntry()` | Dùng được | |
| Tải file về qua `<a download>` + blob URL | Dùng được | `blob:`/`data:` là ngoại lệ của same-origin |
| File System Access API (`showDirectoryPicker`) | **Không dùng được** | `SecurityError` do opaque origin. Không cần đến |
| `navigator.clipboard.read()` | Không đáng tin | Dùng sự kiện `paste` thay thế |
| IndexedDB | **Chưa xác định** | Phải spike — xem §8.1 |

---

## 4. Mô hình dữ liệu

```ts
type SummaryRow = {
  itemNo: string          // "1", "2", ... giữ nguyên chuỗi từ Excel
  numberNo: string        // "Cash" | "102" | ...
  amount: number | null   // 12740.56
  amountRaw: string       // "12,740.56" — giữ nguyên để hiển thị
  isCash: boolean         // numberNo.trim().toLowerCase() === 'cash'
}

type CheckImage =
  | {
      kind: 'image'
      id: string          // uuid
      blob: Blob
      fileName: string    // "check (1).png" | "Ảnh dán 14:32"
      lastModified: number | null
      source: 'folder' | 'files' | 'paste' | 'drop'
      width: number
      height: number
    }
  | { kind: 'gap'; id: string }   // ô trống do user chèn khi thiếu ảnh

type AppState = {
  summary: SummaryRow[]
  images: CheckImage[]    // append-only; thứ tự chính là thứ tự nhập
  folderSortMode: 'name' | 'date'
  pdfFileName: string
}
```

---

## 5. Đảm bảo thứ tự ảnh — phần lõi

### 5.1 Nguyên tắc

`images[]` là **danh sách chỉ nối thêm vào cuối**. Không bao giờ sắp xếp lại toàn cục.

| Thao tác của user | Xử lý |
|---|---|
| Import 1 folder | Đọc hết ảnh → sắp xếp **trong lô đó** → nối vào cuối |
| Chọn nhiều file cùng lúc | Sắp xếp trong lô → nối vào cuối |
| Dán ảnh (`Ctrl+V`) | Nối 1 phần tử vào cuối |
| Kéo-thả folder/ảnh | Như import folder / chọn file |
| Chèn ô trống | Chèn phần tử `gap` tại vị trí chỉ định |

Ví dụ nghiệm thu: import folder 3 ảnh → dán 2 ảnh → import folder 2 ảnh
⇒ thứ tự phải là 1,2,3 (folder 1) → 4,5 (dán) → 6,7 (folder 2).

### 5.2 Sắp xếp trong một lô

Thứ tự user nhìn thấy trong Windows Explorer do cột đang sort quyết định — đây là trạng thái riêng
của cửa sổ Explorer, **không app nào đọc được, kể cả app native**. Mọi giải pháp đều phải tự đoán.

Cung cấp hai chế độ, user chọn ngay tại chỗ import:

**a) Theo tên file (mặc định)** — dùng so sánh "hiểu số" để khớp với Explorer khi sort theo Tên:

```ts
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
// So sánh theo webkitRelativePath nếu có, fallback về name
```

Bắt buộc dùng `numeric: true`. Sắp xếp chữ cái thuần sẽ cho ra `check (1), check (10), check (11),
check (2)` — sai hoàn toàn với cách đặt tên phổ biến của file tải về.

**b) Theo ngày tải về** — sắp tăng dần theo `File.lastModified`. Chính xác hơn khi ngân hàng đặt tên
file bằng mã giao dịch ngẫu nhiên, vì user tải ảnh tuần tự theo đúng thứ tự Summary.

### 5.3 Xác nhận trước khi nối

Khi import folder hoặc chọn nhiều file, hiện hộp thoại preview: danh sách ảnh đã đánh số theo thứ tự
sẽ được nối vào. Đổi chế độ sắp xếp thì preview cập nhật ngay. User bấm xác nhận mới nối vào danh sách chính.

Dán một ảnh đơn lẻ thì nối thẳng, không cần xác nhận.

---

## 6. Ghép ảnh với Summary

### 6.1 Quy tắc

```
targetRows = summary.filter(r => !r.isCash)
mapping[i] = images[i]        // ảnh thứ i ↔ hàng non-Cash thứ i
```

**Quyết định thiết kế:** mapping luôn là **hàm thuần của thứ tự `images`**. User không chỉnh mapping
trực tiếp — user chỉnh thứ tự `images` (kéo-thả, xoá, chèn ô trống) và mapping tự tính lại.
Nhờ vậy không tồn tại state kép, không thể rơi vào trạng thái không nhất quán.

Ví dụ:

```
#1  Cash      →  bỏ qua
#2  Cash      →  bỏ qua
#3  102       →  images[0]
#4  103       →  images[1]
#5  104       →  images[2]
#6  105       →  images[3]
#7  106       →  images[4]
```

### 6.2 Kiểm tra và cảnh báo

| Tình huống | Xử lý |
|---|---|
| Số ảnh < số hàng cần ảnh | Cảnh báo: "Có 5 check cần ảnh nhưng mới nhận 4 ảnh — thiếu 1." Vẫn cho xuất |
| Số ảnh > số hàng cần ảnh | Cảnh báo: "Dư 2 ảnh không được dùng." Ảnh dư hiện mờ ở cuối lưới |
| Có ô trống chưa điền ảnh | Cảnh báo. Trang tương ứng trong PDF ghi "(No image)" |
| Chưa dán Summary | Chưa cho xuất PDF |

### 6.3 Cơ chế người dùng tự kiểm tra

Lưới preview hiển thị mỗi thẻ gồm: số thứ tự nhập, thumbnail ảnh, và ngay bên cạnh là
`Item #` / `Number #` / `Amount` mà nó được gán.

Vì ảnh chụp từ web ngân hàng đã hiện sẵn `Number #100` và `Check amount $134.00` trên chính ảnh đó,
user đối chiếu hai con số cạnh nhau là phát hiện sai lệch ngay. **Không dùng OCR** — mắt người
nhanh và đáng tin hơn OCR trên ảnh chụp màn hình đã nén.

---

## 7. Các thành phần

Mỗi module dưới đây là logic thuần, không phụ thuộc DOM, test được bằng Vitest.

### 7.1 `summary-parser.ts`

Nhận chuỗi TSV từ clipboard (Excel copy ra dạng tab-separated), trả về `SummaryRow[]`.

Quy tắc:
- Tách dòng theo `\r\n` hoặc `\n`; tách ô theo `\t`; bỏ dòng rỗng
- Nếu dòng đầu chứa cả "item" và "number" (không phân biệt hoa thường) → coi là header, dùng để
  xác định vị trí cột. Nếu không có header → giả định 3 cột đầu là Item #, Number #, Amount
- Bỏ dòng tổng: ô đầu khớp `/^\s*total/i`
- Parse Amount: bỏ `$`, dấu phẩy, khoảng trắng, dấu nháy kép; `(123.45)` → `-123.45`; ô rỗng → `null`
- `isCash` = `numberNo` sau khi trim và hạ chữ thường bằng đúng `"cash"`

### 7.2 `sorting.ts`

`sortBatch(files, mode)` — sắp xếp một lô file theo `'name'` (Intl.Collator numeric) hoặc `'date'`
(`lastModified` tăng dần). Trả về mảng mới, không mutate.

### 7.3 `image-store.ts`

Quản lý `images[]`: `appendBatch()`, `appendOne()`, `insertGap(index)`, `remove(id)`, `move(from, to)`.
Bất biến: mọi thao tác thêm mới đều nối vào cuối, trừ `insertGap` và `move` là thao tác chỉnh sửa
có chủ đích của user.

### 7.4 `mapping.ts`

`buildMapping(summary, images)` → `{ pairs, warnings }`. Hàm thuần, không state.

### 7.5 `pdf-builder.ts`

Dùng jsPDF, đơn vị `pt`, khổ **Letter dọc** (612 × 792 pt).

- Lề 36 pt (0.5 inch)
- Header mỗi trang, một dòng: `Item #3` (đậm, 12pt) · `Check #102` (11pt) · `$12,740.56` (11pt, canh phải),
  bên dưới là một đường kẻ ngang
- Vùng ảnh: từ dưới header đến trên footer. Tỷ lệ co `scale = min(maxW/w, maxH/h)`, **không phóng to
  ảnh nhỏ hơn khung**. Canh giữa theo chiều ngang
- Footer: `Page i of n`, 9pt, màu xám, canh giữa
- Hàng `Cash` không sinh trang

**Toàn bộ chữ trong PDF dùng tiếng Anh, chỉ ký tự ASCII.** Nhờ vậy dùng được font Helvetica có sẵn
của jsPDF, không phải nhúng font Unicode (tiết kiệm vài trăm KB bundle và tránh lỗi hiển thị).

**Nén ảnh:** vẽ lên canvas, giới hạn chiều rộng tối đa 1600 px (giữ tỷ lệ, không phóng to ảnh nhỏ hơn),
xuất `toDataURL('image/jpeg', 0.85)`. Ước tính 200–300 KB/trang → hồ sơ 33 check khoảng 8 MB, chữ trên
check vẫn đọc rõ.

Tên file mặc định: `Checks_YYYYMMDD.pdf`, user sửa được trước khi xuất.

### 7.6 `session.ts`

`probeStorage()` — thử mở IndexedDB, ghi một record, đọc lại, xoá. Trả về `true`/`false`.
Chạy một lần lúc khởi động.

- **Nếu dùng được:** tự lưu toàn bộ `AppState` (kèm blob ảnh) sau mỗi thao tác, debounce 1 giây.
  Mở lại công cụ thì khôi phục nguyên trạng. Có nút "Phiên mới" để xoá sạch.
- **Nếu không dùng được:** hiện thanh cảnh báo kèm nút **"Lưu phiên"** (tải về file
  `.checksession.json` chứa Summary + ảnh dạng base64) và **"Mở phiên"** (nạp file đó lên).

Trong cả hai trường hợp: cảnh báo `beforeunload` khi còn dữ liệu chưa xuất PDF.

### 7.7 Lớp giao diện

Vanilla DOM, không framework. Ba bước dọc theo trang:

```
BƯỚC 1 — Dán bảng Summary từ Excel
  [ textarea: Ctrl+V vào đây ]
  ✓ Đã nhận 7 dòng · 2 Cash (bỏ qua) · 5 check cần ảnh

BƯỚC 2 — Thêm ảnh check
  [Chọn folder] [Chọn file] [Chèn ô trống]   Sắp xếp folder theo: [Tên file ▾]
  Hoặc kéo-thả folder/ảnh vào đây, hoặc Ctrl+V để dán ảnh vừa chụp

  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐
  │  1   │ │  2   │ │  3   │ │  4   │ │  5   │
  │[ảnh] │ │[ảnh] │ │[ảnh] │ │[ảnh] │ │[ảnh] │
  │Item#3│ │Item#4│ │Item#5│ │Item#6│ │Item#7│
  │ #102 │ │ #103 │ │ #104 │ │ #105 │ │ #106 │
  │12,740│ │ 7,623│ │ 6,389│ │ 5,202│ │ 4,770│
  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘
  (kéo-thả để đổi chỗ · nút X để xoá)

BƯỚC 3 — Xuất PDF
  Tên file: [Checks_20260820]   [Xuất PDF]
```

**Tách hai luồng paste:** sự kiện `paste` trên textarea Summary xử lý văn bản; sự kiện `paste` ở
`document` xử lý ảnh và bỏ qua nếu target là textarea Summary. Hai luồng không đụng nhau.

---

## 8. Rủi ro

### 8.1 IndexedDB trên `file://` chưa chắc chắn

Đặc tả web ghi rõ hành vi của lưu trữ cục bộ trên `file://` là *undefined* và khác nhau giữa các
trình duyệt. Chrome thực tế thường vẫn chạy, nhưng không có bảo đảm.

**Xử lý:** Spike ngay ở task đầu tiên — mở file HTML test trên đúng máy kế toán viên, chạy
`probeStorage()`. Kết quả quyết định nhánh nào của §7.6 là chính. Fallback đã được thiết kế sẵn
nên dù kết quả thế nào cũng không phải đổi kiến trúc.

### 8.2 Group Policy có thể chặn trang `file://`

Chrome có setting `URLBlocklist: file:///*` cho phép IT chặn mọi trang cục bộ. Không tìm được số liệu
về mức độ phổ biến, và setting này không nằm trong benchmark hardening thông dụng nào → đánh giá là hiếm.

**Xử lý:** Kiểm tra trong 10 giây ở task spike — mở thử một file `.html` bất kỳ trên máy user.
Nếu bị chặn thật thì chuyển sang đóng gói `.exe` portable; toàn bộ code không phải viết lại.

### 8.3 Dung lượng file phiên khi fallback

Nếu IndexedDB không dùng được, file `.checksession.json` với 33 ảnh base64 có thể lên tới ~13 MB.
Chấp nhận được với ổ đĩa cục bộ.

---

## 9. Công nghệ và build

- **TypeScript** — logic thuần tách khỏi DOM
- **jsPDF** — sinh PDF
- **esbuild** — bundle thành một file JS, sau đó script nhỏ nhét inline JS + CSS vào template HTML
- **Vitest** — unit test cho logic thuần (chạy trên Node, không cần browser)
- Không dùng framework UI — giữ bundle nhỏ và code đơn giản

```
npm run test    → chạy unit test
npm run build   → sinh dist/check-pdf-tool.html
```

---

## 10. Tiêu chí nghiệm thu

**Unit test:**
1. Parser xử lý đúng bảng Summary mẫu trong file requirement, bao gồm dòng `Total Checks`
2. Parser xử lý đúng: có/không header, Amount có `$` và dấu phẩy, ô rỗng, số âm trong ngoặc
3. Sắp xếp theo tên cho ra `check (1), check (2), check (10)` — không phải `(1), (10), (2)`
4. Sắp xếp theo ngày cho ra thứ tự tăng dần theo `lastModified`
5. Kịch bản 3 ảnh folder → 2 ảnh dán → 2 ảnh folder cho ra đúng thứ tự 1–7
6. Mapping bỏ qua đúng các hàng `Cash`
7. Mapping sinh cảnh báo đúng khi thừa/thiếu ảnh
8. Phép tính co ảnh giữ đúng tỷ lệ và không phóng to ảnh nhỏ hơn khung

**Kiểm thử thủ công trên máy target:**
9. `probeStorage()` cho kết quả rõ ràng
10. `Win+Shift+S` rồi `Ctrl+V` thêm được ảnh vào đúng cuối danh sách
11. Import folder giữ đúng thứ tự đã xác nhận ở hộp thoại preview
12. PDF xuất ra mở được, đúng số trang, đúng thứ tự, header đúng, ảnh không méo

---

## 11. Phần chủ động loại khỏi phạm vi

- **OCR đọc `Number #` trên ảnh để tự ghép** — mắt người đối chiếu nhanh và tin cậy hơn; thư viện OCR
  làm bundle nặng thêm vài MB
- **Ghi ảnh vào thư mục chuẩn của hệ thống** — user xác nhận chỉ cần PDF
- **Tải ảnh tự động từ web ngân hàng** — nằm ngoài phạm vi requirement
- **Cho chọn khổ giấy/hướng trang** — chốt cứng Letter dọc, bớt một quyết định user phải làm mỗi lần
- **Cơ chế tự cập nhật** — phát hành bằng cách gửi file mới
