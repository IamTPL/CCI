# Trang trộn PDF và vỏ đa trang — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm trang thứ hai để trộn nhiều PDF và xoá bớt trang, và biến thanh đỉnh thành thanh điều hướng giữa hai tính năng.

**Architecture:** Tách các helper dựng DOM ra `src/app/dom.ts` để hai trang dùng chung. Thêm `src/app/shell.ts` giữ thanh đỉnh và quyết định trang nào đang mở. Trang ảnh check giữ nguyên logic, chỉ đổi chỗ nó vẽ vào. Trang PDF mới dựng trên `pdf-lib`, với phần phân tích chuỗi số trang tách thành module thuần có test.

**Tech Stack:** TypeScript, `pdf-lib`, esbuild, Vitest. Không thêm dependency nào khác.

**Spec:** `docs/superpowers/specs/2026-08-21-pdf-merge-tool-design.md`

## Global Constraints

- Sản phẩm là **một file HTML** chạy `file://` với **zero network request**. Không CDN, không worker file rời, không WASM tải theo URL, không font ngoài.
- **Cấm `innerHTML`** ở mọi nơi trong `src/`. Icon SVG dựng bằng `document.createElementNS`.
- **Không thêm `pdfjs-dist`.** Thumbnail là bước sau, sau khi trang spike trả lời câu hỏi Blob worker.
- Trang ảnh check đang chạy tốt và không được hỏng. **Cấm sửa nội dung thân bất kỳ handler nào của nó**, và cấm thêm/bớt/đổi thứ tự bất kỳ câu lệnh `state = ...` nào — hiện có đúng **12**.
- Cấm sửa `src/core/summary-parser.ts`, `sorting.ts`, `image-store.ts`, `mapping.ts`, `pdf-layout.ts`, `file-name.ts`, `clipboard-routing.ts`, `types.ts`, và `src/app/session.ts`, `pdf-builder.ts`, `image-intake.ts`.
- Cấm sửa `tsconfig.json`, `vitest.config.ts`, `build.mjs`.
- Chữ giao diện tiếng Việt; code, tên hàm và comment tiếng Anh.
- **File `src/app/ui.ts` không có dấu `;` cuối dòng.** Giữ đúng phong cách đó. Sửa bằng công cụ Edit, **không bao giờ ghi đè cả file** — một agent trước đã làm vậy và vô tình đổi cả một chuỗi giao diện lẫn format toàn file.
- 86 test sẵn có phải luôn xanh.

---

## Cấu trúc file

| File | Thay đổi |
|---|---|
| `src/core/page-ranges.ts` | Tạo mới — phân tích chuỗi số trang, thuần, có test |
| `tests/page-ranges.test.ts` | Tạo mới |
| `src/app/dom.ts` | Tạo mới — chuyển `el`, `icon`, `iconButton`, `banner` từ `ui.ts` sang |
| `src/app/shell.ts` | Tạo mới — thanh đỉnh, tab, chuyển trang |
| `src/app/pdf/pdf-ops.ts` | Tạo mới — bọc `pdf-lib` |
| `src/app/pdf/pdf-view.ts` | Tạo mới — giao diện trang PDF |
| `src/app/ui.ts` | Bỏ các helper đã chuyển, tách init khỏi render |
| `src/app/main.ts` | Gọi vỏ |
| `src/styles.css` | Thêm style cho tab và trang PDF |
| `package.json` | Thêm `pdf-lib` |
| `tools/spike-pdf-worker.html` | Tạo mới |

---

## Task 1: Phân tích chuỗi số trang

Đây là chỗ duy nhất trong tính năng mà một lỗi âm thầm sẽ xoá nhầm trang, nên nó đi trước và làm theo TDD.

**Files:**
- Create: `src/core/page-ranges.ts`, `tests/page-ranges.test.ts`

**Interfaces:**
- Produces: `type PageRangeResult = { pages: number[]; error: string | null }`, `parsePageRanges(input: string, maxPage: number): PageRangeResult`

- [ ] **Step 1: Viết test thất bại**

