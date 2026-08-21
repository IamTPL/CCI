# Refactor giao diện theo Astryx — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chuyển công cụ từ bố cục một cột cuộn dọc sang không gian làm việc hai cột, dựng lại toàn bộ component theo design system Astryx với màu nhấn đen trên nền trắng, và thêm lớp phủ xem ảnh phóng to.

**Architecture:** Chép CSS từ bản demo đã duyệt vào `src/styles.css`. Tách `render()` trong `src/app/ui.ts` thành topnav + sidenav + content, di chuyển các handler sẵn có sang vị trí mới **nguyên khối, không sửa nội dung**, và thêm hai thứ mới: lớp phủ xem ảnh và cơ chế giữ vị trí cuộn.

**Tech Stack:** CSS thuần, TypeScript, esbuild. Không thêm dependency.

**Spec:** `docs/superpowers/specs/2026-08-21-ui-refactor-astryx-design.md`

## Global Constraints

- **`tools/ui-demo.html` là bản demo đã được duyệt và là chuẩn.** CSS trong đó là CSS sẽ dùng thật; markup trong đó là markup cần dựng ra. Khi plan này và demo mâu thuẫn, **demo thắng** — trừ đúng hai chỗ ghi rõ ở Task 1 Step 2.
- `docs/reference/astryx-design-system.md` là bản trích token gốc từ repo `facebook/astryx`. Tra ở đó khi cần giá trị không có trong demo.
- **Cấm sửa nội dung thân bất kỳ handler nào đang có.** Được di chuyển nguyên khối sang chỗ khác trong file, không được sửa một ký tự bên trong. **Refactor này không có ngoại lệ nào** — nếu bạn thấy buộc phải sửa, dừng lại và báo cáo.
- **Cấm thêm, bớt, hay đổi thứ tự bất kỳ câu lệnh `state = ...` nào.**
- Cấm sửa `flushPendingReparse`, `shouldTakeClipboardImage`, luồng phân loại paste.
- Cấm sửa `src/core/`, `src/app/session.ts`, `src/app/pdf-builder.ts`, `src/app/image-intake.ts`.
- **Cấm `innerHTML`** ở mọi nơi trong `src/`. Icon SVG dựng bằng `document.createElementNS`.
- Sản phẩm là **một file HTML** chạy `file://`, **zero network request**. Không font ngoài, không thư viện icon.
- Cấm sửa `package.json`, `tsconfig.json`, `vitest.config.ts`, `build.mjs`.
- 86 test hiện có phải luôn xanh. Chúng phủ `src/core/`, vốn không bị đụng tới.
- Chữ giao diện tiếng Việt, giữ nguyên từng ký tự khi di chuyển. Code, tên hàm và comment tiếng Anh.

**Lưu ý về trạng thái trung gian:** đây là refactor, tên class đổi hàng loạt. Sau Task 1 giao diện sẽ trông hỏng, và chỉ đúng lại sau Task 4. Đó là bình thường, không phải lỗi cần sửa giữa chừng.

---

## Cấu trúc file

| File | Thay đổi |
|---|---|
| `src/styles.css` | Viết lại toàn bộ, chép từ demo (Task 1) |
| `src/app/ui.ts` | Tách lại `render()`, di chuyển handler, thêm lớp phủ (Task 2–6) |
| `docs/superpowers/plans/2026-08-20-nghiem-thu.md` | Thêm 6 mục nghiệm thu (Task 6) |
| `tools/ui-demo.html` | Xoá (Task 6) |

Không tạo file nguồn mới.

---

## Task 1: Chép stylesheet từ demo

**Files:**
- Modify: `src/styles.css` (viết lại toàn bộ)

**Interfaces:**
- Consumes: `tools/ui-demo.html`
- Produces: mọi class mà Task 2–6 sẽ gắn vào markup

- [ ] **Step 1: Chép khối `<style>` của demo vào `src/styles.css`**

Mở `tools/ui-demo.html`, lấy toàn bộ nội dung giữa `<style>` và `</style>`, ghi đè `src/styles.css`.

- [ ] **Step 2: Áp dụng đúng hai sửa đổi so với demo**

**(a) Giữ tên class mà JavaScript bật/tắt.** Demo dùng `.is-dragover` và `.is-hot`, nhưng code thật đang gọi `classList.add('dragover')` và `classList.add('hot')`. Đổi selector trong CSS về đúng tên code đang dùng, **không** đổi code:

```css
.card.is-dragover  →  .card.dragover
.dropzone.is-hot   →  .dropzone.hot
```

Có hai chỗ mỗi cái (một trong khối `.card`, một trong khối `.dropzone`). Kiểm bằng `grep -n "is-dragover\|is-hot" src/styles.css` — phải không còn kết quả nào.

