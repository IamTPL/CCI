# Thiết kế: Refactor giao diện theo Astryx

**Ngày:** 2026-08-21
**Trạng thái:** Đã duyệt
**Thay thế:** `docs/superpowers/specs/2026-08-20-ui-redesign-design.md` (bản "thẻ nổi mềm", đã triển khai nhưng bị đánh giá là chưa đủ hiện đại)
**Vẫn còn hiệu lực:** `docs/superpowers/specs/2026-08-20-custom-check-images-design.md` (thiết kế chức năng gốc)

---

## 1. Mục tiêu

Refactor lại toàn bộ giao diện: đổi từ một cột cuộn dọc sang **không gian làm việc hai cột**, và
dựng lại toàn bộ component theo **Astryx** — design system mã nguồn mở của Meta — với màu nhấn
đổi thành đen trên nền trắng.

Đây là refactor về hình thức và trải nghiệm. **Không có yêu cầu chức năng mới nào** ngoài ba
tương tác nêu ở §5. Logic đọc Excel, sắp xếp, ghép ảnh, sinh PDF và lưu phiên không đổi.

---

## 2. Hai nguồn tham chiếu — đọc trước khi làm

Spec này cố tình không chép lại giá trị token. Có hai file làm chuẩn:

| File | Vai trò |
|---|---|
| `docs/reference/astryx-design-system.md` | Token và công thức component của Astryx, trích từ `packages/core/src/theme/tokens.stylex.ts` trong repo `facebook/astryx`. Đây là giá trị thật StyleX biên dịch ra CSS, không phải đoán từ trang docs. |
| `tools/ui-demo.html` | **Bản demo đã được duyệt.** CSS trong đó là CSS sẽ dùng thật. Markup trong đó là markup cần dựng ra. Khi spec này và demo mâu thuẫn, **demo thắng**. |

Demo là file dùng một lần. Xoá sau khi triển khai xong.

---

## 3. Điều gì làm nên "Astryx" — những chỗ dễ làm sai

Bản redesign trước thất bại vì đi theo hướng Swiss: góc vuông, viền đen đặc, không bóng đổ.
Astryx ngược lại. Sáu đặc điểm dưới đây là thứ tạo ra cảm giác hiện đại, và bỏ sót cái nào
cũng làm hỏng kết quả:

1. **Bo góc rộng.** 8px cho nút / input / thumbnail, 12px cho thẻ / dialog / banner, pill cho badge.
2. **Viền là lớp mờ trong suốt**, không phải xám đặc — `rgba(5,54,89,.1)`. Viền nhấn mới là `#CCD3DB`.
3. **Nút không có viền.** Nút phụ nền `rgba(5,54,89,.1)`, nút chính nền đặc, nút ghost trong suốt.
4. **Hover và pressed là lớp tint chồng lên**, không phải đổi màu nền. Cài bằng
   `background-image: linear-gradient(tint, tint)` phủ lên `background-color` gốc, hoặc `::after`
   với thẻ. Hover chỉ áp dụng trong `@media (hover: hover)`.
5. **Bấm thì thu nhỏ:** `transform: scale(.98)` khi `:active`.
6. **Focus của input là vòng inset bên trong ô**, khác với focus của nút là `outline` 2px cách 3px.
   Cả hai chỉ hiện với `:focus-visible`.

Chiều cao control cố định 28 / 32 / 36px. Khoảng cách theo lưới 4px. Cỡ chữ gốc 14px.

---

## 4. Bảng màu

Lấy nguyên bộ token của Astryx, **đổi đúng một thứ**: màu nhấn `#0064E0` thành đen `#0A1317`.
Mọi cơ chế khác giữ nguyên.

Nền trang để **trắng** thay vì `#F1F4F7` của Astryx, theo yêu cầu. Wash `rgba(5,54,89,.05)`
vẫn dùng cho những chỗ thật sự lõm: nền thumbnail, nền thân dialog, hoa văn ô trống.

**Xanh `#0064E0` mang nghĩa "đã khớp"** — badge `Check #102` dưới mỗi thẻ ảnh, và badge đếm ảnh
trên đầu cột phải.

**Vàng `#E9AF08` mang nghĩa "cần để ý"** — banner cảnh báo, badge của thẻ dư và ô trống.

Cả hai dùng đúng công thức Banner/Badge của Astryx: nền tint mờ 20%, chữ đậm cùng hệ màu,
không bao giờ tô đặc.

Giá trị chính xác nằm trong `:root` của `tools/ui-demo.html`.

---

## 5. Bố cục

Toàn màn hình, không cuộn trang. Ba vùng:

```
┌──────────────────────────────────────────────────────────────┐
│ TOPNAV   tiêu đề · badge phiên · lưu/mới · [ XUẤT PDF ]      │
├────────────────┬─────────────────────────────────────────────┤
│ SIDENAV 300px  │ CONTENT                                     │
│ cuộn riêng     │ cuộn riêng                                  │
│                │                                             │
│ Summary        │  Ảnh check · badge đếm                      │
│  ô dán         │  [Chọn folder][Chọn file][Chèn ô trống]     │
│  bảng đã parse │  khung kéo-thả                              │
│                │  banner cảnh báo                            │
│ Nhập ảnh       │  lưới thẻ ảnh                               │
│  sắp xếp theo  │                                             │
└────────────────┴─────────────────────────────────────────────┘
```

Thay đổi thật về cách làm việc: không còn phải cuộn qua Summary để tới lưới ảnh, và nút
Xuất PDF luôn nhìn thấy. Bảng Summary hiện **dạng bảng đã phân tích** — dòng `Cash` xám mờ,
có dòng Tổng — thay vì cục chữ thô.