`tests/page-ranges.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { parsePageRanges } from '../src/core/page-ranges'

describe('parsePageRanges', () => {
  it('expands a mix of singles and ranges', () => {
    expect(parsePageRanges('1-3, 7, 10-12', 20)).toEqual({
      pages: [1, 2, 3, 7, 10, 11, 12],
      error: null,
    })
  })

  it('treats an empty string as selecting nothing', () => {
    expect(parsePageRanges('', 20)).toEqual({ pages: [], error: null })
    expect(parsePageRanges('   ', 20)).toEqual({ pages: [], error: null })
  })

  it('sorts and de-duplicates', () => {
    expect(parsePageRanges('3, 1, 2, 2', 20).pages).toEqual([1, 2, 3])
  })

  it('accepts an en dash, which Word substitutes for a typed hyphen', () => {
    expect(parsePageRanges('2–4', 20).pages).toEqual([2, 3, 4])
  })

  it('tolerates spaces around separators', () => {
    expect(parsePageRanges('  1 - 3 ,   7  ', 20).pages).toEqual([1, 2, 3, 7])
  })

  it('accepts a range whose ends are equal', () => {
    expect(parsePageRanges('5-5', 20).pages).toEqual([5])
  })

  it('ignores empty segments between commas', () => {
    expect(parsePageRanges('1,,3', 20).pages).toEqual([1, 3])
  })

  it('rejects page zero', () => {
    const r = parsePageRanges('0', 20)
    expect(r.pages).toEqual([])
    expect(r.error).toContain('1')
  })

  it('rejects a page past the end of the document', () => {
    const r = parsePageRanges('21', 20)
    expect(r.pages).toEqual([])
    expect(r.error).toContain('20')
  })

  it('rejects a page past the end inside a range', () => {
    expect(parsePageRanges('18-25', 20).error).not.toBeNull()
  })

  it('rejects a reversed range', () => {
    const r = parsePageRanges('7-3', 20)
    expect(r.pages).toEqual([])
    expect(r.error).toContain('7-3')
  })

  it('rejects text that is not a number', () => {
    const r = parsePageRanges('abc', 20)
    expect(r.pages).toEqual([])
    expect(r.error).toContain('abc')
  })

  it('rejects a malformed range', () => {
    expect(parsePageRanges('1-2-3', 20).error).not.toBeNull()
  })

  it('reports the first problem and returns no pages at all', () => {
    // Partial deletion from a partly-valid string would be worse than none.
    const r = parsePageRanges('1-3, abc, 9', 20)
    expect(r.pages).toEqual([])
    expect(r.error).not.toBeNull()
  })

  it('handles a single page document', () => {
    expect(parsePageRanges('1', 1).pages).toEqual([1])
    expect(parsePageRanges('2', 1).error).not.toBeNull()
  })
})
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run tests/page-ranges.test.ts`
Kỳ vọng: FAIL — không tìm thấy module `../src/core/page-ranges`.

- [ ] **Step 3: Viết `src/core/page-ranges.ts`**

```ts
export type PageRangeResult = { pages: number[]; error: string | null }

function checkBounds(page: number, maxPage: number): string | null {
  if (page < 1) return 'Số trang phải từ 1 trở lên.'
  if (page > maxPage) return `Tài liệu chỉ có ${maxPage} trang, không có trang ${page}.`
  return null
}

/**
 * Any problem anywhere rejects the whole string. Deleting the pages from the
 * valid half of a malformed input would be worse than deleting nothing.
 */
export function parsePageRanges(input: string, maxPage: number): PageRangeResult {
  const trimmed = input.trim()
  if (trimmed === '') return { pages: [], error: null }

  const pages = new Set<number>()

  for (const rawPart of trimmed.split(',')) {
    const part = rawPart.trim()
    if (part === '') continue

    // Word silently rewrites a typed hyphen as an en dash, so accept both.
    const range = /^(\d+)\s*[-–]\s*(\d+)$/.exec(part)
    if (range) {
      const from = Number(range[1])
      const to = Number(range[2])
      const bad = checkBounds(from, maxPage) ?? checkBounds(to, maxPage)
      if (bad) return { pages: [], error: bad }
      if (from > to) {
        return { pages: [], error: `Khoảng "${part}" ngược — số đầu phải nhỏ hơn số cuối.` }
      }
      for (let page = from; page <= to; page++) pages.add(page)
      continue
    }

    if (/^\d+$/.test(part)) {
      const single = Number(part)
      const bad = checkBounds(single, maxPage)
      if (bad) return { pages: [], error: bad }
      pages.add(single)
      continue
    }

    return {
      pages: [],
      error: `Không hiểu "${part}". Chỉ nhận số trang và khoảng, ví dụ 1-3, 7.`,
    }
  }

  return { pages: [...pages].sort((a, b) => a - b), error: null }
}
```