**(b) Xoá khối demo-only.** Ở cuối file có:

```css
/* demo-only strip, not part of the design */
.demo-flag { ... }
.content { padding-bottom: 56px; }
```

Xoá cả hai rule. Rồi thêm lại padding dưới cho `.content` ở đúng chỗ của nó trong phần Shell, đổi về giá trị bình thường:

```css
.content { flex: 1; overflow-y: auto; padding: var(--spacing-4) var(--spacing-6) var(--spacing-8); }
```

- [ ] **Step 3: Kiểm tra**

```bash
npx tsc --noEmit
npm run build
npx vitest run
grep -n "is-dragover\|is-hot\|demo-flag" src/styles.css
```

Kỳ vọng: `tsc` sạch, build thành công, 86/86 pass, grep cuối không ra dòng nào.

- [ ] **Step 4: Xác nhận không có tài nguyên ngoài**

```bash
grep -cE "@import|url\(['\"]?https?:|@font-face" src/styles.css
grep -cE "(src|href)=[\"']https?://" dist/check-pdf-tool.html
```

Kỳ vọng: cả hai ra `0`.

- [ ] **Step 5: Commit**

```bash
git add src/styles.css
git commit -m "style: port the approved Astryx stylesheet"
```

---

## Task 2: Khung hai cột và topnav

**Files:**
- Modify: `src/app/ui.ts`

**Interfaces:**
- Consumes: `el()`, `icon()`, `iconButton()` sẵn có
- Produces: `renderTopNav(): HTMLElement`; `render()` dựng topnav + workspace; `.sidenav` và `.content` là hai vùng cuộn có tên class ổn định để Task 3–4 điền vào

- [ ] **Step 1: Viết `renderTopNav()`**

Hàm này gộp nội dung của `renderSessionBanner()` và phần điều khiển của `renderExportSection()`.
Đọc cả hai hàm đó trong file trước khi viết.

```ts
function renderTopNav(): HTMLElement {
  const bar = el('header', 'topnav')
  bar.appendChild(el('span', 'topnav__title', 'Công cụ tổng hợp ảnh Check'))

  const status = el('span', 'badge badge--neutral')
  status.appendChild(el('span', storageWorks ? 'dot' : 'dot dot--warning'))
  status.appendChild(
    el('span', undefined, storageWorks ? 'Đã lưu tự động' : 'Chưa lưu tự động'),
  )
  bar.appendChild(status)

  bar.appendChild(renderSessionControls())
  bar.appendChild(renderExportControls())
  return bar
}
```

- [ ] **Step 2: Tách `renderSessionBanner()` thành `renderSessionControls()`**

Đổi tên hàm và cho nó trả về một `div.topnav__group` chỉ chứa **ba nút và input ẩn**, bỏ phần
dải màu và hai câu chữ (đã chuyển thành badge ở Step 1).

Ba nút đổi sang `el('button', 'btn btn--ghost', '<nhãn>')` giữ nguyên nhãn tiếng Việt.
Input ẩn `openInput` giữ nguyên hoàn toàn, kể cả `openInput.style.display = 'none'`.

**Ba khối `onclick` và một khối `onchange` trong hàm này phải được chuyển sang nguyên văn,
không sửa một ký tự.** Chúng gọi `exportSessionBlob`, `downloadBlob`, `sanitiseFileName`,
`importSessionFile`, `releaseUnusedThumbs`, `clearState`, `createEmptyState`, `render`.

- [ ] **Step 3: Tách `renderExportSection()` thành `renderExportControls()`**

Trả về nút Xuất PDF, không còn `<section>` bao ngoài, không còn ô nhập tên file và dòng trạng thái
(hai thứ đó chuyển xuống sidenav ở Task 3).

```ts
function renderExportControls(): HTMLButtonElement {
  const { pairs } = buildMapping(state.summary, state.images)
  const exportBtn = iconButton('download', 'Xuất PDF', 'btn btn--primary btn--lg')
  exportBtn.disabled = pairs.length === 0
  // ... handler moved verbatim, see below
  return exportBtn
}
```

**Thân `exportBtn.onclick` chuyển sang nguyên văn — không sửa một ký tự.**

Nhãn nút giữ đúng chuỗi `'Xuất PDF'` như cũ, **không kèm số trang**. Số trang hiển thị ở dòng
trạng thái bên cột trái (Task 3 Step 3), nơi nó có chỗ để nói đủ ý.

