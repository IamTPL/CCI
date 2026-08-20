# Làm mới giao diện — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đổi giao diện công cụ tổng hợp ảnh Check sang hướng "thẻ nổi mềm" — nền xám rất nhạt, khối trắng bo tròn với bóng đổ mềm thay cho viền — mà không thay đổi bất kỳ hành vi nào.

**Architecture:** Viết lại toàn bộ `src/styles.css` quanh một bộ token CSS custom property. Trong `src/app/ui.ts` chỉ sửa phần dựng markup: thêm class name, thêm badge số bước, thêm icon SVG inline, và xoá các dòng gán `element.style.*` đang ghi đè CSS. Mọi hàm xử lý sự kiện và mọi câu lệnh gán `state` giữ nguyên từng ký tự.

**Tech Stack:** CSS thuần, TypeScript, esbuild. Không thêm dependency nào.

**Spec:** `docs/superpowers/specs/2026-08-20-ui-redesign-design.md`

## Global Constraints

- Sản phẩm là **một file HTML** chạy `file://` với **zero network request**. Không Google Fonts, không thư viện icon, không CSS framework. Font là system stack, icon vẽ inline.
- **Cấm `innerHTML`** ở mọi nơi trong `src/`. Icon SVG phải dựng bằng `document.createElementNS`.
- **Không đổi hành vi.** Cấm sửa: thân hàm xử lý sự kiện (`onclick`, `onchange`, `addEventListener`); mọi câu lệnh gán `state = ...`; logic khôi phục focus/con trỏ trong `render()`; `flushPendingReparse`; `shouldTakeClipboardImage`; logic kéo-thả.
- **Tên class mà JavaScript bật/tắt phải giữ nguyên:** `dragover` (trên `.card`) và `hot` (trên `.dropzone`).
- Không sửa gì trong `src/core/`, `src/app/session.ts`, `src/app/pdf-builder.ts`, `src/app/image-intake.ts`.
- Không đổi bố cục hay nội dung file PDF xuất ra.
- Không làm dark mode.
- Chữ giao diện tiếng Việt; code, tên hàm và comment tiếng Anh.
- Không sửa `package.json`, `tsconfig.json`, `vitest.config.ts`, `build.mjs`.
- 86 test hiện có phải luôn xanh. Chúng phủ `src/core/`, vốn không bị đụng tới.

---

## Cấu trúc file

| File | Thay đổi |
|---|---|
| `src/styles.css` | Viết lại toàn bộ (Task 1) |
| `src/app/ui.ts` | Thêm helper icon/note (Task 1), sửa markup từng vùng (Task 2-4) |
| `docs/superpowers/plans/2026-08-20-nghiem-thu.md` | Thêm 4 mục nghiệm thu bằng mắt (Task 5) |

Không tạo file mới. Không xoá file nào.

---

## Task 1: Bộ token, CSS mới toàn bộ, và helper icon

**Files:**
- Modify: `src/styles.css` (viết lại toàn bộ, 44 dòng cũ → mới)
- Modify: `src/app/ui.ts` (chỉ thêm helper mới, chưa dùng)

**Interfaces:**
- Consumes: hàm `el(tag, className?, text?)` sẵn có trong `ui.ts`
- Produces:
  - `type IconName = 'folder' | 'image' | 'plus' | 'upload' | 'download' | 'check-circle' | 'alert' | 'close'`
  - `icon(name: IconName): SVGSVGElement`
  - `iconButton(name: IconName, label: string, className?: string): HTMLButtonElement`
  - `note(kind: 'ok' | 'warn', text: string): HTMLDivElement`
  - Các class CSS mà Task 2-4 sẽ dùng: `.section-head`, `.step`, `.field`, `.toolbar--end`, `.banner--ok`, `.banner--warn`, `.section--sticky`, `.icon`

Sau task này giao diện đã đổi phần lớn, vì hầu hết style bám vào tên thẻ và các class sẵn có. Badge số bước, icon và thanh trạng thái hai màu chưa xuất hiện — chúng cần markup từ Task 2-4.

- [ ] **Step 1: Viết lại `src/styles.css`**

Thay toàn bộ nội dung file bằng:

```css
/* ============================================================
   Design tokens
   ============================================================ */
:root {
  --canvas: #f6f7f9;
  --surface: #ffffff;
  --surface-sunken: #f2f4f7;
  --border: #e4e7ec;
  --border-strong: #d0d5dd;
  --text: #111827;
  --text-muted: #667085;
  --accent: #2563eb;
  --accent-hover: #1d4ed8;
  --accent-soft: #eff6ff;
  --ok-fg: #027a48;
  --ok-bg: #ecfdf3;
  --warn-fg: #b54708;
  --warn-bg: #fffaeb;
  --danger: #d92d20;

  --r-lg: 12px;
  --r-md: 10px;
  --r-sm: 8px;

  --sh-sm: 0 1px 2px rgba(16, 24, 40, .06);
  --sh-card: 0 1px 3px rgba(16, 24, 40, .08), 0 1px 2px rgba(16, 24, 40, .04);
  --sh-lift: 0 4px 12px rgba(16, 24, 40, .12);
  --sh-dialog: 0 20px 40px -8px rgba(16, 24, 40, .24);
  --ring: 0 0 0 3px rgba(37, 99, 235, .24);

  /* Segoe UI Variable ships with Windows 11 and reads noticeably more
     modern than plain Segoe UI, at no download cost. */
  --font: "Segoe UI Variable Text", "Segoe UI", -apple-system, system-ui,
          Roboto, Helvetica, Arial, sans-serif;
  --font-mono: "Cascadia Mono", Consolas, "SF Mono", Menlo, monospace;
}

* { box-sizing: border-box; }

body {
  font-family: var(--font);
  font-size: 14px;
  line-height: 1.5;
  margin: 0;
  color: var(--text);
  background: var(--canvas);
  -webkit-font-smoothing: antialiased;
}

#app { max-width: 1120px; margin: 0 auto; padding: 28px 20px 32px; }

h1 {
  font-size: 21px;
  font-weight: 600;
  letter-spacing: -.01em;
  margin: 0 0 18px;
}

/* ============================================================
   Blocks
   ============================================================ */
section {
  background: var(--surface);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  padding: 20px;
  margin-bottom: 14px;
}

/* Step 3 floats above the grid: with 33 cards the export button would
   otherwise sit far below the fold. */
.section--sticky {
  position: sticky;
  bottom: 12px;
  z-index: 5;
  box-shadow: 0 -1px 3px rgba(16, 24, 40, .04),
              0 8px 24px -6px rgba(16, 24, 40, .18);
}

section > h2 {
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
  margin: 0 0 14px;
}

.section-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 14px;
}
.section-head h2 { margin: 0; }

.step {
  flex: none;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* ============================================================
   Icons
   ============================================================ */
.icon {
  flex: none;
  width: 16px;
  height: 16px;
  display: block;
}

/* ============================================================
   Controls
   ============================================================ */
button {
  font: inherit;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 14px;
  border: 1px solid var(--border-strong);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--text);
  box-shadow: var(--sh-sm);
  cursor: pointer;
  transition: background .12s, box-shadow .12s, border-color .12s, color .12s;
}
button:hover:not(:disabled) { background: #f9fafb; }
button:active:not(:disabled) { box-shadow: none; }
button:disabled { opacity: .5; box-shadow: none; cursor: not-allowed; }

button.primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}
button.primary:hover:not(:disabled) {
  background: var(--accent-hover);
  border-color: var(--accent-hover);
}

input[type="text"], select, textarea {
  font: inherit;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: var(--r-md);
  padding: 8px 10px;
  transition: border-color .12s, box-shadow .12s;
}
select { cursor: pointer; }

textarea {
  width: 100%;
  min-height: 112px;
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.55;
  padding: 12px;
  resize: vertical;
}

/* Keyboard focus was nearly invisible before. */
button:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible {
  outline: none;
  border-color: var(--accent);
  box-shadow: var(--ring);
}

.field {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-muted);
}

.toolbar {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.toolbar--end {
  justify-content: flex-end;
  margin: 18px 0 0;
}

/* ============================================================
   Status and warnings
   ============================================================ */
.status-ok, .warn {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  border-radius: var(--r-md);
  padding: 9px 12px;
}
.status-ok .icon, .warn .icon { margin-top: 2px; }
.status-ok { background: var(--ok-bg); color: var(--ok-fg); }
.warn { background: var(--warn-bg); color: var(--warn-fg); margin-bottom: 8px; }

.banner {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 11px 14px;
  border-radius: var(--r-lg);
  margin-bottom: 16px;
  font-size: 13px;
  background: var(--warn-bg);
  color: var(--warn-fg);
}
.banner > span { margin-right: auto; }
.banner button { background: var(--surface); }
.banner--ok { background: var(--ok-bg); color: var(--ok-fg); }
.banner--warn { background: var(--warn-bg); color: var(--warn-fg); }

/* ============================================================
   Image grid
   ============================================================ */
.grid { display: flex; flex-wrap: wrap; gap: 12px; }

.card {
  width: 168px;
  padding: 10px;
  position: relative;
  background: var(--surface);
  border-radius: var(--r-md);
  box-shadow: var(--sh-card);
  cursor: grab;
  transition: box-shadow .14s, transform .14s, opacity .14s;
}
.card:hover { box-shadow: var(--sh-lift); transform: translateY(-1px); }
.card:active { cursor: grabbing; }
.card.dragover { box-shadow: 0 0 0 2px var(--accent), var(--sh-lift); }
.card.extra { opacity: .55; }
.card.extra:hover { opacity: .85; }

.card .seq {
  display: inline-block;
  min-width: 22px;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--surface-sunken);
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 600;
  text-align: center;
}

.card img {
  width: 100%;
  height: 96px;
  object-fit: contain;
  background: var(--surface-sunken);
  border-radius: var(--r-sm);
  display: block;
  margin: 8px 0;
}

.card .gapbox {
  height: 96px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--r-sm);
  background: repeating-linear-gradient(45deg,
    #fafbfc, #fafbfc 8px, #f0f2f5 8px, #f0f2f5 16px);
  color: var(--text-muted);
  font-size: 12px;
  margin: 8px 0;
}

.card .meta { font-size: 12.5px; line-height: 1.5; color: var(--text-muted); }
.card .meta b { font-size: 13px; font-weight: 600; color: var(--text); }

.card .del {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 22px;
  height: 22px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  border: none;
  border-radius: 999px;
  background: var(--surface);
  box-shadow: var(--sh-sm);
  color: var(--text-muted);
}
.card .del:hover:not(:disabled) { background: var(--danger); color: #fff; }
.card .del .icon { width: 13px; height: 13px; }

/* ============================================================
   Drop zone
   ============================================================ */
.dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  border: 2px dashed var(--border-strong);
  border-radius: var(--r-lg);
  background: #fbfcfd;
  padding: 22px 20px;
  text-align: center;
  color: var(--text-muted);
  font-size: 13px;
  margin-bottom: 14px;
  transition: border-color .12s, background .12s, color .12s;
}
.dropzone .icon {
  width: 22px;
  height: 22px;
  color: var(--border-strong);
  transition: color .12s;
}
.dropzone.hot {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent);
}
.dropzone.hot .icon { color: var(--accent); }

/* ============================================================
   Confirm dialog
   ============================================================ */
dialog {
  border: none;
  border-radius: var(--r-lg);
  box-shadow: var(--sh-dialog);
  padding: 22px;
  max-width: 540px;
  width: calc(100vw - 48px);
  background: var(--surface);
  color: var(--text);
}
dialog::backdrop { background: rgba(16, 24, 40, .4); }
dialog h3 { font-size: 16px; font-weight: 600; margin: 0 0 6px; }
dialog p { font-size: 13px; color: var(--text-muted); margin: 0 0 14px; }
dialog ol {
  max-height: 280px;
  overflow-y: auto;
  font-size: 13px;
  margin: 12px 0 0;
  padding: 10px 12px 10px 32px;
  background: var(--surface-sunken);
  border-radius: var(--r-md);
}
dialog ol li { padding: 2px 0; }
```