Ô dán Summary vẫn nằm trên cùng cột trái và **không được ẩn đi**: handler dán ảnh clipboard
phân biệt theo `event.target` là `TEXTAREA`, ẩn ô đi sẽ làm hỏng luồng đó.

---

## 6. Ba tương tác mới

**6.1 Bấm thẻ để xem ảnh phóng to.** Đây là lỗ hổng thật của bản hiện tại: thumbnail quá nhỏ để
đọc số check in trên ảnh, mà đó là cách duy nhất user phát hiện ghép sai. Lớp phủ dạng `<dialog>`
hiện ảnh cỡ lớn kèm `Item #` / `Check #` / số tiền, có nút ← → và phím mũi tên để lướt, Esc để đóng.

Ràng buộc: thẻ vẫn kéo-thả được để sắp xếp. Chrome không phát `click` sau một thao tác kéo hoàn
chỉnh nên hai thứ không đụng nhau, nhưng nút xoá phải `stopPropagation` để không mở lớp phủ.

**6.2 Giữ nguyên vị trí cuộn khi vẽ lại.** `render()` hiện xoá sạch rồi dựng lại toàn bộ, làm mất
vị trí cuộn. Với bố cục hai cột và lưới 33 thẻ thì lỗi này lộ rõ. Phải lưu và khôi phục `scrollTop`
của cả hai vùng cuộn, cùng cách đang làm với focus và con trỏ của textarea.

**6.3 Trạng thái phiên thu về một badge nhỏ trên topnav** — chấm xanh `Đã lưu tự động` hoặc chấm
vàng `Chưa lưu tự động`, kèm hai nút ghost. Không còn dải màu chiếm chỗ.

---

## 7. Trạng thái chưa có trong demo — phải dựng khi triển khai

Demo chỉ vẽ trạng thái "đã có dữ liệu". Ba trạng thái sau chưa có và phải làm theo đúng ngôn ngữ Astryx:

- **Chưa dán Summary.** Cột trái chỉ có ô dán và một dòng hướng dẫn. Cột phải hiện Empty State:
  chữ phụ căn giữa, không có lưới, không có banner.
- **Chưa có ảnh nào.** Lưới trống, thay bằng một dòng chữ phụ căn giữa dưới khung kéo-thả.
- **Hộp thoại xác nhận import folder.** Dựng lại theo công thức Dialog của Astryx: bo 12px,
  `--shadow-high`, scrim mờ có blur, tiêu đề cỡ Heading-2, danh sách xem trước cuộn trong khung
  nền `--color-background-muted`, ô chọn kiểu sắp xếp vẫn nằm trong hộp thoại.

---

## 8. Ranh giới thay đổi trong `src/app/ui.ts`

Đây là refactor lớn: `render()` đổi cấu trúc, các hàm render bị tách và di chuyển,
`exportBtn.onclick` và ba nút phiên chuyển lên topnav.

### Được phép

1. Đổi cấu trúc `render()` và tách/gộp/di chuyển các hàm `render*`
2. Thêm, sửa, xoá markup và tên class thoải mái
3. Thêm hàm mới cho lớp phủ xem ảnh (§6.1) và cho việc lưu vị trí cuộn (§6.2)
4. Di chuyển một handler sang chỗ khác trong file

### Cấm

1. **Sửa nội dung thân bất kỳ handler nào đang có.** Được di chuyển nguyên khối, không được sửa
   một ký tự bên trong. Ngoại lệ duy nhất được phép, nếu markup buộc phải vậy: cách ghi nhãn nút
   khi đang dựng PDF — và phải nêu rõ trong báo cáo.
2. Thêm, bớt, hay đổi thứ tự bất kỳ câu lệnh `state = ...` nào
3. Sửa `flushPendingReparse`, `shouldTakeClipboardImage`, hay luồng phân loại paste
4. Đổi tên class mà JavaScript bật/tắt, trừ khi đổi đồng bộ ở cả hai nơi và nêu rõ
5. Sửa bất cứ gì trong `src/core/`, `src/app/session.ts`, `src/app/pdf-builder.ts`,
   `src/app/image-intake.ts`
6. Đổi bố cục hay nội dung file PDF xuất ra
7. Dùng `innerHTML` ở bất kỳ đâu trong `src/`
8. Thêm request mạng, font ngoài, hay thư viện icon

---

## 9. Nghiệm thu

**Tự động:**

1. 86 test vẫn xanh — chúng phủ `src/core/`, vốn không bị đụng tới
2. `npx tsc --noEmit` sạch
3. `npm run build` thành công
4. Không có `innerHTML` trong `src/`
5. Không có `src=` hay `href=` trỏ ra ngoài trong file HTML đã build
6. Đối chiếu từng thân handler trước và sau refactor, xác nhận không đổi nội dung —
   cần một lượt review đọc riêng

**Bằng mắt trên máy thật** — thêm vào checklist nghiệm thu sẵn có:

7. Bố cục hai cột đúng: cuộn cột phải không làm cột trái nhúc nhích, và ngược lại
8. Vị trí cuộn của lưới không nhảy về đầu sau khi thêm hay xoá ảnh
9. Bấm thẻ mở được lớp phủ; ← → và phím mũi tên lướt đúng; Esc đóng
10. Kéo-thả sắp xếp thẻ vẫn chạy, và thao tác kéo không vô tình mở lớp phủ
11. Nút xoá trên thẻ không mở lớp phủ
12. Nút, input và thẻ có đúng hành vi hover/pressed/focus của Astryx nêu ở §3