Nhờ vậy handler không cần đổi gì: nó đọc/ghi nhãn qua `exportBtn.querySelector('span')`, và nút
do `iconButton()` dựng vẫn có đúng một `<span>`. Dòng khôi phục nhãn trong `finally` vẫn ghi
`'Xuất PDF'` và vẫn đúng.

**Refactor này không có ngoại lệ nào cả.** Nếu bạn thấy buộc phải sửa một dòng bên trong handler,
dừng lại và báo cáo trước khi sửa.

- [ ] **Step 4: Sửa `iconButton` để nhận nhiều class**

Hàm hiện gán `className` thẳng. Nó vẫn đúng khi truyền `'btn btn--primary btn--lg'` vì
`el()` gán cả chuỗi. Đọc lại `el()` và `iconButton()` để xác nhận, và ghi kết quả vào báo cáo.
Nếu không đúng, sửa `iconButton` cho nhận chuỗi nhiều class — đây là hàm helper, không phải handler.

- [ ] **Step 5: Viết lại `render()`**

```ts
function render(): void {
  if (!appRoot) return

  const activeIsTextarea = document.activeElement?.tagName === 'TEXTAREA'
  const caret = activeIsTextarea
    ? (document.activeElement as HTMLTextAreaElement).selectionStart
    : null

  // A full re-render loses both panes' scroll offsets. With 33 cards the grid
  // would jump back to the top on every add, delete or keystroke.
  const sideScroll = appRoot.querySelector('.sidenav')?.scrollTop ?? 0
  const contentScroll = appRoot.querySelector('.content')?.scrollTop ?? 0

  appRoot.replaceChildren()
  appRoot.appendChild(renderTopNav())

  const workspace = el('div', 'workspace')
  workspace.appendChild(renderSideNav())
  workspace.appendChild(renderContent())
  appRoot.appendChild(workspace)

  const side = appRoot.querySelector('.sidenav')
  if (side) side.scrollTop = sideScroll
  const content = appRoot.querySelector('.content')
  if (content) content.scrollTop = contentScroll

  if (activeIsTextarea) {
    const textarea = appRoot.querySelector('textarea')
    if (textarea) {
      textarea.focus()
      if (caret !== null) textarea.setSelectionRange(caret, caret)
    }
  }

  scheduleSave()
}
```

Phần focus/caret giữ nguyên từng ký tự. Dòng `scheduleSave()` giữ nguyên vị trí cuối hàm.

- [ ] **Step 6: Đổi tên hai hàm cũ thành hai hàm vỏ tạm**

Để build chạy được ở trạng thái trung gian, đổi `renderSummarySection` thành `renderSideNav` và
`renderImagesSection` thành `renderContent`, và đổi thẻ bao ngoài của mỗi hàm:

```ts
  const section = el('aside', 'sidenav')   // trong renderSideNav
  const section = el('main', 'content')    // trong renderContent
```

Nội dung bên trong hai hàm chưa đụng tới ở task này — Task 3 và 4 dựng lại.
Xoá `renderExportSection` sau khi đã chuyển hết nội dung của nó.

- [ ] **Step 7: Kiểm tra**

```bash
npx tsc --noEmit
npx vitest run
npm run build
```

Kỳ vọng: `tsc` sạch, 86/86 pass, build thành công. Giao diện lúc này còn dở dang — bình thường.

- [ ] **Step 8: Đối chiếu handler**

```bash
git diff src/app/ui.ts
```

Với **mỗi** handler bị di chuyển, đối chiếu thân hàm trước và sau, xác nhận không đổi một ký tự.
Liệt kê từng cái trong báo cáo kèm kết luận. Ngoại lệ duy nhất được phép là dòng khôi phục nhãn
nút Xuất PDF ở Step 3.

- [ ] **Step 9: Commit**

```bash
git add src/app/ui.ts
git commit -m "refactor: two-pane shell with a top nav, preserving pane scroll"
```

---

## Task 3: Cột trái — Summary dạng bảng

**Files:**
- Modify: `src/app/ui.ts`

**Interfaces:**
- Consumes: `parseSummary`, `buildMapping`, `el()`, `sanitiseFileName`
- Produces: `renderSideNav(): HTMLElement` hoàn chỉnh

- [ ] **Step 1: Viết lại `renderSideNav()`**

Đọc `renderSummarySection()` hiện tại trước. Ô textarea, handler `paste` và handler `input`
của nó **chuyển sang nguyên văn**, chỉ đổi phần bao ngoài.