- [ ] **Step 2: Thêm helper icon vào `src/app/ui.ts`**

Chèn ngay **sau** hàm `el()` (kết thúc bằng `return node` và `}`). Không sửa `el()`.

```ts
const SVG_NS = 'http://www.w3.org/2000/svg'

type IconName =
  | 'folder'
  | 'image'
  | 'plus'
  | 'upload'
  | 'download'
  | 'check-circle'
  | 'alert'
  | 'close'

const ICON_PATHS: Record<IconName, readonly string[]> = {
  folder: [
    'M2 5.25A1.25 1.25 0 0 1 3.25 4h2.6a1 1 0 0 1 .8.4l.9 1.2h5.2A1.25 1.25 0 0 1 14 6.85v4.9A1.25 1.25 0 0 1 12.75 13h-9.5A1.25 1.25 0 0 1 2 11.75z',
  ],
  image: [
    'M3.25 2.75h9.5a.5.5 0 0 1 .5.5v9.5a.5.5 0 0 1-.5.5h-9.5a.5.5 0 0 1-.5-.5v-9.5a.5.5 0 0 1 .5-.5z',
    'M2.75 10.5 6 7.5l2.25 2.25L10.5 7.5l2.75 2.75',
    'M6.25 5.75a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0z',
  ],
  plus: ['M8 3.75v8.5', 'M3.75 8h8.5'],
  upload: [
    'M8 10.75V3.5',
    'M5.25 6.25 8 3.5l2.75 2.75',
    'M3 11v1.25A1.25 1.25 0 0 0 4.25 13.5h7.5A1.25 1.25 0 0 0 13 12.25V11',
  ],
  download: ['M8 3.25v7.5', 'M5.25 8 8 10.75 10.75 8', 'M3 12.75h10'],
  'check-circle': ['M14 7.4V8a6 6 0 1 1-3.56-5.48', 'M13.75 3.5 8 9.25 6.25 7.5'],
  alert: ['M8 2.75 14.25 13.5H1.75z', 'M8 6.5v3', 'M8 11.5h.01'],
  close: ['M4.5 4.5 11.5 11.5', 'M11.5 4.5 4.5 11.5'],
}

/**
 * Icons are hand-drawn inline SVG. The page ships as a single file and may
 * never reach the network, so an icon font or sprite sheet is not an option,
 * and innerHTML is banned in this file — hence createElementNS.
 */
function icon(name: IconName): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('class', 'icon')
  svg.setAttribute('viewBox', '0 0 16 16')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.6')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  for (const d of ICON_PATHS[name]) {
    const path = document.createElementNS(SVG_NS, 'path')
    path.setAttribute('d', d)
    svg.appendChild(path)
  }
  return svg
}

function iconButton(name: IconName, label: string, className?: string): HTMLButtonElement {
  const button = el('button', className)
  button.appendChild(icon(name))
  button.appendChild(el('span', undefined, label))
  return button
}

function note(kind: 'ok' | 'warn', text: string): HTMLDivElement {
  const box = el('div', kind === 'ok' ? 'status-ok' : 'warn')
  box.appendChild(icon(kind === 'ok' ? 'check-circle' : 'alert'))
  box.appendChild(el('span', undefined, text))
  return box
}

function sectionHead(step: string, title: string): HTMLDivElement {
  const head = el('div', 'section-head')
  head.appendChild(el('span', 'step', step))
  head.appendChild(el('h2', undefined, title))
  return head
}
```

