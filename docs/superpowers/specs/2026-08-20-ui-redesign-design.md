# Thiết kế: Làm mới giao diện công cụ tổng hợp ảnh Check

**Ngày:** 2026-08-20
**Trạng thái:** Đã duyệt
**Liên quan:** `docs/superpowers/specs/2026-08-20-custom-check-images-design.md` (thiết kế gốc, vẫn còn hiệu lực)

---

## 1. Mục tiêu và phạm vi

Làm giao diện hiện đại và tối giản hơn theo hướng **thẻ nổi mềm** — nền xám rất nhạt,
khối trắng bo tròn với bóng đổ mềm thay cho viền.

**Chỉ thay đổi hình thức. Không thay đổi hành vi.** Không có yêu cầu chức năng mới,
không sửa luồng dữ liệu, không sửa logic sắp xếp hay ghép ảnh.

---

## 2. Ràng buộc

Toàn bộ ràng buộc của thiết kế gốc vẫn giữ nguyên. Ba cái ảnh hưởng trực tiếp tới việc này:

| Ràng buộc | Hệ quả |
|---|---|
| Sản phẩm là **một file HTML**, chạy `file://`, **không request mạng nào** | Không Google Fonts, không thư viện icon, không CSS framework. Font phải là system stack, icon phải vẽ inline |
| **Cấm `innerHTML`** trong `src/app/ui.ts` (một lần bị quét bảo mật gắn cờ DOM XSS) | Icon SVG phải dựng bằng `document.createElementNS`, không được gán chuỗi markup |
| **Không đổi logic** | Xem danh sách cho phép/cấm ở §6 |

Không làm dark mode. Không ai yêu cầu, và nó nhân đôi khối lượng phải kiểm tra bằng mắt
trên một sản phẩm không có test giao diện.

---

## 3. Token thiết kế

Khai báo thành CSS custom property trên `:root` trong `src/styles.css`.

### Màu

```
--canvas:         #f6f7f9    nền trang
--surface:        #ffffff    khối và thẻ
--surface-sunken: #f2f4f7    nền ảnh thumbnail, nền ô bị lõm
--border:         #e4e7ec    đường kẻ mảnh, dùng rất ít
--border-strong:  #d0d5dd    viền input và nút thường
--text:           #111827    chữ chính
--text-muted:     #667085    chữ phụ
--accent:         #2563eb    màu nhấn
--accent-hover:   #1d4ed8
--accent-soft:    #eff6ff    nền badge số bước, nền trạng thái hover
--ok-fg:          #027a48
--ok-bg:          #ecfdf3
--warn-fg:        #b54708
--warn-bg:        #fffaeb
--danger:         #d92d20    nút xoá khi hover
```

### Bo góc

```
--r-lg: 12px    khối section, dialog
--r-md: 10px    thẻ ảnh, input, nút
--r-sm:  8px    ảnh thumbnail, badge
```

### Bóng đổ

Đây là thứ tạo ra cảm giác "nổi mềm", nên phải nhẹ và nhiều lớp, không phải một bóng đen đậm.

```
--sh-sm:     0 1px 2px rgba(16,24,40,.06)
--sh-card:   0 1px 3px rgba(16,24,40,.08), 0 1px 2px rgba(16,24,40,.04)
--sh-lift:   0 4px 12px rgba(16,24,40,.12)
--sh-dialog: 0 20px 40px -8px rgba(16,24,40,.24)
--ring:      0 0 0 3px rgba(37,99,235,.24)
```

### Chữ

```css
font-family: "Segoe UI Variable Text", "Segoe UI", -apple-system, system-ui,
             Roboto, Helvetica, Arial, sans-serif;
```

Windows 11 có sẵn Segoe UI Variable; nó hiện đại hơn Segoe UI thường rõ rệt và không
tốn một byte tải về. Máy nào không có thì rơi về Segoe UI, hình thức vẫn ổn.

Ô dán Summary dùng `"Cascadia Mono", Consolas, "SF Mono", Menlo, monospace`.

Cỡ chữ: h1 21px/600 · tiêu đề bước 15px/600 · thân và nút 14px · chữ phụ 12.5px ·
số thứ tự thẻ 11px/600.

Đơn vị khoảng cách theo bội số 4px. Padding khối 20px, khoảng cách giữa khối 14px,
khoảng cách lưới 12px.

---

## 4. Xử lý từng thành phần

**Khối `section`** — trắng, `--r-lg`, `--sh-card`, **bỏ viền**.

**Tiêu đề bước** — bỏ kiểu CHỮ IN HOA giãn cách. Thay bằng badge số tròn 24px
(nền `--accent-soft`, chữ `--accent`, đậm) đặt cạnh tiêu đề chữ thường 15px/600.

**Nút** — bo `--r-md`. Nút thường: nền trắng, viền `--border-strong`, `--sh-sm`,
hover nền `#f9fafb`. Nút chính: nền `--accent`, chữ trắng, không viền, hover `--accent-hover`.
Nút bị vô hiệu: `opacity .5`, không đổ bóng.

**Vòng focus** — mọi nút, input, select, textarea khi `:focus-visible` nhận `box-shadow: var(--ring)`
và viền chuyển `--accent`. Hiện tại gần như không thấy được khi đi bằng phím Tab.

**Thẻ ảnh** — giữ nguyên bề rộng 168px và ảnh cao 96px như hiện tại. Trắng, `--r-md`,
`--sh-card`, bỏ viền. Rê chuột thì nâng lên: `--sh-lift` cộng `translateY(-1px)`.
Số thứ tự thành badge nhỏ. Thumbnail nền `--surface-sunken`, bo `--r-sm`.
Phần chữ: `Item #3` đậm 13px, `Check #102` và số tiền màu `--text-muted` 12.5px.