```ts
function renderSideNav(): HTMLElement {
  const pane = el('aside', 'sidenav')

  const head = el('div', 'section-head')
  head.appendChild(el('h2', 'heading-4', 'Summary'))
  const rowCount = el('span', 'badge badge--neutral', `${state.summary.length} dòng`)
  head.appendChild(rowCount)
  pane.appendChild(head)

  const inputWrap = el('div', 'input')
  const textarea = el('textarea')
  textarea.placeholder = 'Bôi đen bảng trong Excel, Ctrl+C, rồi Ctrl+V vào đây.'
  textarea.value = state.summaryText
  // paste + input handlers moved verbatim from renderSummarySection
  inputWrap.appendChild(textarea)
  pane.appendChild(inputWrap)

  pane.appendChild(el('p', 'supporting', 'Dán đè để thay bảng khác.'))

  if (state.summary.length > 0) pane.appendChild(renderSummaryTable())

  pane.appendChild(renderExportField())
  return pane
}
```

- [ ] **Step 2: Viết `renderSummaryTable()`**

```ts
function renderSummaryTable(): HTMLElement {
  const table = el('table', 'table')

  const thead = el('thead')
  const hrow = el('tr')
  for (const label of ['#', 'Number', 'Amount']) {
    hrow.appendChild(el('th', undefined, label))
  }
  thead.appendChild(hrow)
  table.appendChild(thead)

  const tbody = el('tbody')
  for (const row of state.summary) {
    const tr = el('tr', row.isCash ? 'is-cash' : undefined)
    tr.appendChild(el('td', undefined, row.itemNo))
    tr.appendChild(el('td', undefined, row.numberNo))
    tr.appendChild(el('td', undefined, row.amountRaw))
    tbody.appendChild(tr)
  }
  table.appendChild(tbody)
  return table
}
```

Không dựng dòng Tổng. Demo có nó vì dữ liệu giả, nhưng `parseSummary` cố ý loại bỏ dòng
`Total Checks` khỏi `state.summary`, nên tổng thật không có sẵn để hiển thị. Ghi rõ trong báo cáo
rằng bạn đã bỏ dòng này và vì sao.

- [ ] **Step 3: Viết `renderExportField()`**

Phần này nhận ô nhập tên file, ô chọn kiểu sắp xếp và dòng trạng thái từ hai hàm cũ.

```ts
function renderExportField(): HTMLElement {
  const wrap = el('div')

  const head = el('div', 'section-head')
  head.appendChild(el('h2', 'heading-4', 'Nhập ảnh'))
  wrap.appendChild(head)

  const sortLabel = el('label', 'field')
  sortLabel.appendChild(el('span', undefined, 'Sắp xếp folder theo'))
  const sortSelect = el('select', 'select')
  for (const [value, text] of [
    ['name', 'Tên file'],
    ['date', 'Ngày tải về (cũ → mới)'],
  ] as const) {
    const opt = el('option', undefined, text)
    opt.value = value
    sortSelect.appendChild(opt)
  }
  sortSelect.value = state.folderSortMode
  // sortSelect.onchange moved verbatim from renderImagesSection
  sortLabel.appendChild(sortSelect)
  wrap.appendChild(sortLabel)

  const nameHead = el('div', 'section-head')
  nameHead.style.marginTop = '24px'
  nameHead.appendChild(el('h2', 'heading-4', 'Tên file PDF'))
  wrap.appendChild(nameHead)

  const nameWrap = el('div', 'input')
  const nameInput = el('input')
  nameInput.type = 'text'
  nameInput.value = state.pdfFileName
  // nameInput.oninput moved verbatim from renderExportSection
  nameWrap.appendChild(nameInput)
  wrap.appendChild(nameWrap)

  wrap.appendChild(el('p', 'supporting', `Sẽ lưu thành ${sanitiseFileName(state.pdfFileName)}.pdf`))
  wrap.appendChild(renderExportStatus())
  return wrap
}
```

`sortSelect.onchange` và `nameInput.oninput` chuyển sang **nguyên văn** từ hai hàm cũ.
`nameInput.oninput` hiện **không còn trong file** — Task 2 đã bỏ nó cùng lúc với việc xoá
`renderExportSection`. Lấy lại nguyên văn từ commit `a2ebf6c`, đủ cả ba dòng:

```ts
  nameInput.oninput = () => {
    state = { ...state, pdfFileName: nameInput.value }
    scheduleSave()
  }
```

Đừng bỏ sót `scheduleSave()` — thiếu nó thì đổi tên file sẽ không được lưu vào phiên.

- [ ] **Step 3b: Đưa lại dòng trạng thái xuất PDF**

`renderExportSection()` cũ có một dòng nói cho user biết vì sao xuất được hay không. Task 2 xoá
hàm đó và dòng này chưa có chỗ ở mới. Nút Xuất PDF nay chỉ ghi `Xuất PDF` và bị mờ khi không xuất
được — không tự nó giải thích lý do. Dòng này là chỗ giải thích.