- [ ] **Step 3: Kiểm tra biên dịch và build**

```bash
npx tsc --noEmit
npm run build
```

Kỳ vọng: `tsc` không lỗi. Build in ra kích thước file.

TypeScript có thể cảnh báo `icon`, `iconButton`, `note`, `sectionHead` khai báo mà chưa dùng. Nếu `tsc` **báo lỗi** (không phải cảnh báo) vì `noUnusedLocals`, kiểm tra `tsconfig.json` — hiện không bật cờ đó, nên không nên xảy ra. Nếu xảy ra thật, dừng lại và báo cáo, đừng thêm cờ hay ép kiểu để né.

- [ ] **Step 4: Chạy test**

```bash
npx vitest run
```

Kỳ vọng: 86/86 pass. Task này không đụng tới `src/core/`.

- [ ] **Step 5: Xác nhận không có URL ngoài**

```bash
grep -cE "(src|href)=[\"']https?://" dist/check-pdf-tool.html
```

Kỳ vọng: `0`. Nếu lớn hơn 0, có font hoặc tài nguyên ngoài lọt vào — dừng và báo cáo.

- [ ] **Step 6: Commit**

```bash
git add src/styles.css src/app/ui.ts
git commit -m "style: new soft-card design tokens and inline icon helpers"
```

---

## Task 2: Tiêu đề bước và thanh trạng thái phiên

**Files:**
- Modify: `src/app/ui.ts`

**Interfaces:**
- Consumes: `sectionHead(step, title)`, `icon(name)` từ Task 1
- Produces: markup có badge số bước; thanh trạng thái mang class `banner banner--ok` hoặc `banner banner--warn`

- [ ] **Step 1: Đổi tiêu đề ba section sang badge số bước**

Trong `renderSummarySection`, `renderImagesSection` và `renderExportSection`, mỗi hàm hiện có đúng một dòng dạng:

```ts
  section.appendChild(el('h2', undefined, 'Bước 1 — Dán bảng Summary từ Excel'))
```

Thay lần lượt bằng:

```ts
  section.appendChild(sectionHead('1', 'Dán bảng Summary từ Excel'))
```

```ts
  section.appendChild(sectionHead('2', 'Thêm ảnh check'))
```

```ts
  section.appendChild(sectionHead('3', 'Xuất PDF'))
```

Chú ý: chữ `Bước N — ` bị bỏ khỏi tiêu đề vì con số đã nằm trong badge. Phần chữ còn lại phải khớp **từng ký tự** với bản gốc sau dấu gạch dài, kể cả dấu tiếng Việt.

- [ ] **Step 2: Tách thanh trạng thái phiên thành hai màu**

Trong `renderSessionBanner`, dòng đầu hiện là:

```ts
  const bar = el('div', 'banner')
```

Thay bằng:

```ts
  const bar = el('div', storageWorks ? 'banner banner--ok' : 'banner banner--warn')
```

Rồi thêm icon vào trước dòng chữ. Hàm hiện có nhánh `if (storageWorks) { ... } else { ... }` mà mỗi nhánh gọi `bar.appendChild(el('span', undefined, '<chữ>'))`. Chèn `bar.appendChild(icon(storageWorks ? 'check-circle' : 'alert'))` **ngay trước** khối `if` đó.

**Không sửa** biến `storageWorks`, không sửa nội dung hai chuỗi tiếng Việt, không sửa ba nút bên dưới.

- [ ] **Step 3: Kiểm tra**

```bash
npx tsc --noEmit
npx vitest run
npm run build
```

Kỳ vọng: `tsc` sạch, 86/86 pass, build thành công.

- [ ] **Step 4: Xác nhận không đổi hành vi**

```bash
git diff src/app/ui.ts
```

Đọc lại diff. Mọi dòng thêm/bớt phải thuộc một trong: tạo phần tử, gán class, thêm icon. Nếu thấy bất kỳ dòng nào chứa `addEventListener`, `onclick`, `onchange`, hay `state =` — hoàn tác dòng đó.

- [ ] **Step 5: Commit**

```bash
git add src/app/ui.ts
git commit -m "style: numbered step badges and a two-state session banner"
```

---

## Task 3: Bước 2 — thanh công cụ, khung kéo-thả, cảnh báo, thẻ ảnh

Đây là vùng người dùng nhìn lâu nhất.

**Files:**
- Modify: `src/app/ui.ts`

**Interfaces:**
- Consumes: `iconButton`, `icon`, `note` từ Task 1
- Produces: không có gì cho task sau

- [ ] **Step 1: Thêm icon cho ba nút của thanh công cụ**

Trong `renderImagesSection`, ba dòng hiện có dạng:

```ts
  const folderBtn = el('button', undefined, 'Chọn folder')
```

Thay ba dòng tương ứng bằng:

```ts
  const folderBtn = iconButton('folder', 'Chọn folder')
```

```ts
  const fileBtn = iconButton('image', 'Chọn file ảnh')
```

```ts
  const gapBtn = iconButton('plus', 'Chèn ô trống vào cuối')
```

Giữ nguyên tên biến và các dòng `.onclick` gán ngay bên dưới — không đụng vào chúng.

- [ ] **Step 2: Bỏ style inline của nhãn sắp xếp**

Trong cùng hàm, xoá dòng:

```ts
  sortLabel.style.fontSize = '13px'
```

và đổi dòng tạo nhãn từ:

```ts
  const sortLabel = el('label', undefined, 'Sắp xếp ảnh trong folder theo: ')
```

thành:

```ts
  const sortLabel = el('label', 'field', 'Sắp xếp ảnh trong folder theo: ')
```

- [ ] **Step 3: Thêm icon vào khung kéo-thả**

Dòng hiện tại tạo khung kéo-thả có dạng `const dropzone = el('div', 'dropzone', '<chuỗi tiếng Việt dài>')`.

Đổi thành hai bước, giữ nguyên **từng ký tự** của chuỗi tiếng Việt:

```ts
  const dropzone = el('div', 'dropzone')
  dropzone.appendChild(icon('upload'))
  dropzone.appendChild(
    el('span', undefined,
      'Kéo-thả folder hoặc ảnh vào đây · hoặc chụp bằng Win+Shift+S rồi bấm Ctrl+V'),
  )
```

Nếu chuỗi trong file khác chuỗi trên dù chỉ một ký tự, dùng chuỗi **trong file**, không dùng chuỗi ở đây.

Giữ nguyên ba `dropzone.addEventListener(...)` ngay bên dưới.

- [ ] **Step 4: Thêm icon vào các dòng cảnh báo**

Trong cùng hàm có vòng lặp dạng:

```ts
  for (const w of warnings) section.appendChild(el('div', 'warn', w))
```

Thay bằng:

```ts
  for (const w of warnings) section.appendChild(note('warn', w))
```

Và dòng lưới rỗng:

```ts
    grid.appendChild(el('div', 'warn', 'Chưa có ảnh nào.'))
```

thay bằng:

```ts
    grid.appendChild(note('warn', 'Chưa có ảnh nào.'))
```

- [ ] **Step 5: Đổi nút xoá thẻ sang icon**

Trong `renderCard`, dòng hiện tại:

```ts
  const del = el('button', 'del', '×')
```

Thay bằng:

```ts
  const del = el('button', 'del')
  del.appendChild(icon('close'))
```

Giữ nguyên `del.title = 'Xoá'` và `del.onclick = ...` ngay bên dưới.

- [ ] **Step 6: Kiểm tra**

```bash
npx tsc --noEmit
npx vitest run
npm run build
```

Kỳ vọng: `tsc` sạch, 86/86 pass, build thành công.

- [ ] **Step 7: Xác nhận không đổi hành vi**

```bash
git diff src/app/ui.ts
```

Kiểm tra như Task 2 Step 4. Đặc biệt xác nhận: `card.classList.add('dragover')`, `card.classList.remove('dragover')`, `dropzone.classList.add('hot')`, `dropzone.classList.remove('hot')` vẫn còn nguyên và không đổi tên class.

- [ ] **Step 8: Commit**

```bash
git add src/app/ui.ts
git commit -m "style: icons on the step 2 controls, drop zone and cards"
```

---

## Task 4: Bước 1, Bước 3, hộp thoại xác nhận, và thanh dính đáy

**Files:**
- Modify: `src/app/ui.ts`

**Interfaces:**
- Consumes: `iconButton`, `note` từ Task 1
- Produces: không có gì cho task sau

- [ ] **Step 1: Dòng trạng thái Bước 1**

Trong `renderSummarySection`, khối hiện tại là:

```ts
  const status = el('div', state.summary.length > 0 ? 'status-ok' : 'warn')
  status.textContent =
    state.summary.length > 0 ? summaryStatusText() : 'Chưa có dữ liệu Summary.'
  status.style.marginTop = '10px'
  section.appendChild(status)
```

Thay bằng:

```ts
  const hasSummary = state.summary.length > 0
  const status = note(
    hasSummary ? 'ok' : 'warn',
    hasSummary ? summaryStatusText() : 'Chưa có dữ liệu Summary.',
  )
  status.style.marginTop = '10px'
  section.appendChild(status)
```

Giữ lại dòng `status.style.marginTop` — đó là khoảng cách riêng dưới ô textarea, không có class nào thay thế và thêm một class chỉ để đặt một lề là thừa.

- [ ] **Step 2: Bỏ style inline ở Bước 3 và thêm icon nút xuất**

Trong `renderExportSection`, xoá hai dòng:

```ts
  label.style.fontSize = '13px'
```

```ts
  nameInput.style.padding = '6px 8px'
```

Đổi dòng tạo nhãn từ `el('label', undefined, 'Tên file: ')` thành:

```ts
  const label = el('label', 'field', 'Tên file: ')
```

Đổi dòng tạo nút xuất từ `el('button', 'primary', 'Xuất PDF')` thành:

```ts
  const exportBtn = iconButton('download', 'Xuất PDF', 'primary')
```

**Cảnh báo quan trọng:** handler `exportBtn.onclick` đọc và ghi `exportBtn.textContent` để đổi nhãn thành `Đang dựng PDF...` rồi khôi phục. Nút giờ chứa một `<svg>` và một `<span>`, nên gán `textContent` sẽ **xoá mất icon**. Đây là chỗ duy nhất trong toàn plan mà một handler phải sửa, và chỉ được sửa đúng như sau — không đổi thêm gì trong handler đó:

- Thay `const original = exportBtn.textContent` bằng `const originalLabel = exportBtn.querySelector('span')`
- Thay `exportBtn.textContent = 'Đang dựng PDF...'` bằng `if (originalLabel) originalLabel.textContent = 'Đang dựng PDF...'`
- Thay `exportBtn.textContent = original` trong khối `finally` bằng `if (originalLabel) originalLabel.textContent = 'Xuất PDF'`

Hành vi giữ nguyên hệt: nút vẫn đổi nhãn khi đang dựng và trở lại sau đó, kể cả khi lỗi. Mọi dòng khác trong handler — `exportBtn.disabled`, `flushPendingReparse()`, `buildMapping`, `buildPdf`, `downloadBlob`, `window.alert`, khối `finally` — giữ nguyên từng ký tự.

- [ ] **Step 2b: Dòng trạng thái Bước 3**

Cuối `renderExportSection` có một biến cục bộ tên `note` — nó **che mất** hàm `note()` thêm ở Task 1, nên phải đổi tên trước đã. Khối hiện tại:

```ts
  const note = el(
    'div',
    pairs.length === 0 ? 'warn' : 'status-ok',
    pairs.length === 0
      ? 'Chưa xuất được — cần dán bảng Summary có ít nhất một dòng khác Cash.'
      : `File PDF sẽ có ${pairs.length} trang. Các dòng Cash không sinh trang.`,
  )
  section.appendChild(note)
```