**Nút xoá thẻ** — tròn, nền trắng, `--sh-sm`, dấu `×` màu `--text-muted`;
hover chuyển nền `--danger` chữ trắng. Luôn hiện, không ẩn đi chờ hover — người dùng
là kế toán viên, không nên bắt họ đoán.

**Ô trống** — giữ hoa văn kẻ chéo nhưng làm nhạt hơn, thêm chữ `Ô trống` màu `--text-muted`.

**Khung kéo-thả** — viền đứt 2px `--border-strong`, `--r-lg`, nền `#fbfcfd`, có icon tải lên
ở giữa. Khi kéo file vào (`.hot`): viền `--accent`, nền `--accent-soft`.

**Thanh trạng thái phiên** — hiện tại luôn màu vàng cảnh báo, kể cả khi lưu tự động chạy tốt,
khiến người dùng tưởng đang có lỗi. Tách làm hai:
`.banner--ok` nền `--ok-bg` chữ `--ok-fg`, `.banner--warn` nền `--warn-bg` chữ `--warn-fg`.
Chọn theo biến `storageWorks` đã có sẵn.

**Cảnh báo `.warn`** — nền `--warn-bg`, chữ `--warn-fg`, có icon tam giác cảnh báo, `--r-md`.

**Trạng thái tốt `.status-ok`** — chữ `--ok-fg`, có icon dấu tích.

**Dialog xác nhận** — `--r-lg`, `--sh-dialog`, backdrop `rgba(16,24,40,.4)`.
Danh sách xem trước cuộn trong khung nền `--surface-sunken`.

**Bước 3 dính đáy màn hình** — khối Bước 3 nhận `position: sticky; bottom: 12px;`
và bóng đổ đậm hơn để đọc ra là đang nổi trên nội dung. Với lưới 33 thẻ, nút `Xuất PDF`
hiện tại nằm quá xa phía dưới. Đây là thay đổi bố cục duy nhất trong bản này.

---

## 5. Icon

Tám icon, vẽ tay, viewBox `0 0 16 16`, nét `stroke="currentColor"` `stroke-width="1.75"`,
`fill="none"`, bo đầu nét tròn. Kích thước hiển thị 16px, căn giữa theo chữ.

`folder` · `image` · `plus` · `upload` · `download` · `check-circle` · `alert` · `close`

Dựng bằng một hàm `icon(name)` trong `ui.ts` dùng `document.createElementNS`, đọc dữ liệu
đường vẽ từ một bảng hằng số. **Không dùng `innerHTML`** — đó là ràng buộc cứng của dự án.

Dùng ở: nút `Chọn folder`, `Chọn file ảnh`, `Chèn ô trống vào cuối`, khung kéo-thả,
nút `Xuất PDF`, dòng trạng thái, dòng cảnh báo, nút xoá thẻ.

---

## 6. Ranh giới thay đổi trong `src/app/ui.ts`

### Được phép

1. Xoá 10 dòng gán `element.style.*` đang ghi đè CSS, thay bằng class name
2. Thêm class name cho các phần tử hiện chưa có class
3. Thêm badge số bước vào tiêu đề mỗi section
4. Thêm icon SVG qua hàm `icon()` mới
5. Đổi class thanh trạng thái theo biến `storageWorks` sẵn có
6. Thêm thẻ bọc thuần trình bày khi bố cục cần

### Cấm tuyệt đối

Các hàm `render*Section()` chính là nơi chứa markup, nên đương nhiên phải sửa chúng.
Ranh giới không nằm ở việc *chạm vào hàm nào*, mà ở việc *đổi hành vi gì*. Cụ thể là cấm:

1. Bất kỳ thân hàm xử lý sự kiện nào (`onclick`, `onchange`, `addEventListener`)
2. Bất kỳ câu lệnh gán `state = ...` nào — thêm, bớt, hay đổi thứ tự
3. Logic khôi phục focus và con trỏ trong `render()`
4. `flushPendingReparse`, luồng phân loại paste, `shouldTakeClipboardImage`
5. Logic kéo-thả — tên class mà nó bật/tắt (`dragover`, `hot`) phải giữ nguyên
6. Mọi thứ trong `src/core/`, `src/app/session.ts`, `src/app/pdf-builder.ts`,
   `src/app/image-intake.ts`
7. Bố cục và nội dung file PDF xuất ra — thiết kế này không chạm tới trang in

---

## 7. Nghiệm thu

**Tự động:**

1. 86 test vẫn xanh. Chúng phủ `src/core/`, vốn không bị đụng tới, nên đây là bằng chứng
   phần lõi không hỏng
2. `npx tsc --noEmit` sạch
3. `npm run build` thành công, file dist không còn placeholder
4. Không có `innerHTML` trong `src/`
5. Không có URL ngoài trong file HTML đã build
6. Diff của `ui.ts` chỉ chứa thay đổi trình bày — cần một lượt review đọc riêng để xác nhận

**Bằng mắt trên máy thật** (thêm vào checklist nghiệm thu sẵn có):

7. Mở `dist/check-pdf-tool.html` bằng Chrome, xác nhận không có chữ nào bị vỡ dấu tiếng Việt
8. Đi hết trang bằng phím Tab, xác nhận thấy rõ vòng focus ở mọi ô và nút
9. Thanh trạng thái hiện màu xanh khi lưu tự động chạy được, vàng khi không
10. Với lưới nhiều thẻ, khối Bước 3 dính lại ở đáy màn hình khi cuộn