Lấy nguyên văn hai chuỗi tiếng Việt từ commit `a2ebf6c`, dựng bằng helper `note()` sẵn có:

```ts
function renderExportStatus(): HTMLElement {
  const { pairs } = buildMapping(state.summary, state.images)
  const canExport = pairs.length > 0
  const box = el('div', canExport ? 'banner banner--info' : 'banner banner--warning')
  box.style.marginTop = '16px'
  box.appendChild(icon(canExport ? 'check-circle' : 'alert'))
  box.appendChild(
    el(
      'span',
      undefined,
      canExport
        ? `File PDF sẽ có ${pairs.length} trang. Các dòng Cash không sinh trang.`
        : 'Chưa xuất được — cần dán bảng Summary có ít nhất một dòng khác Cash.',
    ),
  )
  return box
}
```

Đối chiếu hai chuỗi với bản trong `a2ebf6c` từng ký tự trước khi commit.

- [ ] **Step 4: Kiểm tra**

```bash
npx tsc --noEmit
npx vitest run
npm run build
```

Kỳ vọng: `tsc` sạch, 86/86 pass, build thành công.

- [ ] **Step 5: Đối chiếu handler và commit**

Đọc `git diff src/app/ui.ts`, xác nhận bốn handler được di chuyển (`paste`, `input`, `onchange`,
`oninput`) không đổi nội dung. Liệt kê trong báo cáo.

```bash
git add src/app/ui.ts
git commit -m "refactor: side pane with a parsed summary table"
```

---

## Task 4: Cột phải — thanh công cụ và lưới thẻ

**Files:**
- Modify: `src/app/ui.ts`

**Interfaces:**
- Consumes: `buildMapping`, `entriesFromFiles`, `imagesFromClipboard`, `filesFromDataTransfer`, `newId`, `appendBatch`, `insertGap`, `removeById`, `moveEntry`, `thumbUrl`, `icon`, `iconButton`
- Produces: `renderContent(): HTMLElement`, `renderCard(...)` theo markup Astryx

- [ ] **Step 1: Viết lại `renderContent()`**

Đọc `renderImagesSection()` hiện tại trước. Bốn nút, ba `addEventListener` của khung kéo-thả,
và hai `<input type="file">` ẩn **chuyển sang nguyên văn**.

```ts
function renderContent(): HTMLElement {
  const pane = el('main', 'content')
  const { pairs, extraImages, warnings } = buildMapping(state.summary, state.images)

  const head = el('div', 'section-head')
  head.appendChild(el('h2', 'heading-4', 'Ảnh check'))
  head.appendChild(
    el('span', 'badge badge--blue', `${state.images.length} ảnh · ${pairs.length} cần ảnh`),
  )
  pane.appendChild(head)

  // toolbar: folderBtn, fileBtn, gapBtn + the two hidden inputs, moved verbatim
  // dropzone: the three drag listeners, moved verbatim
  // warnings: one .banner.banner--warning per entry in `warnings`
  // grid: one card per entry in state.images

  return pane
}
```

Thanh công cụ dùng `el('div', 'toolbar')`. Ba nút dùng `iconButton('folder' | 'image' | 'plus', ...)`
với class `'btn'`, riêng nút chèn ô trống dùng `'btn btn--ghost'`.

Mỗi cảnh báo dựng bằng một hàm nhỏ:

```ts
function banner(kind: 'warning' | 'info', text: string): HTMLElement {
  const box = el('div', `banner banner--${kind}`)
  box.appendChild(icon(kind === 'warning' ? 'alert' : 'check-circle'))
  box.appendChild(el('span', undefined, text))
  return box
}
```

- [ ] **Step 2: Viết lại `renderCard()` theo markup Astryx**

Giữ nguyên chữ ký hiện tại `(entry, index, isExtra, info)`. Mọi handler kéo-thả và nút xoá
**chuyển sang nguyên văn**, kể cả `card.classList.add('dragover')`.