- [ ] **Step 4: Chạy test, xác nhận đạt**

Run: `npx vitest run tests/page-ranges.test.ts` — 15/15 PASS.
Rồi `npx vitest run` — tổng 101 PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/page-ranges.ts tests/page-ranges.test.ts
git commit -m "feat: parse page-range strings for the PDF tool"
```

---

## Task 2: Tách helper DOM, dựng vỏ, chia init khỏi render

Task nặng nhất và rủi ro nhất. Đọc hết trước khi sửa.

**Files:**
- Create: `src/app/dom.ts`, `src/app/shell.ts`
- Modify: `src/app/ui.ts`, `src/app/main.ts`, `src/styles.css`

**Interfaces:**
- `dom.ts` produces: `el`, `icon`, `iconButton`, `banner`, `type IconName`
- `ui.ts` produces: `initCheckView(): Promise<void>`, `renderCheckView(container: HTMLElement): void`, `renderCheckSlot(slot: HTMLElement): void`
- `shell.ts` produces: `mountShell(root: HTMLElement): Promise<void>`

- [ ] **Step 1: Tạo `src/app/dom.ts`**

Chuyển nguyên văn từ `ui.ts` sang: `el`, `SVG_NS`, `IconName`, `ICON_PATHS`, `icon`, `iconButton`, `banner`. Export tất cả. Không sửa một dòng nào trong thân chúng.

Trong `ui.ts`, xoá các định nghĩa vừa chuyển và thêm:

```ts
import { el, icon, iconButton, banner } from './dom'
```

`ui.ts` không còn dùng `IconName` trực tiếp thì không cần import nó.

- [ ] **Step 2: Tách `mountApp` thành init và render**

`mountApp` hiện làm hai việc lẫn nhau. Đổi thành:

```ts
let slotRoot: HTMLElement | null = null

/** Runs once for the life of the app. Attaching the paste listener twice would
 *  add every pasted screenshot twice. */
export async function initCheckView(): Promise<void> {
  storageWorks = await probeStorage()
  if (storageWorks) {
    const restored = await loadState()
    if (restored && (restored.summary.length > 0 || restored.images.length > 0)) {
      state = restored
    }
  }

  // the document-level paste listener — moved verbatim
  // the beforeunload listener — moved verbatim
}

export function renderCheckView(container: HTMLElement): void {
  appRoot = container
  render()
}

export function renderCheckSlot(slot: HTMLElement): void {
  slotRoot = slot
  paintSlot()
}

function paintSlot(): void {
  if (!slotRoot) return
  slotRoot.replaceChildren()
  const status = el('span', 'badge badge--neutral')
  status.appendChild(el('span', storageWorks ? 'dot' : 'dot dot--warning'))
  status.appendChild(
    el('span', undefined, storageWorks ? 'Đã lưu tự động' : 'Chưa lưu tự động'),
  )
  slotRoot.appendChild(status)
  slotRoot.appendChild(renderSessionControls())
}
```

Xoá `renderTopNav()` — nội dung của nó chia về `paintSlot()` và vỏ.

Trong `render()`, bỏ dòng dựng topnav và thêm một lời gọi `paintSlot()` để badge trạng thái cập nhật khi `storageWorks` đổi. `render()` sau khi sửa:

```ts
function render(): void {
  if (!appRoot) return

  const activeIsTextarea = document.activeElement?.tagName === 'TEXTAREA'
  const caret = activeIsTextarea
    ? (document.activeElement as HTMLTextAreaElement).selectionStart
    : null

  const sideScroll = appRoot.querySelector('.sidenav')?.scrollTop ?? 0
  const contentScroll = appRoot.querySelector('.content')?.scrollTop ?? 0

  appRoot.replaceChildren()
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

  paintSlot()
  scheduleSave()
}
```

Phần focus/caret và `scheduleSave()` giữ nguyên từng ký tự và giữ nguyên vị trí tương đối.

- [ ] **Step 3: Tạo `src/app/shell.ts`**

```ts
import { el } from './dom'
import { initCheckView, renderCheckView, renderCheckSlot } from './ui'
import { renderPdfView } from './pdf/pdf-view'