Thay bằng:

```ts
  const canExport = pairs.length > 0
  const statusLine = note(
    canExport ? 'ok' : 'warn',
    canExport
      ? `File PDF sẽ có ${pairs.length} trang. Các dòng Cash không sinh trang.`
      : 'Chưa xuất được — cần dán bảng Summary có ít nhất một dòng khác Cash.',
  )
  section.appendChild(statusLine)
```

Hai chuỗi tiếng Việt đảo vị trí vì điều kiện bị đảo — đọc kỹ để không gán nhầm chuỗi cho nhánh sai. Nội dung từng chuỗi giữ nguyên từng ký tự.

- [ ] **Step 3: Cho Bước 3 dính đáy màn hình**

Trong `renderExportSection`, dòng đầu hiện là:

```ts
  const section = el('section')
```

Thay bằng:

```ts
  const section = el('section', 'section--sticky')
```

- [ ] **Step 4: Bỏ style inline trong hộp thoại xác nhận**

Trong `confirmBatch`, xoá hai dòng:

```ts
    bar.style.marginTop = '14px'
```

```ts
    bar.style.justifyContent = 'flex-end'
```

và đổi dòng tạo `bar` từ `el('div', 'toolbar')` thành:

```ts
    const bar = el('div', 'toolbar toolbar--end')
```

Cùng hàm còn một dòng `sortLabel.style.fontSize = '13px'`. Xoá nó và đổi dòng tạo nhãn tương ứng sang `el('label', 'field', 'Sắp xếp theo: ')`, giữ nguyên chuỗi tiếng Việt đang có trong file.

- [ ] **Step 5: Bỏ style inline ở thanh trạng thái phiên**

Trong `renderSessionBanner` có `openInput.style.display = 'none'`; trong `renderImagesSection` có `folderInput.style.display = 'none'` và `fileInput.style.display = 'none'`.

**Giữ nguyên cả ba.** Chúng ẩn các `<input type="file">` thật mà nút bấm kích hoạt — đó là hành vi, không phải trang trí.

Xác nhận bằng cách đọc lại: sau task này, `grep -n "\.style\." src/app/ui.ts` chỉ còn đúng bốn dòng — ba dòng `display = 'none'` trên và một dòng `status.style.marginTop`.

- [ ] **Step 6: Kiểm tra**

```bash
npx tsc --noEmit
npx vitest run
npm run build
grep -cE "(src|href)=[\"']https?://" dist/check-pdf-tool.html
grep -rn "innerHTML" src/
```

Kỳ vọng: `tsc` sạch, 86/86 pass, build thành công, `0` URL ngoài, không dòng `innerHTML` nào.

- [ ] **Step 7: Xác nhận không đổi hành vi**

```bash
git diff src/app/ui.ts
```

Ngoài ba dòng đã nêu ở Step 2 về nhãn nút xuất, diff không được chứa bất kỳ thay đổi nào bên trong một `addEventListener`, `onclick`, `onchange`, hay bất kỳ câu lệnh `state = ...` nào.

- [ ] **Step 8: Commit**

```bash
git add src/app/ui.ts
git commit -m "style: restyle step 1, step 3 and the confirm dialog; float step 3"
```

---

## Task 5: Nghiệm thu và tài liệu

**Files:**
- Modify: `docs/superpowers/plans/2026-08-20-nghiem-thu.md`

**Interfaces:**
- Consumes: toàn bộ Task 1-4
- Produces: bản build phát hành

- [ ] **Step 1: Chạy đủ bộ kiểm tra**

```bash
npm run test
npx tsc --noEmit
npm run build
```

Kỳ vọng: 86/86 pass, `tsc` sạch, build in ra kích thước. Ghi lại kích thước — nó không nên tăng quá vài KB so với 750 KB, vì CSS và icon đều rất nhỏ.

- [ ] **Step 2: Đối chiếu toàn bộ diff giao diện với ranh giới đã cam kết**

```bash
git diff 5d12ca4 -- src/app/ui.ts
```

Đọc hết. Với **mỗi** dòng thay đổi, tự trả lời: dòng này dựng markup hay đổi hành vi? Chỉ có đúng ba dòng được phép nằm trong một handler — ba dòng đổi nhãn nút `Xuất PDF` ở Task 4 Step 2. Nếu tìm thấy dòng thứ tư, dừng lại và báo cáo.

Ghi kết quả đối chiếu vào báo cáo, kể cả khi sạch.

- [ ] **Step 3: Thêm 4 mục nghiệm thu bằng mắt**