```ts
function renderCard(
  entry: CheckImage,
  index: number,
  isExtra: boolean,
  info: CardInfo | null,
): HTMLElement {
  const card = el('div', 'card' + (isExtra ? ' is-extra' : '') + (entry.kind === 'gap' ? ' is-gap' : ''))
  card.draggable = true
  card.tabIndex = 0
  card.dataset['index'] = String(index)

  const frame = el('div', 'card__frame')
  if (entry.kind === 'image') {
    const img = el('img')
    img.src = thumbUrl(entry)
    img.alt = entry.fileName
    img.title = entry.fileName
    img.draggable = false
    frame.appendChild(img)
  } else {
    frame.textContent = 'Ô trống'
  }

  const del = el('button', 'card__del')
  del.title = 'Xoá'
  del.setAttribute('aria-label', 'Xoá')
  del.appendChild(icon('close'))
  // del.onclick moved verbatim
  frame.appendChild(del)
  card.appendChild(frame)

  const meta = el('div', 'card__meta')
  meta.appendChild(el('span', 'card__seq', String(index + 1).padStart(2, '0')))
  meta.appendChild(el('span', 'card__item', info ? `Item #${info.itemNo}` : 'Không dùng đến'))
  if (info) meta.appendChild(el('span', 'card__amt', info.amountRaw))
  card.appendChild(meta)

  const sub = el('div', 'card__sub')
  if (info) {
    sub.appendChild(el('span', 'badge badge--blue', `Check #${info.numberNo}`))
  } else {
    sub.appendChild(el('span', 'badge badge--warning', 'Dư'))
  }
  card.appendChild(sub)

  // dragstart / dragover / dragleave / drop listeners moved verbatim
  return card
}
```

Với thẻ `gap`, badge ghi `'Chưa có ảnh'` với class `badge badge--warning`.

- [ ] **Step 3: Kiểm tra**

```bash
npx tsc --noEmit
npx vitest run
npm run build
grep -n "classList.add('dragover')\|classList.add('hot')" src/app/ui.ts
```

Kỳ vọng: `tsc` sạch, 86/86 pass, build thành công, grep cuối vẫn ra đủ hai dòng.

- [ ] **Step 4: Đối chiếu handler và commit**

Liệt kê trong báo cáo mọi handler đã di chuyển ở task này và xác nhận từng cái không đổi nội dung.

```bash
git add src/app/ui.ts
git commit -m "refactor: content pane toolbar and Astryx card grid"
```

---

## Task 5: Lớp phủ xem ảnh và hộp thoại xác nhận

**Files:**
- Modify: `src/app/ui.ts`

**Interfaces:**
- Consumes: `buildMapping`, `thumbUrl`, `el`, `icon`
- Produces: `openImageViewer(startIndex: number): void`

- [ ] **Step 1: Viết `openImageViewer()`**

```ts
/**
 * The grid thumbnail is far too small to read the check number printed inside
 * a bank screenshot, and comparing that number against the mapped row is the
 * only way a user catches a mis-ordered import. This is that comparison.
 */
function openImageViewer(startIndex: number): void {
  let index = startIndex
  const dialog = el('dialog', 'viewer')

  const head = el('div', 'dlg__head')
  const title = el('h2', 'dlg__title')
  const chk = el('span', 'badge badge--blue')
  const amt = el('span', 'dlg__amt')
  head.append(title, chk, amt)

  const body = el('div', 'dlg__body')
  const img = el('img')
  img.alt = ''
  body.appendChild(img)

  const foot = el('div', 'dlg__foot')
  const prev = el('button', 'btn', '← Trước')
  const pos = el('span', 'dlg__pos')
  const next = el('button', 'btn', 'Sau →')
  const close = el('button', 'btn btn--primary', 'Đóng')
  foot.append(prev, pos, next, close)

  dialog.append(head, body, foot)

  const paint = (): void => {
    const { pairs } = buildMapping(state.summary, state.images)
    const entry = state.images[index]
    const pair = pairs[index]

    if (entry && entry.kind === 'image') {
      // Reuse the cached thumbnail URL: releaseUnusedThumbs already owns its
      // lifetime, so creating a second object URL here would leak.
      img.src = thumbUrl(entry)
      img.hidden = false
    } else {
      img.removeAttribute('src')
      img.hidden = true
    }

    title.textContent = pair ? `Item #${pair.row.itemNo}` : 'Không dùng đến'
    chk.textContent = pair ? `Check #${pair.row.numberNo}` : 'Ảnh dư'
    amt.textContent = pair ? pair.row.amountRaw : ''
    pos.textContent = `${index + 1} / ${state.images.length}`
    prev.disabled = index === 0
    next.disabled = index >= state.images.length - 1
  }

  const step = (delta: number): void => {
    const target = index + delta
    if (target < 0 || target >= state.images.length) return
    index = target
    paint()
  }

  prev.onclick = () => step(-1)
  next.onclick = () => step(1)
  close.onclick = () => dialog.close()
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') step(-1)
    if (event.key === 'ArrowRight') step(1)
  })
  dialog.addEventListener('close', () => dialog.remove())

  paint()
  document.body.appendChild(dialog)
  dialog.showModal()
}
```

- [ ] **Step 2: Nối lớp phủ vào thẻ**

Trong `renderCard`, thêm ngay trước dòng `return card`:

```ts
  card.addEventListener('click', () => openImageViewer(index))
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') openImageViewer(index)
  })