type ViewId = 'check' | 'pdf'

const VIEWS: ReadonlyArray<{ id: ViewId; label: string }> = [
  { id: 'check', label: 'Ảnh Check → PDF' },
  { id: 'pdf', label: 'Trộn PDF' },
]

let activeView: ViewId = 'check'
let shellRoot: HTMLElement | null = null

function renderShell(): void {
  if (!shellRoot) return
  shellRoot.replaceChildren()

  const bar = el('header', 'topnav')
  bar.appendChild(el('span', 'topnav__title', 'CCI Tools'))

  const tabs = el('nav', 'topnav__tabs')
  for (const view of VIEWS) {
    const tab = el('button', view.id === activeView ? 'tab tab--on' : 'tab', view.label)
    tab.onclick = () => {
      if (activeView === view.id) return
      activeView = view.id
      renderShell()
    }
    tabs.appendChild(tab)
  }
  bar.appendChild(tabs)

  const slot = el('div', 'topnav__slot')
  bar.appendChild(slot)
  shellRoot.appendChild(bar)

  const viewRoot = el('div', 'view')
  shellRoot.appendChild(viewRoot)

  // Each view's own state lives in its module, so switching tabs and coming
  // back leaves the pasted Summary and the loaded PDFs exactly as they were.
  if (activeView === 'check') {
    renderCheckSlot(slot)
    renderCheckView(viewRoot)
  } else {
    renderPdfView(viewRoot)
  }
}

export async function mountShell(root: HTMLElement): Promise<void> {
  shellRoot = root
  await initCheckView()
  renderShell()
}
```

- [ ] **Step 4: `src/app/main.ts`**

```ts
import { mountShell } from './shell'

const root = document.getElementById('app')
if (root) void mountShell(root)
```

- [ ] **Step 5: CSS cho tab và khung trang**

Thêm vào `src/styles.css`, sau khối `.topnav`:

```css
.topnav__tabs { display: flex; align-items: center; gap: var(--spacing-1); }
.topnav__slot { display: flex; align-items: center; gap: var(--spacing-2); margin-left: auto; }

/* Astryx nav item: selected state is a neutral fill, not an underline. */
.tab {
  font: inherit;
  font-size: var(--font-size-base);
  font-weight: 400;
  height: var(--size-element-md);
  padding: 0 var(--spacing-3);
  border: 0;
  border-radius: var(--radius-element);
  background: transparent;
  color: var(--color-text-primary);
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-standard);
}
@media (hover: hover) { .tab:hover { background: var(--color-overlay-hover); } }
.tab:active { background: var(--color-overlay-pressed); }
.tab--on { background: var(--color-neutral); font-weight: 500; }
.tab--on:hover { background: var(--color-neutral); }

.view { flex: 1; display: flex; min-height: 0; }
```

Đổi `.topnav__title` bỏ `margin-right: auto` nếu nó có — giờ `.topnav__slot` mới là thứ đẩy sang phải. Đọc rule hiện tại rồi sửa cho đúng.

- [ ] **Step 6: Kiểm tra**

```bash
npx tsc --noEmit
npx vitest run
npm run build
grep -c ";$" src/app/ui.ts        # 0
grep -c "state = " src/app/ui.ts  # 12
```

`tsc` sẽ báo thiếu `./pdf/pdf-view` cho tới Task 4. Tạm thời tạo file rỗng có đúng một hàm:

```ts
// src/app/pdf/pdf-view.ts
import { el } from '../dom'

export function renderPdfView(container: HTMLElement): void {
  container.replaceChildren()
  container.appendChild(el('div', 'empty', 'Đang xây dựng.'))
}
```

Task 4 thay nó bằng bản thật.

- [ ] **Step 7: Đối chiếu handler và commit**

Đọc `git diff src/app/ui.ts`. Mọi handler phải nguyên vẹn. Liệt kê trong báo cáo.

```bash
git add src/app/dom.ts src/app/shell.ts src/app/pdf/pdf-view.ts src/app/ui.ts src/app/main.ts src/styles.css
git commit -m "refactor: multi-page shell with a feature nav"
```

---

## Task 3: Bọc `pdf-lib`

**Files:**
- Create: `src/app/pdf/pdf-ops.ts`
- Modify: `package.json`

**Interfaces:**
- Produces:
  - `type LoadedPdf = { id: string; name: string; bytes: Uint8Array; pageCount: number }`
  - `loadPdf(file: File): Promise<LoadedPdf>`
  - `mergeAndDrop(files: readonly LoadedPdf[], dropPages: readonly number[]): Promise<Blob>`

- [ ] **Step 1: Cài dependency**

```bash
npm install pdf-lib@^1.17.1
```

- [ ] **Step 2: Viết `src/app/pdf/pdf-ops.ts`**

```ts
import { PDFDocument } from 'pdf-lib'