Mở `docs/superpowers/plans/2026-08-20-nghiem-thu.md`, đọc để nắm định dạng bảng và cách viết các mục sẵn có, rồi thêm bốn mục mới vào cuối bảng, đánh số tiếp theo mục cuối cùng đang có. Mỗi mục có ô kết quả ghi `CHƯA KIỂM TRA`:

- **Chữ tiếng Việt không vỡ dấu.** Mở `dist/check-pdf-tool.html` bằng Chrome, đọc lướt toàn bộ chữ trên trang: tiêu đề, ba tiêu đề bước, chữ trên các nút, chữ trong khung kéo-thả, thanh trạng thái. Không được có ký tự hộp vuông hay dấu bị tách rời khỏi chữ.
- **Vòng focus thấy rõ khi đi bằng phím Tab.** Bấm Tab liên tục từ đầu trang. Mỗi nút, ô nhập và ô chọn khi được chọn phải có viền xanh và một quầng sáng xanh nhạt quanh nó. Không được có phần tử nào nhận focus mà không thấy dấu hiệu gì.
- **Thanh trạng thái phiên đúng màu.** Ngay khi mở công cụ: nếu thanh ghi "Phiên làm việc được lưu tự động trên máy này." thì nền phải xanh nhạt; nếu ghi "Trình duyệt không lưu được phiên tự động..." thì nền phải vàng nhạt. Trước đây luôn vàng nên nhìn như đang lỗi.
- **Bước 3 dính đáy màn hình.** Thêm đủ ảnh để lưới dài hơn một màn hình, rồi cuộn lên xuống. Khối "Xuất PDF" phải luôn nằm ở đáy cửa sổ, nổi trên lưới ảnh, không bị cuộn mất.

- [ ] **Step 4: Commit**

```bash
git add docs/superpowers/plans/2026-08-20-nghiem-thu.md
git commit -m "docs: add visual acceptance items for the redesigned UI"
```

---

## Tự rà soát plan

**Đối chiếu với spec:**

| Mục spec | Task phụ trách |
|---|---|
| §3 token màu, bo góc, bóng đổ, chữ | Task 1 Step 1 |
| §4 khối section | Task 1 Step 1 |
| §4 badge số bước | Task 1 Step 1 (CSS) + Task 2 Step 1 (markup) |
| §4 nút và vòng focus | Task 1 Step 1 |
| §4 thẻ ảnh, nút xoá, ô trống | Task 1 Step 1 + Task 3 Step 5 |
| §4 khung kéo-thả | Task 1 Step 1 + Task 3 Step 3 |
| §4 thanh trạng thái hai màu | Task 1 Step 1 + Task 2 Step 2 |
| §4 cảnh báo và trạng thái tốt | Task 1 Step 1 + Task 3 Step 4 + Task 4 Step 1 |
| §4 dialog | Task 1 Step 1 + Task 4 Step 4 |
| §4 Bước 3 dính đáy | Task 1 Step 1 + Task 4 Step 3 |
| §5 tám icon dựng bằng createElementNS | Task 1 Step 2 |
| §6 ranh giới thay đổi | Global Constraints + kiểm tra ở Task 2/3/4 Step cuối và Task 5 Step 2 |
| §7 nghiệm thu tự động 1-5 | Task 1 Step 3-5, Task 4 Step 6, Task 5 Step 1 |
| §7 nghiệm thu tự động 6 (review diff) | Task 5 Step 2 |
| §7 nghiệm thu bằng mắt 7-10 | Task 5 Step 3 |

Không mục nào của spec thiếu task phụ trách.

**Nhất quán kiểu:** `IconName`, `icon`, `iconButton`, `note`, `sectionHead` khai báo ở Task 1 Step 2 và dùng ở Task 2, 3, 4 đúng tên và đúng chữ ký. Các class CSS khai báo ở Task 1 Step 1 (`section-head`, `step`, `field`, `toolbar--end`, `banner--ok`, `banner--warn`, `section--sticky`, `icon`) đều được gắn vào markup ở Task 2-4.

**Sai lệch có chủ ý so với spec:** spec §6 cấm sửa thân hàm xử lý sự kiện, nhưng Task 4 Step 2 buộc phải sửa ba dòng trong `exportBtn.onclick`. Lý do là kỹ thuật chứ không phải chức năng: nút giờ chứa một `<svg>` cạnh chữ, nên cách đổi nhãn cũ bằng `textContent` sẽ xoá mất icon. Ba dòng đó chỉ đổi *cách* ghi nhãn, không đổi *khi nào* ghi. Đây là ngoại lệ duy nhất và được kiểm tra riêng ở Task 5 Step 2.