```

Đây là handler **mới**, được phép thêm. Không sửa handler kéo-thả nào.

Xác nhận bằng cách đọc: nút xoá đã có `e.stopPropagation()` trong `onclick` của nó, nên bấm xoá
không mở lớp phủ. Nếu không có, dừng lại và báo cáo — đừng tự thêm vào handler đang có.

- [ ] **Step 3: Thêm CSS cho lớp phủ nếu thiếu**

Các class `dlg__head`, `dlg__title`, `dlg__amt`, `dlg__body`, `dlg__foot`, `dlg__pos` đã có sẵn
trong stylesheet chép từ demo. Kiểm bằng grep. Chỉ thêm nếu thiếu, và chỉ thêm đúng cái thiếu.

Thêm một rule cho `img[hidden]` nếu cần để ảnh ẩn không chiếm chỗ.

- [ ] **Step 4: Dựng lại hộp thoại `confirmBatch` theo Astryx**

Đọc `confirmBatch()` hiện tại. **Toàn bộ logic sắp xếp, hai nút và cơ chế `resolve` giữ nguyên
nguyên văn.** Chỉ đổi phần bao ngoài sang cấu trúc Astryx:

- `dialog` không cần class thêm — rule `dialog` trong stylesheet đã lo bo góc, bóng và scrim
- Tiêu đề bọc trong `div.dlg__head` với `h2.dlg__title`
- Phần thân bọc trong `div.dlg__body`, nhưng đổi `align-items` bằng một class riêng nếu danh sách
  cần căn trên thay vì căn giữa — thêm `.dlg__body--list { display: block; }` vào stylesheet
- Hai nút bọc trong `div.dlg__foot`, nút xác nhận dùng `btn btn--primary`, nút huỷ dùng `btn`
- Ô chọn kiểu sắp xếp giữ nguyên vị trí trong hộp thoại, đổi sang `label.field` + `select.select`

- [ ] **Step 5: Kiểm tra**

```bash
npx tsc --noEmit
npx vitest run
npm run build
grep -rn "innerHTML" src/
```

Kỳ vọng: `tsc` sạch, 86/86 pass, build thành công, `innerHTML` chỉ ra đúng một dòng comment.

- [ ] **Step 6: Commit**

```bash
git add src/app/ui.ts src/styles.css
git commit -m "feat: full-size image viewer, and an Astryx confirm dialog"
```

---

## Task 6: Trạng thái rỗng, nghiệm thu, dọn dẹp

**Files:**
- Modify: `src/app/ui.ts`, `docs/superpowers/plans/2026-08-20-nghiem-thu.md`
- Delete: `tools/ui-demo.html`

- [ ] **Step 1: Ba trạng thái rỗng**

Trong `renderSideNav()`: khi `state.summary.length === 0`, không dựng bảng, và dòng
`.supporting` đổi thành `'Chưa có dữ liệu Summary. Dán bảng từ Excel vào ô trên.'`

Trong `renderContent()`: khi `state.images.length === 0`, thay lưới bằng

```ts
    pane.appendChild(el('p', 'supporting', 'Chưa có ảnh nào. Chọn folder, chọn file, hoặc dán ảnh bằng Ctrl+V.'))
```

căn giữa qua một class `.empty` thêm vào stylesheet:

```css
.empty { text-align: center; padding: var(--spacing-8) var(--spacing-4); color: var(--color-text-secondary); }
```

Khi `state.summary.length === 0` thì cột phải cũng hiện `.empty` với chữ
`'Dán bảng Summary trước để biết cần bao nhiêu ảnh.'` thay cho badge đếm.

- [ ] **Step 2: Chạy đủ bộ kiểm tra**

```bash
npm run test
npx tsc --noEmit
npm run build
```

Kỳ vọng: 86/86, sạch, build ra kích thước. Ghi lại kích thước.

- [ ] **Step 3: Đối chiếu toàn bộ diff của refactor**

```bash
git diff 908cbd8 -- src/app/ui.ts
```

`908cbd8` là commit spec, ngay trước plan này. Đọc hết. Với **mỗi** handler có trong bản cũ,
tìm nó trong bản mới và xác nhận thân hàm không đổi một ký tự. Lập bảng trong báo cáo:
tên handler, vị trí cũ, vị trí mới, kết luận.

Ngoại lệ duy nhất được phép: dòng khôi phục nhãn nút Xuất PDF trong `finally`, giờ ghi kèm số trang.

Nếu tìm thấy bất kỳ thay đổi nào khác bên trong một handler, hoặc bất kỳ câu lệnh `state = ...`
nào bị thêm/bớt/đổi thứ tự, **dừng lại và báo cáo** thay vì tự sửa.

- [ ] **Step 4: Thêm 6 mục nghiệm thu**

Mở `docs/superpowers/plans/2026-08-20-nghiem-thu.md`, đọc để nắm định dạng bảng và giọng văn,
rồi thêm sáu mục vào cuối bảng, đánh số tiếp, mỗi mục ô kết quả ghi `CHƯA KIỂM TRA`:

- **Hai cột cuộn độc lập.** Thêm đủ ảnh để cả hai cột dài hơn màn hình. Cuộn cột phải — cột trái
  phải đứng yên. Cuộn cột trái — cột phải phải đứng yên. Trang không có thanh cuộn chung.
- **Vị trí cuộn không nhảy.** Cuộn lưới xuống giữa, rồi xoá một thẻ. Lưới phải ở nguyên chỗ cũ,
  không nhảy về đầu. Làm lại với thao tác thêm ảnh và với việc gõ vào ô Summary.
- **Lớp phủ xem ảnh.** Bấm một thẻ. Ảnh hiện cỡ lớn, đọc được số check in trên ảnh. So số đó với
  `Check #` trên tiêu đề lớp phủ. Bấm `←` `→` và phím mũi tên để lướt, `Esc` để đóng.