export type LoadedPdf = {
  id: string
  name: string
  bytes: Uint8Array
  pageCount: number
}

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'pdf-' + Math.random().toString(36).slice(2)
}

/** Throws with a Vietnamese message the UI can show directly. */
export async function loadPdf(file: File): Promise<LoadedPdf> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let doc
  try {
    doc = await PDFDocument.load(bytes)
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error)
    if (/encrypt/i.test(text)) {
      throw new Error('File có mật khẩu, không đọc được.')
    }
    throw new Error('Không đọc được file này — có thể không phải PDF hoặc đã hỏng.')
  }
  return { id: newId(), name: file.name, bytes, pageCount: doc.getPageCount() }
}

/**
 * `dropPages` is 1-based and numbered against the merged document, which is the
 * numbering the user sees in the file list.
 */
export async function mergeAndDrop(
  files: readonly LoadedPdf[],
  dropPages: readonly number[],
): Promise<Blob> {
  const drop = new Set(dropPages)
  const out = await PDFDocument.create()

  let pageNumber = 1
  for (const file of files) {
    const source = await PDFDocument.load(file.bytes)
    const indices = source.getPageIndices()
    const keep = indices.filter(() => !drop.has(pageNumber++))
    if (keep.length === 0) continue
    const copied = await out.copyPages(source, keep)
    for (const page of copied) out.addPage(page)
  }

  if (out.getPageCount() === 0) {
    throw new Error('Không còn trang nào — một file PDF rỗng sẽ không mở được.')
  }

  const bytes = await out.save()
  return new Blob([bytes], { type: 'application/pdf' })
}
```

Chú ý `pageNumber++` nằm trong `filter` để nó tăng đúng một lần cho mỗi trang, kể cả trang bị bỏ.
Đọc lại đoạn đó cho kỹ — đây là chỗ dễ lệch một đơn vị nhất trong cả tính năng.

- [ ] **Step 3: Kiểm tra**

```bash
npx tsc --noEmit
npm run build
npx vitest run
```

Ghi lại kích thước bundle — kỳ vọng tăng từ 764 KB lên khoảng 1,1–1,2 MB.

Không có test tự động cho file này: nó cần `File`, `Blob` và `arrayBuffer` của trình duyệt. Phần logic đánh số trang dễ sai đã nằm ở `page-ranges` và có test riêng.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json src/app/pdf/pdf-ops.ts
git commit -m "feat: pdf-lib wrapper for merging and dropping pages"
```

---

## Task 4: Giao diện trang trộn PDF

**Files:**
- Modify: `src/app/pdf/pdf-view.ts` (thay bản tạm), `src/styles.css`

**Interfaces:**
- Consumes: `loadPdf`, `mergeAndDrop`, `parsePageRanges`, `sanitiseFileName`, `el`, `icon`, `iconButton`, `banner`
- Produces: `renderPdfView(container: HTMLElement): void`

- [ ] **Step 1: Viết `renderPdfView`**

State cấp module trong file này, để nó sống qua việc chuyển tab:

```ts
let files: LoadedPdf[] = []
let dropInput = ''
let outputName = 'merged'
let loadError: string | null = null
let viewRoot: HTMLElement | null = null

function rerender(): void {
  if (viewRoot) renderPdfView(viewRoot)
}
```

Bố cục dùng lại đúng `.sidenav` / `.sidenav__body` / `.sidenav__foot` / `.content` của trang kia.

**Cột trái** liệt kê file đã nạp. Mỗi file một dòng `.pdf-file`: tên, số trang, và khoảng trang của
nó trong tài liệu ghép, cộng nút xoá. Cuối danh sách là tổng số trang. Khoảng trang tính bằng cách
cộng dồn:

```ts
  let first = 1
  for (const file of files) {
    const last = first + file.pageCount - 1
    // row text: `${file.pageCount} trang · ${first}–${last}`
    first = last + 1
  }
```

Khoảng này là thứ khiến cách nhập theo số dùng được — thiếu nó người dùng phải tự cộng nhẩm.

**Cột phải** có nút `Chọn file PDF`, một khung kéo-thả, ô `Xoá trang`, dòng cho biết còn lại bao
nhiêu trang, và bên dưới là ô tên file cùng nút `Trộn và tải về` đặt trong `.sidenav__foot`
của cột trái — giống chỗ đặt nút xuất ở trang ảnh check.

Ô `Xoá trang` chạy `parsePageRanges(dropInput, totalPages)` mỗi lần gõ. Có lỗi thì hiện
`banner('warning', error)` ngay dưới ô và vô hiệu nút. Không lỗi thì hiện
`Giữ lại N / M trang`.

Nút trộn gọi `mergeAndDrop`, rồi tải về bằng cùng cách trang kia đang dùng — tạo `<a download>`
với blob URL và thu hồi URL sau 30 giây.

- [ ] **Step 2: CSS**

Thêm vào `src/styles.css`:

```css
.pdf-file {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  padding: var(--spacing-2) 0;
  border-bottom: var(--border-width) solid var(--color-border);
}
.pdf-file:last-child { border-bottom: 0; }
.pdf-file__body { min-width: 0; flex: 1; }
.pdf-file__name {
  font-size: var(--font-size-base);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pdf-file__meta { font-size: var(--font-size-sm); color: var(--color-text-secondary); }
```

`min-width: 0` và `text-overflow` là bắt buộc — tên file PDF thường dài và cột trái chỉ rộng 340px.
Thiếu chúng là cột trái có thanh cuộn ngang, đúng lỗi vừa phải sửa ở lần trước.

- [ ] **Step 3: Kiểm tra**

```bash
npx tsc --noEmit
npx vitest run
npm run build
grep -rn "innerHTML" src/
```

- [ ] **Step 4: Commit**

```bash
git add src/app/pdf/pdf-view.ts src/styles.css
git commit -m "feat: PDF merge page"
```

---

## Task 5: Trang spike, nghiệm thu, kiểm tra cuối

**Files:**
- Create: `tools/spike-pdf-worker.html`, `docs/superpowers/plans/2026-08-21-spike-pdf-worker-ket-qua.md`
- Modify: `docs/superpowers/plans/2026-08-20-nghiem-thu.md`

- [ ] **Step 1: Trang spike**

`tools/spike-pdf-worker.html` — độc lập, không dependency, mở bằng double-click. Nó phải thử và báo:

- `location.protocol` và `location.origin`
- Dựng `new Worker(blobUrl)` cổ điển từ Blob URL, gửi một tin nhắn, chờ phản hồi
- Dựng `new Worker(blobUrl, { type: 'module' })` từ Blob URL, gửi một tin nhắn, chờ phản hồi
- `WebAssembly.instantiate` trên một module nhỏ nhúng sẵn dạng base64

Mỗi mục hiện `OK` hoặc `FAIL` kèm tên lỗi. Đặt timeout 3 giây cho mỗi phép thử để một worker treo
không làm cả trang treo theo — dùng lại đúng cách `tools/spike.html` đã làm.

Kết quả của phép thử Worker kiểu module là thứ quyết định thumbnail có làm được không.

- [ ] **Step 2: File kết quả spike**

`docs/superpowers/plans/2026-08-21-spike-pdf-worker-ket-qua.md` — bảng với các dòng trên, mọi ô
`CHƯA CHẠY`, và một ghi chú đầu file nói rõ chưa agent nào có trình duyệt nên chưa ai chạy được.
Kèm một mục "Kết luận" để người chạy điền: thumbnail bằng `pdf.js` **khả thi** hay **ngõ cụt**.

Đừng bịa kết quả.

- [ ] **Step 3: Thêm 6 mục nghiệm thu**

Vào `docs/superpowers/plans/2026-08-20-nghiem-thu.md`, đọc để nắm định dạng và giọng văn, rồi thêm
sáu mục, đánh số tiếp, ô kết quả `CHƯA KIỂM TRA`:

- **Chuyển tab không mất dữ liệu.** Dán Summary và thêm vài ảnh ở trang Ảnh Check, sang trang Trộn PDF, rồi quay lại. Summary và toàn bộ ảnh phải còn nguyên, đúng thứ tự.
- **Trộn hai PDF.** Nạp hai file, bấm trộn, mở file kết quả: tổng số trang bằng tổng hai file, thứ tự đúng thứ tự nạp.
- **Xoá trang.** Với tài liệu ghép 13 trang, nhập `2, 5-7`, xác nhận dòng dưới ghi giữ lại 9 trang, xuất ra và đếm đúng 9 trang, thiếu đúng bốn trang đó.
- **Chuỗi sai bị chặn.** Nhập `abc`, rồi `7-3`, rồi `99`. Mỗi lần phải hiện lỗi và nút trộn bị mờ.
- **File hỏng.** Đổi đuôi một file ảnh thành `.pdf` rồi nạp. Phải báo lỗi trên đúng dòng đó, các file khác vẫn trộn được bình thường.
- **Chạy `tools/spike-pdf-worker.html`** và điền kết quả vào file kết quả spike.

- [ ] **Step 4: Kiểm tra cuối**

```bash
npm run test
npx tsc --noEmit
npm run build
grep -rn "innerHTML" src/
grep -cE "(src|href)=[\"']https?://" dist/check-pdf-tool.html
grep -c "state = " src/app/ui.ts
grep -c ";$" src/app/ui.ts
```

Kỳ vọng: 101 test xanh, `tsc` sạch, build ra kích thước, `innerHTML` chỉ một comment, `0` tài nguyên ngoài, `12` câu lệnh state, `0` dấu chấm phẩy.

- [ ] **Step 5: Đối chiếu toàn bộ diff của `ui.ts`**

```bash
git diff 85d5573 -- src/app/ui.ts
```

Với mỗi handler còn lại, xác nhận thân không đổi một ký tự. Lập bảng trong báo cáo. Nếu tìm thấy bất kỳ thay đổi nào bên trong một handler, **dừng lại và báo cáo** thay vì tự sửa.

- [ ] **Step 6: Commit**

```bash
git add tools/spike-pdf-worker.html docs/superpowers/plans/
git commit -m "docs: PDF worker spike page and acceptance items"
```

---

## Tự rà soát plan

| Mục spec | Task |
|---|---|
| §3 chỉ thêm `pdf-lib` | Task 3 Step 1 |
| §4 vỏ, tab, slot | Task 2 Step 3, Step 5 |
| §4 tách init khỏi render | Task 2 Step 2 |
| §5 bố cục và luồng trang PDF | Task 4 Step 1 |
| §5 hiện khoảng trang mỗi file | Task 4 Step 1 |
| §5 xử lý lỗi | Task 3 Step 2, Task 4 Step 1 |
| §6 phân tích chuỗi số trang | Task 1 |
| §7 trang spike | Task 5 Step 1–2 |
| §8 cấu trúc file | Bảng cấu trúc file |
| §9 ranh giới với trang ảnh check | Global Constraints, kiểm ở Task 2 Step 7 và Task 5 Step 5 |
| §10 nghiệm thu tự động 1–7 | Task 1 Step 4, Task 5 Step 4–5 |
| §10 nghiệm thu bằng mắt 8–13 | Task 5 Step 3 |

Không mục nào của spec thiếu task phụ trách.

**Nhất quán kiểu:** `el`/`icon`/`iconButton`/`banner` khai báo ở Task 2 Step 1, dùng ở Task 2 và 4.
`LoadedPdf`, `loadPdf`, `mergeAndDrop` khai báo ở Task 3, dùng ở Task 4. `parsePageRanges` và
`PageRangeResult` khai báo ở Task 1, dùng ở Task 4. `initCheckView`/`renderCheckView`/
`renderCheckSlot` khai báo ở Task 2 Step 2, gọi ở Task 2 Step 3.

**Điểm rủi ro cao nhất:** biến `pageNumber` trong `mergeAndDrop` (Task 3 Step 2). Nó tăng bên trong
`filter`, nên phải chạy đúng một lần cho mỗi trang của mọi file, kể cả trang bị bỏ. Sai chỗ này là
xoá nhầm trang mà không có test tự động nào bắt được — nghiệm thu mục "Xoá trang" ở Task 5 Step 3
là lưới an toàn duy nhất.