- **Kéo-thả không mở lớp phủ.** Kéo một thẻ sang vị trí khác rồi thả. Thẻ phải đổi chỗ và lớp phủ
  **không** được mở ra.
- **Nút xoá không mở lớp phủ.** Rê chuột lên thẻ, bấm dấu `×`. Thẻ bị xoá, lớp phủ không mở.
- **Hành vi Astryx.** Rê chuột lên nút — có lớp tint chồng lên, không phải đổi màu. Bấm giữ — nút
  thu nhỏ nhẹ. Bấm vào ô Summary — vòng sáng nằm bên trong ô. Bấm Tab qua các nút — viền đen 2px
  cách nút 3px.

- [ ] **Step 5: Xoá demo và commit**

```bash
git rm tools/ui-demo.html
git add src/app/ui.ts src/styles.css docs/superpowers/plans/2026-08-20-nghiem-thu.md
git commit -m "feat: empty states, acceptance items, and drop the UI demo"
```

Giữ lại `docs/reference/astryx-design-system.md` — nó là tài liệu tham chiếu lâu dài.

---

## Tự rà soát plan

**Đối chiếu với spec:**

| Mục spec | Task phụ trách |
|---|---|
| §3 sáu đặc điểm Astryx | Task 1 (toàn bộ nằm trong CSS chép từ demo) |
| §4 bảng màu, accent đen | Task 1 |
| §5 bố cục hai cột | Task 2 |
| §5 Summary dạng bảng đã parse | Task 3 |
| §6.1 lớp phủ xem ảnh | Task 5 |
| §6.2 giữ vị trí cuộn | Task 2 Step 5 |
| §6.3 badge phiên trên topnav | Task 2 Step 1–2 |
| §7 trạng thái chưa dán Summary / chưa có ảnh | Task 6 Step 1 |
| §7 hộp thoại xác nhận theo Astryx | Task 5 Step 4 |
| §8 ranh giới handler | Global Constraints, kiểm ở Task 2/3/4 Step cuối và Task 6 Step 3 |
| §9 nghiệm thu tự động 1–5 | Task 1 Step 3–4, Task 5 Step 5, Task 6 Step 2 |
| §9 nghiệm thu tự động 6 | Task 6 Step 3 |
| §9 nghiệm thu bằng mắt 7–12 | Task 6 Step 4 |

Không mục nào của spec thiếu task phụ trách.

**Nhất quán kiểu:** `renderTopNav`, `renderSessionControls`, `renderExportControls`, `renderSideNav`,
`renderSummaryTable`, `renderExportField`, `renderContent`, `renderCard`, `banner`, `openImageViewer`
— tên và chữ ký khớp giữa nơi khai báo và nơi gọi. `CardInfo` giữ nguyên định nghĩa hiện có.
Class CSS khai báo ở Task 1 đều được gắn vào markup ở Task 2–6.

**Sai lệch có chủ ý so với demo:** demo có dòng Tổng trong bảng Summary; plan bỏ nó (Task 3 Step 2)
vì `parseSummary` loại dòng `Total Checks` khỏi `state.summary`, nên giá trị đó không tồn tại trong
dữ liệu thật. Demo cũng không có ô nhập tên file PDF; plan đặt nó ở cột trái (Task 3 Step 3) vì
nó phải nằm đâu đó và cột trái là chỗ chứa các thiết lập.
