# Công cụ tổng hợp ảnh Check → PDF — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng một file HTML độc lập, chạy offline trong Chrome, nhận bảng Summary dán từ Excel cùng ảnh check (import folder / dán clipboard / kéo-thả) và xuất ra một file PDF với mỗi check trên một trang theo đúng thứ tự Summary.

**Architecture:** Logic thuần (parser, sắp xếp, danh sách ảnh, ghép cặp, tính toán bố cục) nằm trong `src/core/`, không phụ thuộc DOM, test được bằng Vitest trên Node. Lớp phụ thuộc trình duyệt (jsPDF, canvas, clipboard, IndexedDB, DOM) nằm trong `src/app/`. esbuild bundle tất cả thành một file JS rồi nhét inline vào template HTML cùng CSS, cho ra `dist/check-pdf-tool.html`.

**Tech Stack:** TypeScript, jsPDF, esbuild, Vitest. Không dùng framework UI.

**Spec:** `docs/superpowers/specs/2026-08-20-custom-check-images-design.md`

## Global Constraints

- Sản phẩm cuối là **một file HTML duy nhất**, mở bằng giao thức `file://`. Không server, không cài đặt, **không một request mạng nào**.
- **Không dùng File System Access API** (`showDirectoryPicker`, `showSaveFilePicker`, `showOpenFilePicker`) — các API này ném `SecurityError` trên `file://`.
- Nhận ảnh clipboard **bằng sự kiện `paste`**, không dùng `navigator.clipboard.read()`.
- **Toàn bộ chữ trong file PDF phải là ASCII tiếng Anh.** Không tiếng Việt, không ký tự có dấu — để dùng được font Helvetica có sẵn của jsPDF, khỏi nhúng font Unicode.
- Sắp xếp theo tên file **bắt buộc** dùng `new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })`.
- `images[]` là **danh sách chỉ nối thêm vào cuối**. Chỉ hai thao tác được phép sửa vị trí: `insertGap` và `moveEntry`, và cả hai chỉ chạy khi user chủ động yêu cầu.
- Mapping là **hàm thuần của thứ tự `images`** — không lưu mapping thành state riêng.
- Khổ PDF cố định: **Letter dọc, 612 × 792 pt, lề 36 pt.**
- Mọi hàm trong `src/core/` phải thuần: không mutate tham số đầu vào, luôn trả về giá trị mới.
- Giao diện dùng tiếng Việt. Code, tên hàm và comment dùng tiếng Anh.

---

## Cấu trúc file

| File | Trách nhiệm |
|---|---|
| `package.json` | Khai báo dependency và script |
| `tsconfig.json` | Cấu hình TypeScript |
| `vitest.config.ts` | Cấu hình test |
| `build.mjs` | Bundle bằng esbuild rồi nhét inline vào template HTML |
| `src/template.html` | Khung HTML với hai chỗ trống cho CSS và JS |
| `src/styles.css` | Toàn bộ CSS |
| `src/core/types.ts` | Định nghĩa kiểu dùng chung |
| `src/core/summary-parser.ts` | TSV từ Excel → `SummaryRow[]` |
| `src/core/sorting.ts` | Sắp xếp một lô file theo tên hoặc ngày |
| `src/core/image-store.ts` | Thao tác thuần trên `images[]` |
| `src/core/mapping.ts` | Ghép ảnh với hàng non-Cash, sinh cảnh báo |
| `src/core/pdf-layout.ts` | Tính toán bố cục trang, thuần toán học |
| `src/app/pdf-builder.ts` | Nén ảnh qua canvas, sinh PDF bằng jsPDF |
| `src/app/image-intake.ts` | Folder / file / clipboard / kéo-thả → `ImageEntry[]` |
| `src/app/session.ts` | Dò IndexedDB, tự lưu, xuất/nhập file phiên |
| `src/app/ui.ts` | Render DOM và nối sự kiện |
| `src/app/main.ts` | Khởi động ứng dụng |
| `tools/spike.html` | Trang dò khả năng môi trường (Task 1) |
| `docs/huong-dan-su-dung.md` | Tài liệu cho kế toán viên |

---

## Task 1: Dò khả năng môi trường trên máy đích

Trước khi viết bất cứ dòng code sản phẩm nào, phải biết IndexedDB có chạy trên `file://` hay không và Group Policy có chặn trang cục bộ hay không. Kết quả quyết định nhánh nào của Task 13 là chính.

**Files:**
- Create: `tools/spike.html`

**Interfaces:**
- Consumes: không có
- Produces: một kết luận được ghi lại trong `docs/superpowers/plans/2026-08-20-spike-ket-qua.md` — Task 13 đọc file này để biết nhánh nào là chính

- [ ] **Step 1: Viết trang dò**

Tạo `tools/spike.html`:

```html
<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>Spike - do kha nang moi truong</title>
<style>
  body { font-family: Segoe UI, sans-serif; max-width: 760px; margin: 32px auto; padding: 0 16px; }
  .row { padding: 10px 12px; border-bottom: 1px solid #e5e5e5; display: flex; gap: 12px; }
  .name { flex: 1; }
  .ok { color: #0a7f3f; font-weight: 600; }
  .fail { color: #c02626; font-weight: 600; }
  #drop { border: 2px dashed #999; padding: 24px; text-align: center; margin-top: 16px; }
  #log { white-space: pre-wrap; background: #f6f6f6; padding: 12px; margin-top: 16px; }
</style>
</head>
<body>
<h1>Dò khả năng môi trường</h1>
<p>Mở file này bằng Chrome trên máy kế toán viên (double-click, không qua server).</p>
<div id="results"></div>

<h2>Kiểm tra thủ công</h2>
<p>1. Chụp màn hình bằng <b>Win+Shift+S</b> rồi bấm <b>Ctrl+V</b> ở bất kỳ đâu trên trang này.</p>
<p>2. Kéo-thả một folder có ảnh vào ô bên dưới.</p>
<div id="drop">Kéo folder vào đây</div>
<div id="log">Chưa có sự kiện nào.</div>

<script>
const results = document.getElementById('results');
const log = document.getElementById('log');
let lines = [];

function report(name, ok, detail) {
  const div = document.createElement('div');
  div.className = 'row';
  div.innerHTML = '<span class="name">' + name + '</span>'
    + '<span class="' + (ok ? 'ok' : 'fail') + '">' + (ok ? 'OK' : 'FAIL') + '</span>';
  if (detail) div.innerHTML += '<span style="flex:2;color:#666">' + detail + '</span>';
  results.appendChild(div);
}

function addLog(msg) {
  lines.push(msg);
  log.textContent = lines.join('\n');
}

report('Protocol', location.protocol === 'file:', location.protocol);
report('isSecureContext', window.isSecureContext === true, String(window.isSecureContext));
report('origin', true, String(location.origin));

// localStorage
try {
  localStorage.setItem('__spike', '1');
  const v = localStorage.getItem('__spike');
  localStorage.removeItem('__spike');
  report('localStorage doc/ghi', v === '1');
} catch (e) {
  report('localStorage doc/ghi', false, String(e.name));
}

// IndexedDB - day la cau hoi quan trong nhat
(function probeIndexedDb() {
  if (!window.indexedDB) { report('IndexedDB', false, 'khong ton tai'); return; }
  let done = false;
  const timer = setTimeout(function () {
    if (!done) { done = true; report('IndexedDB', false, 'timeout - bi treo'); }
  }, 3000);

  let req;
  try {
    req = indexedDB.open('__spike_db', 1);
  } catch (e) {
    clearTimeout(timer); done = true;
    report('IndexedDB', false, String(e.name));
    return;
  }

  req.onupgradeneeded = function () { req.result.createObjectStore('kv'); };
  req.onerror = function () {
    if (done) return; done = true; clearTimeout(timer);
    report('IndexedDB', false, 'open error: ' + (req.error && req.error.name));
  };
  req.onsuccess = function () {
    const db = req.result;
    try {
      const tx = db.transaction('kv', 'readwrite');
      // Ghi mot Blob that, khong phai chuoi - de kiem tra dung ca kieu du lieu se dung that
      tx.objectStore('kv').put(new Blob(['hello']), 'k');
      tx.oncomplete = function () {
        const tx2 = db.transaction('kv', 'readonly');
        const g = tx2.objectStore('kv').get('k');
        g.onsuccess = function () {
          if (done) return; done = true; clearTimeout(timer);
          const okBlob = g.result instanceof Blob && g.result.size === 5;
          report('IndexedDB ghi/doc Blob', okBlob, okBlob ? '' : 'gia tri doc ra khong dung');
          indexedDB.deleteDatabase('__spike_db');
        };
        g.onerror = function () {
          if (done) return; done = true; clearTimeout(timer);
          report('IndexedDB ghi/doc Blob', false, 'get error');
        };
      };
      tx.onerror = function () {
        if (done) return; done = true; clearTimeout(timer);
        report('IndexedDB ghi/doc Blob', false, 'write error: ' + (tx.error && tx.error.name));
      };
    } catch (e) {
      if (done) return; done = true; clearTimeout(timer);
      report('IndexedDB ghi/doc Blob', false, String(e.name));
    }
  };
})();

// Tai file ve
try {
  const a = document.createElement('a');
  const url = URL.createObjectURL(new Blob(['x'], { type: 'text/plain' }));
  a.href = url; a.download = 'spike.txt';
  report('Tao blob URL de tai ve', typeof url === 'string' && url.indexOf('blob:') === 0);
  URL.revokeObjectURL(url);
} catch (e) {
  report('Tao blob URL de tai ve', false, String(e.name));
}

// Canvas toDataURL - can cho viec nen anh
try {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 4;
  c.getContext('2d').fillRect(0, 0, 4, 4);
  const d = c.toDataURL('image/jpeg', 0.85);
  report('Canvas toDataURL(jpeg)', d.indexOf('data:image/jpeg') === 0);
} catch (e) {
  report('Canvas toDataURL(jpeg)', false, String(e.name));
}

// Paste anh
document.addEventListener('paste', function (e) {
  const items = e.clipboardData ? e.clipboardData.items : null;
  if (!items) { addLog('PASTE: khong co clipboardData'); return; }
  let found = 0;
  for (let i = 0; i < items.length; i++) {
    addLog('PASTE item: kind=' + items[i].kind + ' type=' + items[i].type);
    if (items[i].kind === 'file' && items[i].type.indexOf('image/') === 0) {
      const f = items[i].getAsFile();
      found++;
      addLog('  -> lay duoc anh: ' + (f ? f.type + ', ' + f.size + ' bytes' : 'null'));
    }
  }
  addLog(found > 0 ? 'PASTE ANH: OK' : 'PASTE ANH: KHONG NHAN DUOC ANH');
});

// Keo tha folder
const drop = document.getElementById('drop');
drop.addEventListener('dragover', function (e) { e.preventDefault(); });
drop.addEventListener('drop', function (e) {
  e.preventDefault();
  const items = e.dataTransfer.items;
  addLog('DROP: ' + items.length + ' item');
  for (let i = 0; i < items.length; i++) {
    const entry = items[i].webkitGetAsEntry ? items[i].webkitGetAsEntry() : null;
    addLog('  webkitGetAsEntry: ' + (entry ? entry.name + ' isDirectory=' + entry.isDirectory : 'null'));
  }
});
</script>
</body>
</html>
```

- [ ] **Step 2: Chạy trên máy đích và ghi lại kết quả**

Copy `tools/spike.html` sang máy kế toán viên (hoặc một máy có cùng chính sách IT), double-click mở bằng Chrome.

Ghi lại từng dòng kết quả. Đặc biệt chú ý:
- Trang có mở được không, hay Chrome báo bị chặn bởi quản trị viên → trả lời cho §8.2 của spec
- `IndexedDB ghi/đọc Blob` là OK hay FAIL → trả lời cho §8.1 của spec
- Chụp `Win+Shift+S` rồi `Ctrl+V` có ra dòng `PASTE ANH: OK` không
- Kéo-thả folder có ra `isDirectory=true` không

- [ ] **Step 3: Ghi kết luận thành file**

Tạo `docs/superpowers/plans/2026-08-20-spike-ket-qua.md` với nội dung theo mẫu sau, điền giá trị thật quan sát được:

```markdown
# Kết quả spike môi trường

**Ngày chạy:** <ngày>
**Máy:** <mô tả máy, phiên bản Chrome lấy từ chrome://version>

| Mục | Kết quả |
|---|---|
| Mở được trang file:// | OK / BỊ CHẶN |
| isSecureContext | true / false |
| localStorage | OK / FAIL |
| IndexedDB ghi/đọc Blob | OK / FAIL |
| Tạo blob URL để tải về | OK / FAIL |
| Canvas toDataURL(jpeg) | OK / FAIL |
| Paste ảnh Win+Shift+S | OK / FAIL |
| Kéo-thả folder | OK / FAIL |

## Kết luận

- Nhánh lưu phiên chính: **IndexedDB tự lưu** / **Xuất-nhập file phiên**
- Hình thái phát hành: **file HTML** / **phải chuyển sang .exe portable**
```

- [ ] **Step 4: Commit**

```bash
git add tools/spike.html docs/superpowers/plans/2026-08-20-spike-ket-qua.md
git commit -m "chore: add environment capability spike and record results"
```

**Điều kiện dừng:** Nếu `Mở được trang file://` là BỊ CHẶN, dừng plan và báo lại — cần chuyển sang đóng gói `.exe` portable trước khi tiếp tục. Nếu chỉ `IndexedDB` FAIL thì cứ tiếp tục bình thường, Task 13 sẽ dùng nhánh xuất-nhập file phiên.

---

## Task 2: Khung dự án và pipeline build

**Files:**
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `build.mjs`, `src/template.html`, `src/styles.css`, `src/app/main.ts`
- Test: chạy tay — mở file dist bằng Chrome

**Interfaces:**
- Consumes: không có
- Produces: `npm run build` sinh ra `dist/check-pdf-tool.html`; `npm run test` chạy Vitest

- [ ] **Step 1: Tạo package.json**

```json
{
  "name": "check-pdf-tool",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "build": "node build.mjs"
  },
  "dependencies": {
    "jspdf": "^2.5.2"
  },
  "devDependencies": {
    "esbuild": "^0.24.0",
    "typescript": "^5.7.0",
    "vitest": "^2.1.0"
  }
}
```

- [ ] **Step 2: Tạo tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noEmit": true,
    "skipLibCheck": true,
    "verbatimModuleSyntax": true
  },
  "include": ["src", "tests", "build.mjs"]
}
```

- [ ] **Step 3: Tạo vitest.config.ts**

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
})
```

- [ ] **Step 4: Tạo template và CSS**

`src/template.html`:

```html
<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Công cụ tổng hợp ảnh Check → PDF</title>
<style>/*__CSS__*/</style>
</head>
<body>
<div id="app"></div>
<script>/*__JS__*/</script>
</body>
</html>
```

`src/styles.css`:

```css
:root {
  --border: #d8d8d8;
  --muted: #6b6b6b;
  --accent: #1a5fb4;
  --warn-bg: #fff4e0;
  --warn-fg: #8a5300;
  --ok-fg: #0a7f3f;
}
* { box-sizing: border-box; }
body {
  font-family: "Segoe UI", system-ui, sans-serif;
  margin: 0;
  color: #1c1c1c;
  background: #fafafa;
}
#app { max-width: 1100px; margin: 0 auto; padding: 24px 20px 80px; }
h1 { font-size: 20px; margin: 0 0 20px; }
section { background: #fff; border: 1px solid var(--border); border-radius: 8px; padding: 16px; margin-bottom: 16px; }
section > h2 { font-size: 14px; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); margin: 0 0 12px; }
textarea { width: 100%; min-height: 110px; font-family: Consolas, monospace; font-size: 13px; padding: 10px; border: 1px solid var(--border); border-radius: 6px; resize: vertical; }
button { font: inherit; padding: 7px 14px; border: 1px solid var(--border); background: #fff; border-radius: 6px; cursor: pointer; }
button:hover { background: #f0f0f0; }
button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
button.primary:hover { filter: brightness(1.1); }
button:disabled { opacity: .45; cursor: not-allowed; }
.toolbar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 12px; }
.status-ok { color: var(--ok-fg); font-size: 13px; }
.warn { background: var(--warn-bg); color: var(--warn-fg); border-radius: 6px; padding: 8px 12px; font-size: 13px; margin-bottom: 8px; }
.grid { display: flex; flex-wrap: wrap; gap: 12px; }
.card { width: 168px; border: 1px solid var(--border); border-radius: 6px; padding: 8px; background: #fff; cursor: grab; position: relative; }
.card.dragover { outline: 2px solid var(--accent); }
.card.extra { opacity: .45; }
.card .seq { font-size: 12px; color: var(--muted); }
.card img { width: 100%; height: 96px; object-fit: contain; background: #f2f2f2; border-radius: 4px; display: block; margin: 4px 0; }
.card .gapbox { height: 96px; display: flex; align-items: center; justify-content: center; background: repeating-linear-gradient(45deg, #f6f6f6, #f6f6f6 8px, #ececec 8px, #ececec 16px); border-radius: 4px; color: var(--muted); font-size: 12px; margin: 4px 0; }
.card .meta { font-size: 12px; line-height: 1.5; }
.card .meta b { font-size: 13px; }
.card .del { position: absolute; top: 4px; right: 4px; border: none; background: rgba(0,0,0,.55); color: #fff; width: 20px; height: 20px; border-radius: 50%; line-height: 1; padding: 0; font-size: 13px; }
.dropzone { border: 2px dashed var(--border); border-radius: 8px; padding: 20px; text-align: center; color: var(--muted); font-size: 13px; margin-bottom: 12px; }
.dropzone.hot { border-color: var(--accent); background: #eef4fd; }
dialog { border: 1px solid var(--border); border-radius: 8px; padding: 20px; max-width: 520px; }
dialog::backdrop { background: rgba(0,0,0,.35); }
dialog ol { max-height: 300px; overflow-y: auto; font-size: 13px; padding-left: 24px; }
.banner { background: var(--warn-bg); color: var(--warn-fg); padding: 10px 14px; border-radius: 6px; margin-bottom: 16px; display: flex; gap: 10px; align-items: center; font-size: 13px; }
```

- [ ] **Step 5: Tạo main.ts tạm để build được**

`src/app/main.ts`:

```ts
const root = document.getElementById('app')
if (root) root.textContent = 'Build OK'
```

- [ ] **Step 6: Viết build.mjs**

```js
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'

const result = await build({
  entryPoints: ['src/app/main.ts'],
  bundle: true,
  format: 'iife',
  target: 'chrome110',
  minify: true,
  write: false,
  legalComments: 'none',
})

// Escape closing script tags so an inline </script> inside a string cannot
// terminate the host <script> element early.
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const css = await readFile('src/styles.css', 'utf8')
const template = await readFile('src/template.html', 'utf8')

// Replacement functions avoid $& and $1 being interpreted in the payload.
const html = template
  .replace('/*__CSS__*/', () => css)
  .replace('/*__JS__*/', () => js)

await mkdir('dist', { recursive: true })
await writeFile('dist/check-pdf-tool.html', html, 'utf8')

const kb = Math.round(Buffer.byteLength(html, 'utf8') / 1024)
console.log(`dist/check-pdf-tool.html  ${kb} KB`)
```

- [ ] **Step 7: Cài dependency và build**

```bash
npm install
npm run build
```

Kỳ vọng: in ra `dist/check-pdf-tool.html  <n> KB` không lỗi.

- [ ] **Step 8: Xác nhận file chạy được**

Mở `dist/check-pdf-tool.html` bằng Chrome (double-click). Kỳ vọng: trang hiện chữ `Build OK`. Mở DevTools Console, kỳ vọng: không có lỗi.

- [ ] **Step 9: Commit**

```bash
git add package.json package-lock.json tsconfig.json vitest.config.ts build.mjs src/
git commit -m "chore: scaffold single-file HTML build pipeline"
```

---

## Task 3: Kiểu dữ liệu và bộ phân tích Summary

**Files:**
- Create: `src/core/types.ts`, `src/core/summary-parser.ts`
- Test: `tests/summary-parser.test.ts`

**Interfaces:**
- Consumes: không có
- Produces:
  - `SummaryRow`, `ImageEntry`, `GapEntry`, `CheckImage`, `ImageSource`, `SortMode`, `SortableFile`, `MappedPair`, `MappingResult`, `AppState`
  - `parseSummary(tsv: string): SummaryRow[]`
  - `parseAmount(raw: string): number | null`

- [ ] **Step 1: Viết types.ts**

```ts
export type ImageSource = 'folder' | 'files' | 'paste' | 'drop'
export type SortMode = 'name' | 'date'

export type SummaryRow = {
  itemNo: string
  numberNo: string
  amount: number | null
  amountRaw: string
  isCash: boolean
}

export type ImageEntry = {
  kind: 'image'
  id: string
  blob: Blob
  fileName: string
  lastModified: number | null
  source: ImageSource
  width: number
  height: number
}

export type GapEntry = {
  kind: 'gap'
  id: string
}

export type CheckImage = ImageEntry | GapEntry

/** Minimal shape sorting needs, so tests do not have to build real File objects. */
export type SortableFile = {
  name: string
  relativePath?: string
  lastModified: number | null
}

export type MappedPair = {
  row: SummaryRow
  image: CheckImage | null
}

export type MappingResult = {
  pairs: MappedPair[]
  extraImages: CheckImage[]
  warnings: string[]
}

export type AppState = {
  summary: SummaryRow[]
  images: CheckImage[]
  folderSortMode: SortMode
  pdfFileName: string
}
```

- [ ] **Step 2: Viết test thất bại**

`tests/summary-parser.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { parseSummary, parseAmount } from '../src/core/summary-parser'

const SPEC_SAMPLE = [
  'Item #\tNumber #\tAmount',
  '1\tCash\t15400',
  '2\tCash\t15400',
  '3\t102\t12740.56',
  '4\t103\t7623.63',
  '5\t104\t6389.97',
  '6\t105\t5202.2',
  '7\t106\t4770.64',
  'Total Checks\t\t67527',
].join('\n')

describe('parseAmount', () => {
  it('strips currency symbol and thousands separators', () => {
    expect(parseAmount('$12,740.56')).toBe(12740.56)
  })

  it('reads parentheses as negative', () => {
    expect(parseAmount('(123.45)')).toBe(-123.45)
  })

  it('returns null for an empty cell', () => {
    expect(parseAmount('   ')).toBeNull()
  })

  it('returns null for text that is not a number', () => {
    expect(parseAmount('n/a')).toBeNull()
  })

  it('strips the quotes Excel adds around cells containing commas', () => {
    expect(parseAmount('"15,400"')).toBe(15400)
  })
})

describe('parseSummary', () => {
  it('parses the sample from the requirement into 7 rows, dropping header and total', () => {
    const rows = parseSummary(SPEC_SAMPLE)
    expect(rows).toHaveLength(7)
    expect(rows[0]).toEqual({
      itemNo: '1',
      numberNo: 'Cash',
      amount: 15400,
      amountRaw: '15400',
      isCash: true,
    })
    expect(rows[2]).toEqual({
      itemNo: '3',
      numberNo: '102',
      amount: 12740.56,
      amountRaw: '12740.56',
      isCash: false,
    })
  })

  it('marks exactly the two Cash rows', () => {
    const rows = parseSummary(SPEC_SAMPLE)
    expect(rows.filter((r) => r.isCash)).toHaveLength(2)
  })

  it('works without a header row', () => {
    const rows = parseSummary('1\tCash\t15400\n2\t102\t99.00')
    expect(rows).toHaveLength(2)
    expect(rows[1]?.numberNo).toBe('102')
  })

  it('recognises Cash case-insensitively and with surrounding spaces', () => {
    const rows = parseSummary('1\t  CASH  \t15400')
    expect(rows[0]?.isCash).toBe(true)
  })

  it('handles CRLF line endings', () => {
    const rows = parseSummary('1\t102\t10\r\n2\t103\t20\r\n')
    expect(rows).toHaveLength(2)
  })

  it('drops any row whose first cell starts with "total"', () => {
    const rows = parseSummary('1\t102\t10\nTOTAL CHECKS\t\t10')
    expect(rows).toHaveLength(1)
  })

  it('keeps a row whose amount cell is empty', () => {
    const rows = parseSummary('1\t102\t')
    expect(rows).toHaveLength(1)
    expect(rows[0]?.amount).toBeNull()
    expect(rows[0]?.amountRaw).toBe('')
  })

  it('reads columns by header position when the header is present', () => {
    const rows = parseSummary('Amount\tItem #\tNumber #\n15400\t1\tCash')
    expect(rows[0]?.itemNo).toBe('1')
    expect(rows[0]?.numberNo).toBe('Cash')
    expect(rows[0]?.amount).toBe(15400)
  })

  it('ignores blank lines', () => {
    const rows = parseSummary('1\t102\t10\n\n\n2\t103\t20')
    expect(rows).toHaveLength(2)
  })

  it('returns an empty array for empty input', () => {
    expect(parseSummary('')).toEqual([])
    expect(parseSummary('   \n  ')).toEqual([])
  })
})
```

- [ ] **Step 3: Chạy test, xác nhận thất bại**

Run: `npx vitest run tests/summary-parser.test.ts`
Kỳ vọng: FAIL — không tìm thấy module `../src/core/summary-parser`.

- [ ] **Step 4: Viết summary-parser.ts**

```ts
import type { SummaryRow } from './types'

/** Excel wraps a cell in double quotes when it contains a comma. */
function unquote(cell: string): string {
  const t = cell.trim()
  if (t.length >= 2 && t.startsWith('"') && t.endsWith('"')) {
    return t.slice(1, -1).trim()
  }
  return t
}

export function parseAmount(raw: string): number | null {
  const cleaned = unquote(raw)
  if (cleaned === '') return null

  const negative = cleaned.startsWith('(') && cleaned.endsWith(')')
  const body = negative ? cleaned.slice(1, -1) : cleaned
  const digits = body.replace(/[$\s,]/g, '')
  if (digits === '' || !/^-?\d*\.?\d+$/.test(digits)) return null

  const value = Number(digits)
  if (!Number.isFinite(value)) return null
  return negative ? -value : value
}

type ColumnIndex = { item: number; number: number; amount: number }
const DEFAULT_COLUMNS: ColumnIndex = { item: 0, number: 1, amount: 2 }

function detectHeader(cells: string[]): ColumnIndex | null {
  const lower = cells.map((c) => unquote(c).toLowerCase())
  const hasItem = lower.some((c) => c.includes('item'))
  const hasNumber = lower.some((c) => c.includes('number'))
  if (!hasItem || !hasNumber) return null

  const find = (needle: string, fallback: number): number => {
    const i = lower.findIndex((c) => c.includes(needle))
    return i === -1 ? fallback : i
  }
  return {
    item: find('item', DEFAULT_COLUMNS.item),
    number: find('number', DEFAULT_COLUMNS.number),
    amount: find('amount', DEFAULT_COLUMNS.amount),
  }
}

export function parseSummary(tsv: string): SummaryRow[] {
  const lines = tsv.split(/\r\n|\n|\r/).filter((l) => l.trim() !== '')
  if (lines.length === 0) return []

  const table = lines.map((l) => l.split('\t'))
  const header = detectHeader(table[0] ?? [])
  const columns = header ?? DEFAULT_COLUMNS
  const body = header ? table.slice(1) : table

  const rows: SummaryRow[] = []
  for (const cells of body) {
    const itemNo = unquote(cells[columns.item] ?? '')
    if (/^total/i.test(itemNo)) continue
    if (itemNo === '') continue

    const numberNo = unquote(cells[columns.number] ?? '')
    const amountRaw = unquote(cells[columns.amount] ?? '')
    rows.push({
      itemNo,
      numberNo,
      amount: parseAmount(amountRaw),
      amountRaw,
      isCash: numberNo.trim().toLowerCase() === 'cash',
    })
  }
  return rows
}
```

- [ ] **Step 5: Chạy test, xác nhận đạt**

Run: `npx vitest run tests/summary-parser.test.ts`
Kỳ vọng: PASS toàn bộ 15 test.

- [ ] **Step 6: Commit**

```bash
git add src/core/types.ts src/core/summary-parser.ts tests/summary-parser.test.ts
git commit -m "feat: parse Excel Summary paste into rows"
```

---

## Task 4: Sắp xếp một lô file

**Files:**
- Create: `src/core/sorting.ts`
- Test: `tests/sorting.test.ts`

**Interfaces:**
- Consumes: `SortableFile`, `SortMode` từ `src/core/types.ts`
- Produces:
  - `compareByName(a: SortableFile, b: SortableFile): number`
  - `compareByDate(a: SortableFile, b: SortableFile): number`
  - `sortBatch<T extends SortableFile>(files: readonly T[], mode: SortMode): T[]`

- [ ] **Step 1: Viết test thất bại**

`tests/sorting.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { sortBatch, compareByName } from '../src/core/sorting'
import type { SortableFile } from '../src/core/types'

const f = (name: string, lastModified: number | null = null, relativePath?: string): SortableFile => ({
  name,
  lastModified,
  relativePath,
})

describe('compareByName', () => {
  it('orders embedded numbers numerically, not alphabetically', () => {
    const input = [f('check (10).png'), f('check (2).png'), f('check (1).png')]
    const sorted = [...input].sort(compareByName).map((x) => x.name)
    expect(sorted).toEqual(['check (1).png', 'check (2).png', 'check (10).png'])
  })

  it('handles zero-padded and unpadded numbers in the same batch', () => {
    const input = [f('img9.png'), f('img10.png'), f('img007.png')]
    const sorted = [...input].sort(compareByName).map((x) => x.name)
    expect(sorted).toEqual(['img007.png', 'img9.png', 'img10.png'])
  })

  it('prefers relativePath over name when relativePath is present', () => {
    const input = [f('b.png', null, 'root/z/b.png'), f('a.png', null, 'root/a/a.png')]
    const sorted = [...input].sort(compareByName).map((x) => x.name)
    expect(sorted).toEqual(['a.png', 'b.png'])
  })
})

describe('sortBatch', () => {
  it('sorts by lastModified ascending in date mode', () => {
    const input = [f('c.png', 300), f('a.png', 100), f('b.png', 200)]
    expect(sortBatch(input, 'date').map((x) => x.name)).toEqual(['a.png', 'b.png', 'c.png'])
  })

  it('puts files with no lastModified last in date mode', () => {
    const input = [f('none.png', null), f('has.png', 100)]
    expect(sortBatch(input, 'date').map((x) => x.name)).toEqual(['has.png', 'none.png'])
  })

  it('does not mutate the input array', () => {
    const input = [f('b.png'), f('a.png')]
    const snapshot = input.map((x) => x.name)
    sortBatch(input, 'name')
    expect(input.map((x) => x.name)).toEqual(snapshot)
  })

  it('returns an empty array unchanged', () => {
    expect(sortBatch([], 'name')).toEqual([])
  })
})
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run tests/sorting.test.ts`
Kỳ vọng: FAIL — không tìm thấy module `../src/core/sorting`.

- [ ] **Step 3: Viết sorting.ts**

```ts
import type { SortableFile, SortMode } from './types'

/**
 * numeric: true is what makes "check (2)" sort before "check (10)".
 * Without it the browser sorts character by character and produces 1, 10, 11, 2.
 */
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

function sortKey(file: SortableFile): string {
  return file.relativePath ?? file.name
}

export function compareByName(a: SortableFile, b: SortableFile): number {
  return collator.compare(sortKey(a), sortKey(b))
}

export function compareByDate(a: SortableFile, b: SortableFile): number {
  // Files with no timestamp sort last, then fall back to name for stability.
  if (a.lastModified === null && b.lastModified === null) return compareByName(a, b)
  if (a.lastModified === null) return 1
  if (b.lastModified === null) return -1
  if (a.lastModified !== b.lastModified) return a.lastModified - b.lastModified
  return compareByName(a, b)
}

export function sortBatch<T extends SortableFile>(files: readonly T[], mode: SortMode): T[] {
  return [...files].sort(mode === 'date' ? compareByDate : compareByName)
}
```

- [ ] **Step 4: Chạy test, xác nhận đạt**

Run: `npx vitest run tests/sorting.test.ts`
Kỳ vọng: PASS toàn bộ 7 test.

- [ ] **Step 5: Commit**

```bash
git add src/core/sorting.ts tests/sorting.test.ts
git commit -m "feat: sort image batches by natural name order or timestamp"
```

---

## Task 5: Danh sách ảnh chỉ nối thêm

**Files:**
- Create: `src/core/image-store.ts`
- Test: `tests/image-store.test.ts`

**Interfaces:**
- Consumes: `CheckImage`, `ImageEntry` từ `src/core/types.ts`
- Produces:
  - `appendBatch(images: readonly CheckImage[], batch: readonly ImageEntry[]): CheckImage[]`
  - `appendOne(images: readonly CheckImage[], entry: ImageEntry): CheckImage[]`
  - `insertGap(images: readonly CheckImage[], index: number, id: string): CheckImage[]`
  - `removeById(images: readonly CheckImage[], id: string): CheckImage[]`
  - `moveEntry(images: readonly CheckImage[], fromIndex: number, toIndex: number): CheckImage[]`

- [ ] **Step 1: Viết test thất bại**

`tests/image-store.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { appendBatch, appendOne, insertGap, removeById, moveEntry } from '../src/core/image-store'
import type { CheckImage, ImageEntry, ImageSource } from '../src/core/types'

const img = (id: string, source: ImageSource = 'folder'): ImageEntry => ({
  kind: 'image',
  id,
  blob: new Blob(['x']),
  fileName: id + '.png',
  lastModified: null,
  source,
  width: 800,
  height: 400,
})

const ids = (list: readonly CheckImage[]): string[] => list.map((x) => x.id)

describe('append operations', () => {
  it('appends a batch to the end', () => {
    const start = [img('a'), img('b')]
    expect(ids(appendBatch(start, [img('c'), img('d')]))).toEqual(['a', 'b', 'c', 'd'])
  })

  it('appends a single entry to the end', () => {
    expect(ids(appendOne([img('a')], img('b')))).toEqual(['a', 'b'])
  })

  it('does not mutate the input list', () => {
    const start = [img('a')]
    appendOne(start, img('b'))
    expect(ids(start)).toEqual(['a'])
  })

  it('reproduces the acceptance scenario: folder 3, paste 2, folder 2', () => {
    let list: CheckImage[] = []
    list = appendBatch(list, [img('f1'), img('f2'), img('f3')])
    list = appendOne(list, img('p1', 'paste'))
    list = appendOne(list, img('p2', 'paste'))
    list = appendBatch(list, [img('g1'), img('g2')])
    expect(ids(list)).toEqual(['f1', 'f2', 'f3', 'p1', 'p2', 'g1', 'g2'])
    expect(list).toHaveLength(7)
  })

  it('keeps an empty batch a no-op', () => {
    expect(ids(appendBatch([img('a')], []))).toEqual(['a'])
  })
})

describe('insertGap', () => {
  it('inserts a gap at the given index and shifts the rest down', () => {
    const list = insertGap([img('a'), img('b')], 1, 'g')
    expect(ids(list)).toEqual(['a', 'g', 'b'])
    expect(list[1]?.kind).toBe('gap')
  })

  it('appends when the index equals the list length', () => {
    expect(ids(insertGap([img('a')], 1, 'g'))).toEqual(['a', 'g'])
  })

  it('clamps an out-of-range index to the end', () => {
    expect(ids(insertGap([img('a')], 99, 'g'))).toEqual(['a', 'g'])
  })
})

describe('removeById', () => {
  it('removes the matching entry', () => {
    expect(ids(removeById([img('a'), img('b'), img('c')], 'b'))).toEqual(['a', 'c'])
  })

  it('is a no-op when the id is absent', () => {
    expect(ids(removeById([img('a')], 'zzz'))).toEqual(['a'])
  })
})

describe('moveEntry', () => {
  it('moves an entry forward', () => {
    expect(ids(moveEntry([img('a'), img('b'), img('c')], 0, 2))).toEqual(['b', 'c', 'a'])
  })

  it('moves an entry backward', () => {
    expect(ids(moveEntry([img('a'), img('b'), img('c')], 2, 0))).toEqual(['c', 'a', 'b'])
  })

  it('is a no-op when indices are equal', () => {
    expect(ids(moveEntry([img('a'), img('b')], 1, 1))).toEqual(['a', 'b'])
  })

  it('is a no-op for out-of-range indices', () => {
    expect(ids(moveEntry([img('a'), img('b')], 5, 0))).toEqual(['a', 'b'])
    expect(ids(moveEntry([img('a'), img('b')], 0, 5))).toEqual(['a', 'b'])
  })
})
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run tests/image-store.test.ts`
Kỳ vọng: FAIL — không tìm thấy module `../src/core/image-store`.

- [ ] **Step 3: Viết image-store.ts**

```ts
import type { CheckImage, ImageEntry } from './types'

export function appendBatch(images: readonly CheckImage[], batch: readonly ImageEntry[]): CheckImage[] {
  return [...images, ...batch]
}

export function appendOne(images: readonly CheckImage[], entry: ImageEntry): CheckImage[] {
  return [...images, entry]
}

export function insertGap(images: readonly CheckImage[], index: number, id: string): CheckImage[] {
  const at = Math.max(0, Math.min(index, images.length))
  const next = [...images]
  next.splice(at, 0, { kind: 'gap', id })
  return next
}

export function removeById(images: readonly CheckImage[], id: string): CheckImage[] {
  return images.filter((x) => x.id !== id)
}

export function moveEntry(images: readonly CheckImage[], fromIndex: number, toIndex: number): CheckImage[] {
  const inRange = (i: number): boolean => i >= 0 && i < images.length
  if (!inRange(fromIndex) || !inRange(toIndex) || fromIndex === toIndex) return [...images]

  const next = [...images]
  const [moved] = next.splice(fromIndex, 1)
  if (moved === undefined) return [...images]
  next.splice(toIndex, 0, moved)
  return next
}
```

- [ ] **Step 4: Chạy test, xác nhận đạt**

Run: `npx vitest run tests/image-store.test.ts`
Kỳ vọng: PASS toàn bộ 14 test.

- [ ] **Step 5: Commit**

```bash
git add src/core/image-store.ts tests/image-store.test.ts
git commit -m "feat: append-only ordered image list"
```

---

## Task 6: Ghép ảnh với Summary

**Files:**
- Create: `src/core/mapping.ts`
- Test: `tests/mapping.test.ts`

**Interfaces:**
- Consumes: `SummaryRow`, `CheckImage`, `MappedPair`, `MappingResult` từ `src/core/types.ts`
- Produces: `buildMapping(summary: readonly SummaryRow[], images: readonly CheckImage[]): MappingResult`

Ngữ nghĩa: `pairs` chỉ chứa các hàng **không phải Cash**, theo đúng thứ tự Summary. `pairs[i].image` là `images[i]`, hoặc `null` khi thiếu ảnh. Ảnh dư nằm trong `extraImages`.

- [ ] **Step 1: Viết test thất bại**

`tests/mapping.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { buildMapping } from '../src/core/mapping'
import type { CheckImage, ImageEntry, SummaryRow } from '../src/core/types'

const row = (itemNo: string, numberNo: string, amount: number): SummaryRow => ({
  itemNo,
  numberNo,
  amount,
  amountRaw: String(amount),
  isCash: numberNo.trim().toLowerCase() === 'cash',
})

const img = (id: string): ImageEntry => ({
  kind: 'image',
  id,
  blob: new Blob(['x']),
  fileName: id + '.png',
  lastModified: null,
  source: 'folder',
  width: 800,
  height: 400,
})

const gap = (id: string): CheckImage => ({ kind: 'gap', id })

const SPEC_SUMMARY: SummaryRow[] = [
  row('1', 'Cash', 15400),
  row('2', 'Cash', 15400),
  row('3', '102', 12740.56),
  row('4', '103', 7623.63),
  row('5', '104', 6389.97),
  row('6', '105', 5202.2),
  row('7', '106', 4770.64),
]

describe('buildMapping', () => {
  it('skips Cash rows and pairs images with the remaining rows in order', () => {
    const images = [img('i1'), img('i2'), img('i3'), img('i4'), img('i5')]
    const { pairs, extraImages, warnings } = buildMapping(SPEC_SUMMARY, images)

    expect(pairs).toHaveLength(5)
    expect(pairs.map((p) => p.row.itemNo)).toEqual(['3', '4', '5', '6', '7'])
    expect(pairs.map((p) => p.image?.id)).toEqual(['i1', 'i2', 'i3', 'i4', 'i5'])
    expect(extraImages).toHaveLength(0)
    expect(warnings).toHaveLength(0)
  })

  it('reports how many images are missing and leaves those pairs null', () => {
    const { pairs, warnings } = buildMapping(SPEC_SUMMARY, [img('i1'), img('i2')])
    expect(pairs).toHaveLength(5)
    expect(pairs[2]?.image).toBeNull()
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('5')
    expect(warnings[0]).toContain('2')
  })

  it('reports surplus images and lists them in extraImages', () => {
    const images = [img('i1'), img('i2'), img('i3'), img('i4'), img('i5'), img('x1'), img('x2')]
    const { pairs, extraImages, warnings } = buildMapping(SPEC_SUMMARY, images)
    expect(pairs).toHaveLength(5)
    expect(extraImages.map((x) => x.id)).toEqual(['x1', 'x2'])
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('2')
  })

  it('treats a gap as an occupied slot that still counts as missing an image', () => {
    const images = [img('i1'), gap('g1'), img('i3'), img('i4'), img('i5')]
    const { pairs, warnings } = buildMapping(SPEC_SUMMARY, images)
    expect(pairs[1]?.image?.kind).toBe('gap')
    expect(pairs[1]?.row.itemNo).toBe('4')
    expect(pairs[2]?.image?.id).toBe('i3')
    expect(warnings.some((w) => w.includes('ô trống'))).toBe(true)
  })

  it('returns no pairs when every row is Cash', () => {
    const { pairs, warnings } = buildMapping([row('1', 'Cash', 10)], [])
    expect(pairs).toHaveLength(0)
    expect(warnings).toHaveLength(0)
  })

  it('returns no pairs and no warnings for an empty summary', () => {
    expect(buildMapping([], [])).toEqual({ pairs: [], extraImages: [], warnings: [] })
  })

  it('reports surplus when there is no summary but images exist', () => {
    const { extraImages, warnings } = buildMapping([], [img('i1')])
    expect(extraImages).toHaveLength(1)
    expect(warnings).toHaveLength(1)
  })
})
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run tests/mapping.test.ts`
Kỳ vọng: FAIL — không tìm thấy module `../src/core/mapping`.

- [ ] **Step 3: Viết mapping.ts**

```ts
import type { CheckImage, MappedPair, MappingResult, SummaryRow } from './types'

export function buildMapping(
  summary: readonly SummaryRow[],
  images: readonly CheckImage[],
): MappingResult {
  const targetRows = summary.filter((r) => !r.isCash)

  const pairs: MappedPair[] = targetRows.map((row, i) => ({
    row,
    image: images[i] ?? null,
  }))

  const extraImages = images.slice(targetRows.length)
  const warnings: string[] = []

  const missing = targetRows.length - Math.min(images.length, targetRows.length)
  if (missing > 0) {
    warnings.push(
      `Có ${targetRows.length} check cần ảnh nhưng mới nhận ${images.length} ảnh — thiếu ${missing}.`,
    )
  }
  if (extraImages.length > 0) {
    warnings.push(`Dư ${extraImages.length} ảnh không được dùng.`)
  }

  const gapCount = pairs.filter((p) => p.image?.kind === 'gap').length
  if (gapCount > 0) {
    warnings.push(`Còn ${gapCount} ô trống chưa có ảnh — trang tương ứng sẽ ghi "No image".`)
  }

  return { pairs, extraImages, warnings }
}
```

- [ ] **Step 4: Chạy test, xác nhận đạt**

Run: `npx vitest run tests/mapping.test.ts`
Kỳ vọng: PASS toàn bộ 7 test.

- [ ] **Step 5: Commit**

```bash
git add src/core/mapping.ts tests/mapping.test.ts
git commit -m "feat: map images onto non-Cash summary rows with warnings"
```

---

## Task 7: Tính toán bố cục trang PDF

Tách riêng phần toán học khỏi jsPDF để test được trên Node mà không cần trình duyệt.

**Files:**
- Create: `src/core/pdf-layout.ts`
- Test: `tests/pdf-layout.test.ts`

**Interfaces:**
- Consumes: không có
- Produces:
  - `type Rect = { x: number; y: number; width: number; height: number }`
  - `type PageGeometry = { pageWidth: number; pageHeight: number; margin: number; headerHeight: number; footerHeight: number }`
  - `LETTER_PORTRAIT: PageGeometry`
  - `MAX_ENCODE_WIDTH: 1600`
  - `imageArea(geo: PageGeometry): Rect`
  - `fitImage(imgWidth: number, imgHeight: number, area: Rect): Rect`
  - `encodeSize(width: number, height: number, maxWidth: number): { width: number; height: number }`

- [ ] **Step 1: Viết test thất bại**

`tests/pdf-layout.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { LETTER_PORTRAIT, imageArea, fitImage, encodeSize } from '../src/core/pdf-layout'

describe('LETTER_PORTRAIT', () => {
  it('is 612 x 792 pt with a 36 pt margin', () => {
    expect(LETTER_PORTRAIT.pageWidth).toBe(612)
    expect(LETTER_PORTRAIT.pageHeight).toBe(792)
    expect(LETTER_PORTRAIT.margin).toBe(36)
  })
})

describe('imageArea', () => {
  it('sits inside the margins, below the header and above the footer', () => {
    const a = imageArea(LETTER_PORTRAIT)
    const g = LETTER_PORTRAIT
    expect(a.x).toBe(g.margin)
    expect(a.width).toBe(g.pageWidth - g.margin * 2)
    expect(a.y).toBe(g.margin + g.headerHeight)
    expect(a.height).toBe(g.pageHeight - g.margin * 2 - g.headerHeight - g.footerHeight)
    expect(a.height).toBeGreaterThan(0)
  })
})

describe('fitImage', () => {
  const area = { x: 36, y: 100, width: 540, height: 600 }

  it('scales a wide image down to the area width', () => {
    const r = fitImage(1080, 540, area)
    expect(r.width).toBe(540)
    expect(r.height).toBe(270)
  })

  it('scales a tall image down to the area height', () => {
    const r = fitImage(600, 1200, area)
    expect(r.height).toBe(600)
    expect(r.width).toBe(300)
  })

  it('never enlarges an image smaller than the area', () => {
    const r = fitImage(100, 50, area)
    expect(r.width).toBe(100)
    expect(r.height).toBe(50)
  })

  it('preserves aspect ratio', () => {
    const r = fitImage(1600, 900, area)
    expect(r.width / r.height).toBeCloseTo(1600 / 900, 6)
  })

  it('centres the image inside the area both ways', () => {
    const r = fitImage(100, 50, area)
    expect(r.x).toBeCloseTo(area.x + (area.width - 100) / 2, 6)
    expect(r.y).toBeCloseTo(area.y + (area.height - 50) / 2, 6)
  })

  it('returns a zero rect for a degenerate image size', () => {
    expect(fitImage(0, 0, area)).toEqual({ x: area.x, y: area.y, width: 0, height: 0 })
  })
})

describe('encodeSize', () => {
  it('caps the width and scales the height proportionally', () => {
    expect(encodeSize(3200, 1600, 1600)).toEqual({ width: 1600, height: 800 })
  })

  it('leaves an image narrower than the cap untouched', () => {
    expect(encodeSize(900, 450, 1600)).toEqual({ width: 900, height: 450 })
  })

  it('rounds to whole pixels', () => {
    const r = encodeSize(3201, 1000, 1600)
    expect(Number.isInteger(r.width)).toBe(true)
    expect(Number.isInteger(r.height)).toBe(true)
  })

  it('never returns a dimension below 1 px', () => {
    const r = encodeSize(3200, 1, 1600)
    expect(r.height).toBeGreaterThanOrEqual(1)
  })
})
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run tests/pdf-layout.test.ts`
Kỳ vọng: FAIL — không tìm thấy module `../src/core/pdf-layout`.

- [ ] **Step 3: Viết pdf-layout.ts**

```ts
export type Rect = { x: number; y: number; width: number; height: number }

export type PageGeometry = {
  pageWidth: number
  pageHeight: number
  margin: number
  headerHeight: number
  footerHeight: number
}

/** US Letter portrait in points: 8.5in x 11in at 72 pt/in. */
export const LETTER_PORTRAIT: PageGeometry = {
  pageWidth: 612,
  pageHeight: 792,
  margin: 36,
  headerHeight: 34,
  footerHeight: 20,
}

/** Cap for the longest edge fed into the JPEG encoder, in pixels. */
export const MAX_ENCODE_WIDTH = 1600

export function imageArea(geo: PageGeometry): Rect {
  return {
    x: geo.margin,
    y: geo.margin + geo.headerHeight,
    width: geo.pageWidth - geo.margin * 2,
    height: geo.pageHeight - geo.margin * 2 - geo.headerHeight - geo.footerHeight,
  }
}

export function fitImage(imgWidth: number, imgHeight: number, area: Rect): Rect {
  if (imgWidth <= 0 || imgHeight <= 0) {
    return { x: area.x, y: area.y, width: 0, height: 0 }
  }
  // Cap at 1 so an image smaller than the area keeps its natural size.
  const scale = Math.min(area.width / imgWidth, area.height / imgHeight, 1)
  const width = imgWidth * scale
  const height = imgHeight * scale
  return {
    x: area.x + (area.width - width) / 2,
    y: area.y + (area.height - height) / 2,
    width,
    height,
  }
}

export function encodeSize(
  width: number,
  height: number,
  maxWidth: number,
): { width: number; height: number } {
  if (width <= maxWidth) return { width: Math.round(width), height: Math.round(height) }
  const scale = maxWidth / width
  return {
    width: maxWidth,
    height: Math.max(1, Math.round(height * scale)),
  }
}
```

- [ ] **Step 4: Chạy test, xác nhận đạt**

Run: `npx vitest run tests/pdf-layout.test.ts`
Kỳ vọng: PASS toàn bộ 14 test.

- [ ] **Step 5: Commit**

```bash
git add src/core/pdf-layout.ts tests/pdf-layout.test.ts
git commit -m "feat: pure page layout maths for the PDF"
```

---

## Task 8: Sinh file PDF

**Files:**
- Create: `src/app/pdf-builder.ts`
- Modify: `src/app/main.ts` (thay bằng bản dựng thử để kiểm chứng bằng mắt)

**Interfaces:**
- Consumes: `MappedPair` từ `types.ts`; `LETTER_PORTRAIT`, `MAX_ENCODE_WIDTH`, `imageArea`, `fitImage`, `encodeSize` từ `pdf-layout.ts`
- Produces:
  - `encodeImageForPdf(blob: Blob): Promise<{ dataUrl: string; width: number; height: number }>`
  - `buildPdf(pairs: readonly MappedPair[]): Promise<Blob>`
  - `formatAmount(amount: number | null, raw: string): string`

Không có unit test tự động vì cần canvas và jsPDF thật; phần toán học đã được Task 7 phủ. Kiểm chứng bằng bước xem file thật ở Step 5.

- [ ] **Step 1: Viết pdf-builder.ts**

```ts
import { jsPDF } from 'jspdf'
import type { MappedPair } from '../core/types'
import {
  LETTER_PORTRAIT,
  MAX_ENCODE_WIDTH,
  imageArea,
  fitImage,
  encodeSize,
} from '../core/pdf-layout'

const JPEG_QUALITY = 0.85

function loadBitmap(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Không đọc được ảnh'))
    }
    img.src = url
  })
}

export async function encodeImageForPdf(
  blob: Blob,
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await loadBitmap(blob)
  const size = encodeSize(img.naturalWidth, img.naturalHeight, MAX_ENCODE_WIDTH)

  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Không tạo được canvas context')

  // Bank screenshots may carry alpha; paint white so JPEG does not go black.
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, size.width, size.height)
  ctx.drawImage(img, 0, 0, size.width, size.height)

  return {
    dataUrl: canvas.toDataURL('image/jpeg', JPEG_QUALITY),
    width: size.width,
    height: size.height,
  }
}

/** PDF text is ASCII-only so the built-in Helvetica font is enough. */
export function formatAmount(amount: number | null, raw: string): string {
  if (amount === null) return raw.replace(/[^\x20-\x7E]/g, '')
  return (
    '$' +
    amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  )
}

function asciiOnly(text: string): string {
  return text.replace(/[^\x20-\x7E]/g, '')
}

export async function buildPdf(pairs: readonly MappedPair[]): Promise<Blob> {
  const geo = LETTER_PORTRAIT
  const area = imageArea(geo)
  const doc = new jsPDF({ unit: 'pt', format: 'letter', orientation: 'portrait' })

  for (let i = 0; i < pairs.length; i++) {
    const pair = pairs[i]
    if (!pair) continue
    if (i > 0) doc.addPage()

    const headerBaseline = geo.margin + 14

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.setTextColor(0, 0, 0)
    doc.text(`Item #${asciiOnly(pair.row.itemNo)}`, geo.margin, headerBaseline)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(11)
    doc.text(`Check #${asciiOnly(pair.row.numberNo)}`, geo.margin + 110, headerBaseline)
    doc.text(
      formatAmount(pair.row.amount, pair.row.amountRaw),
      geo.pageWidth - geo.margin,
      headerBaseline,
      { align: 'right' },
    )

    doc.setDrawColor(190, 190, 190)
    doc.setLineWidth(0.7)
    const ruleY = geo.margin + geo.headerHeight - 10
    doc.line(geo.margin, ruleY, geo.pageWidth - geo.margin, ruleY)

    if (pair.image && pair.image.kind === 'image') {
      const encoded = await encodeImageForPdf(pair.image.blob)
      const rect = fitImage(encoded.width, encoded.height, area)
      doc.addImage(encoded.dataUrl, 'JPEG', rect.x, rect.y, rect.width, rect.height)
    } else {
      doc.setFont('helvetica', 'italic')
      doc.setFontSize(12)
      doc.setTextColor(150, 150, 150)
      doc.text('No image', geo.pageWidth / 2, area.y + area.height / 2, { align: 'center' })
      doc.setTextColor(0, 0, 0)
    }

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(130, 130, 130)
    doc.text(
      `Page ${i + 1} of ${pairs.length}`,
      geo.pageWidth / 2,
      geo.pageHeight - geo.margin + 6,
      { align: 'center' },
    )
    doc.setTextColor(0, 0, 0)
  }

  return doc.output('blob')
}
```

- [ ] **Step 2: Thay main.ts bằng bản dựng thử**

```ts
import { buildPdf } from './pdf-builder'
import type { MappedPair } from '../core/types'

function makeTestImage(w: number, h: number, label: string): Promise<Blob> {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#dde6f5'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#333'
  ctx.lineWidth = 4
  ctx.strokeRect(2, 2, w - 4, h - 4)
  ctx.fillStyle = '#111'
  ctx.font = `${Math.round(h / 6)}px sans-serif`
  ctx.fillText(`${label} ${w}x${h}`, 20, h / 2)
  return new Promise((res) => c.toBlob((b) => res(b!), 'image/png'))
}

const root = document.getElementById('app')!
const btn = document.createElement('button')
btn.textContent = 'Dựng PDF thử'
btn.onclick = async () => {
  const pairs: MappedPair[] = [
    {
      row: { itemNo: '3', numberNo: '102', amount: 12740.56, amountRaw: '12740.56', isCash: false },
      image: {
        kind: 'image', id: 'a', blob: await makeTestImage(1600, 800, 'WIDE'),
        fileName: 'a.png', lastModified: null, source: 'folder', width: 1600, height: 800,
      },
    },
    {
      row: { itemNo: '4', numberNo: '103', amount: 7623.63, amountRaw: '7623.63', isCash: false },
      image: {
        kind: 'image', id: 'b', blob: await makeTestImage(500, 1400, 'TALL'),
        fileName: 'b.png', lastModified: null, source: 'paste', width: 500, height: 1400,
      },
    },
    {
      row: { itemNo: '5', numberNo: '104', amount: 6389.97, amountRaw: '6389.97', isCash: false },
      image: null,
    },
  ]
  const blob = await buildPdf(pairs)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'test.pdf'
  a.click()
}
root.appendChild(btn)
```

- [ ] **Step 3: Build**

Run: `npm run build`
Kỳ vọng: build thành công, kích thước tăng lên vài trăm KB vì đã bundle jsPDF.

- [ ] **Step 4: Chạy thử**

Mở `dist/check-pdf-tool.html` bằng Chrome, bấm nút. Kỳ vọng: tải về `test.pdf`.

- [ ] **Step 5: Kiểm chứng file PDF bằng mắt**

Mở `test.pdf`, xác nhận đủ 5 điểm:
1. Đúng 3 trang
2. Trang 1 header là `Item #3    Check #102    $12,740.56`, ảnh WIDE chiếm hết chiều rộng, canh giữa
3. Trang 2 ảnh TALL chiếm hết chiều cao, không tràn lề, **không bị méo**
4. Trang 3 hiện chữ `No image` canh giữa
5. Footer mỗi trang ghi `Page n of 3`

- [ ] **Step 6: Commit**

```bash
git add src/app/pdf-builder.ts src/app/main.ts
git commit -m "feat: render mapped pairs into a Letter portrait PDF"
```

---

## Task 9: Nhận ảnh từ folder, file, clipboard và kéo-thả

**Files:**
- Create: `src/app/image-intake.ts`

**Interfaces:**
- Consumes: `ImageEntry`, `ImageSource`, `SortMode`, `SortableFile` từ `types.ts`; `sortBatch` từ `sorting.ts`
- Produces:
  - `newId(): string`
  - `readImageMeta(blob: Blob): Promise<{ width: number; height: number }>`
  - `entriesFromFiles(files: readonly File[], source: ImageSource, mode: SortMode): Promise<ImageEntry[]>`
  - `imagesFromClipboard(data: DataTransfer | null): Promise<ImageEntry[]>`
  - `filesFromDataTransfer(data: DataTransfer): Promise<File[]>`

- [ ] **Step 1: Viết image-intake.ts**

```ts
import type { ImageEntry, ImageSource, SortMode, SortableFile } from '../core/types'
import { sortBatch } from '../core/sorting'

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'id-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36)
}

function isImage(file: File): boolean {
  return file.type.startsWith('image/')
}

export function readImageMeta(blob: Blob): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve({ width: img.naturalWidth, height: img.naturalHeight })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve({ width: 0, height: 0 })
    }
    img.src = url
  })
}

type FileWithPath = File & { webkitRelativePath?: string }

function toSortable(file: File): SortableFile & { file: File } {
  const rel = (file as FileWithPath).webkitRelativePath
  return {
    name: file.name,
    relativePath: rel && rel !== '' ? rel : undefined,
    lastModified: Number.isFinite(file.lastModified) ? file.lastModified : null,
    file,
  }
}

export async function entriesFromFiles(
  files: readonly File[],
  source: ImageSource,
  mode: SortMode,
): Promise<ImageEntry[]> {
  const sortable = files.filter(isImage).map(toSortable)
  const ordered = sortBatch(sortable, mode)

  const entries: ImageEntry[] = []
  for (const item of ordered) {
    const meta = await readImageMeta(item.file)
    entries.push({
      kind: 'image',
      id: newId(),
      blob: item.file,
      fileName: item.relativePath ?? item.name,
      lastModified: item.lastModified,
      source,
      width: meta.width,
      height: meta.height,
    })
  }
  return entries
}

export async function imagesFromClipboard(data: DataTransfer | null): Promise<ImageEntry[]> {
  if (!data) return []

  const files: File[] = []
  for (const item of Array.from(data.items)) {
    if (item.kind !== 'file' || !item.type.startsWith('image/')) continue
    const file = item.getAsFile()
    if (file) files.push(file)
  }
  if (files.length === 0) return []

  // A Win+Shift+S capture arrives as a single unnamed image; copying several
  // files from Explorer arrives as many, so sort those by name.
  const entries = await entriesFromFiles(files, 'paste', 'name')
  const stamp = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  return entries.map((e, i) => ({
    ...e,
    fileName: e.blob instanceof File && e.blob.name !== '' && e.blob.name !== 'image.png'
      ? e.fileName
      : `Ảnh dán ${stamp}${entries.length > 1 ? ` (${i + 1})` : ''}`,
  }))
}

function readAllEntries(reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> {
  // readEntries returns at most 100 items per call, so keep reading until empty.
  return new Promise((resolve, reject) => {
    const all: FileSystemEntry[] = []
    const pump = (): void => {
      reader.readEntries((batch) => {
        if (batch.length === 0) {
          resolve(all)
          return
        }
        all.push(...batch)
        pump()
      }, reject)
    }
    pump()
  })
}

async function walkEntry(entry: FileSystemEntry, out: File[]): Promise<void> {
  if (entry.isFile) {
    const fileEntry = entry as FileSystemFileEntry
    const file = await new Promise<File | null>((resolve) => {
      fileEntry.file((f) => resolve(f), () => resolve(null))
    })
    if (file) {
      // fullPath looks like "/Bank Checks/check (1).png"; strip the leading slash
      // so sorting sees the same shape webkitRelativePath produces.
      Object.defineProperty(file, 'webkitRelativePath', {
        value: entry.fullPath.replace(/^\//, ''),
        configurable: true,
      })
      out.push(file)
    }
    return
  }
  if (entry.isDirectory) {
    const dirEntry = entry as FileSystemDirectoryEntry
    const children = await readAllEntries(dirEntry.createReader())
    for (const child of children) await walkEntry(child, out)
  }
}

export async function filesFromDataTransfer(data: DataTransfer): Promise<File[]> {
  const entries: FileSystemEntry[] = []
  for (const item of Array.from(data.items)) {
    if (item.kind !== 'file') continue
    const entry = item.webkitGetAsEntry?.()
    if (entry) entries.push(entry)
  }

  if (entries.length === 0) return Array.from(data.files)

  const out: File[] = []
  for (const entry of entries) await walkEntry(entry, out)
  return out
}
```

- [ ] **Step 2: Kiểm tra biên dịch**

Run: `npx tsc --noEmit`
Kỳ vọng: không lỗi. Nếu báo thiếu kiểu `FileSystemDirectoryReader` / `FileSystemFileEntry`, xác nhận `"lib"` trong `tsconfig.json` đã có `"DOM"`.

- [ ] **Step 3: Commit**

```bash
git add src/app/image-intake.ts
git commit -m "feat: read images from folder, file picker, clipboard and drop"
```

---

## Task 10: Giao diện bước 1 — dán bảng Summary

**Files:**
- Create: `src/app/ui.ts`
- Modify: `src/app/main.ts` (thay bản dựng thử bằng lời gọi `mountApp`)

**Interfaces:**
- Consumes: `AppState`, `SummaryRow` từ `types.ts`; `parseSummary` từ `summary-parser.ts`
- Produces:
  - `mountApp(root: HTMLElement, initial: AppState): void`
  - `createEmptyState(): AppState`

Task này dựng khung ba section và làm xong section 1. Section 2 và 3 mới chỉ là chỗ trống, sẽ được điền ở Task 11 và 12.

- [ ] **Step 1: Viết ui.ts**

```ts
import type { AppState } from '../core/types'
import { parseSummary } from '../core/summary-parser'

export function createEmptyState(): AppState {
  const now = new Date()
  const stamp =
    String(now.getFullYear()) +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0')
  return {
    summary: [],
    images: [],
    folderSortMode: 'name',
    pdfFileName: `Checks_${stamp}`,
  }
}

let state: AppState = createEmptyState()
let appRoot: HTMLElement | null = null

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function summaryStatusText(): string {
  const total = state.summary.length
  const cash = state.summary.filter((r) => r.isCash).length
  return `Đã nhận ${total} dòng · ${cash} dòng Cash (bỏ qua) · ${total - cash} check cần ảnh`
}

function renderSummarySection(): HTMLElement {
  const section = el('section')
  section.appendChild(el('h2', undefined, 'Bước 1 — Dán bảng Summary từ Excel'))

  const textarea = el('textarea')
  textarea.placeholder =
    'Bôi đen vùng dữ liệu trong Excel, bấm Ctrl+C, rồi bấm Ctrl+V vào ô này.'
  textarea.addEventListener('paste', (event) => {
    const text = event.clipboardData?.getData('text/plain') ?? ''
    if (text.trim() === '') return
    event.preventDefault()
    textarea.value = text
    state = { ...state, summary: parseSummary(text) }
    render()
  })
  textarea.addEventListener('input', () => {
    state = { ...state, summary: parseSummary(textarea.value) }
    render()
  })
  section.appendChild(textarea)

  const status = el('div', state.summary.length > 0 ? 'status-ok' : 'warn')
  status.textContent =
    state.summary.length > 0 ? summaryStatusText() : 'Chưa có dữ liệu Summary.'
  status.style.marginTop = '10px'
  section.appendChild(status)

  return section
}

function render(): void {
  if (!appRoot) return

  const activeIsTextarea = document.activeElement?.tagName === 'TEXTAREA'
  const caret = activeIsTextarea
    ? (document.activeElement as HTMLTextAreaElement).selectionStart
    : null
  const previousText = activeIsTextarea ? (document.activeElement as HTMLTextAreaElement).value : null

  appRoot.replaceChildren()
  appRoot.appendChild(el('h1', undefined, 'Công cụ tổng hợp ảnh Check → PDF'))
  appRoot.appendChild(renderSummarySection())

  if (previousText !== null) {
    const textarea = appRoot.querySelector('textarea')
    if (textarea) {
      textarea.value = previousText
      textarea.focus()
      if (caret !== null) textarea.setSelectionRange(caret, caret)
    }
  }
}

export function mountApp(root: HTMLElement, initial: AppState): void {
  appRoot = root
  state = initial
  render()
}
```

- [ ] **Step 2: Thay main.ts**

```ts
import { mountApp, createEmptyState } from './ui'

const root = document.getElementById('app')
if (root) mountApp(root, createEmptyState())
```

- [ ] **Step 3: Build**

Run: `npm run build`
Kỳ vọng: build thành công.

- [ ] **Step 4: Kiểm chứng bằng tay**

Mở `dist/check-pdf-tool.html` bằng Chrome. Mở `tmp/custom_check_image.xlsx`, sheet `Customs check images WBS`, bôi đen vùng A19:C27 (bảng Summary mẫu gồm cả header và dòng Total), Ctrl+C, rồi Ctrl+V vào ô textarea.

Kỳ vọng: hiện đúng dòng `Đã nhận 7 dòng · 2 dòng Cash (bỏ qua) · 5 check cần ảnh`.

- [ ] **Step 5: Commit**

```bash
git add src/app/ui.ts src/app/main.ts
git commit -m "feat: step 1 UI for pasting the Excel summary"
```

---

## Task 11: Giao diện bước 2 — lưới ảnh, thêm ảnh, kéo-thả sắp xếp

**Files:**
- Modify: `src/app/ui.ts`

**Interfaces:**
- Consumes: `appendBatch`, `appendOne`, `insertGap`, `removeById`, `moveEntry` từ `image-store.ts`; `buildMapping` từ `mapping.ts`; `entriesFromFiles`, `imagesFromClipboard`, `filesFromDataTransfer`, `newId` từ `image-intake.ts`
- Produces: `renderImagesSection(): HTMLElement` (nội bộ module), lưới ảnh đã nối vào `render()`

- [ ] **Step 1: Thêm import và bộ nhớ đệm URL thumbnail vào đầu ui.ts**

Chèn ngay dưới các import sẵn có:

```ts
import type { CheckImage, ImageEntry, SortMode } from '../core/types'
import { appendBatch, appendOne, insertGap, removeById, moveEntry } from '../core/image-store'
import { buildMapping } from '../core/mapping'
import {
  entriesFromFiles,
  imagesFromClipboard,
  filesFromDataTransfer,
  newId,
} from './image-intake'

const thumbUrls = new Map<string, string>()

function thumbUrl(entry: ImageEntry): string {
  const cached = thumbUrls.get(entry.id)
  if (cached) return cached
  const url = URL.createObjectURL(entry.blob)
  thumbUrls.set(entry.id, url)
  return url
}

function releaseUnusedThumbs(images: readonly CheckImage[]): void {
  const live = new Set(images.map((x) => x.id))
  for (const [id, url] of thumbUrls) {
    if (!live.has(id)) {
      URL.revokeObjectURL(url)
      thumbUrls.delete(id)
    }
  }
}

function setImages(next: CheckImage[]): void {
  state = { ...state, images: next }
  releaseUnusedThumbs(next)
  render()
}
```

- [ ] **Step 2: Thêm hộp thoại xác nhận lô ảnh**

```ts
function confirmBatch(entries: ImageEntry[], folderLabel: string): Promise<boolean> {
  return new Promise((resolve) => {
    const dialog = el('dialog')
    dialog.appendChild(
      el('h3', undefined, `Xác nhận ${entries.length} ảnh từ "${folderLabel}"`),
    )
    dialog.appendChild(
      el(
        'p',
        undefined,
        'Kiểm tra thứ tự dưới đây. Các ảnh sẽ được nối vào cuối danh sách hiện tại.',
      ),
    )

    const list = el('ol')
    for (const entry of entries) list.appendChild(el('li', undefined, entry.fileName))
    dialog.appendChild(list)

    const bar = el('div', 'toolbar')
    bar.style.marginTop = '14px'
    bar.style.justifyContent = 'flex-end'
    const cancel = el('button', undefined, 'Huỷ')
    const ok = el('button', 'primary', 'Thêm vào cuối danh sách')
    bar.append(cancel, ok)
    dialog.appendChild(bar)

    const close = (result: boolean): void => {
      dialog.close()
      dialog.remove()
      resolve(result)
    }
    cancel.onclick = () => close(false)
    ok.onclick = () => close(true)
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault()
      close(false)
    })

    document.body.appendChild(dialog)
    dialog.showModal()
  })
}

async function addFilesAsBatch(files: File[], source: 'folder' | 'files' | 'drop'): Promise<void> {
  const entries = await entriesFromFiles(files, source, state.folderSortMode)
  if (entries.length === 0) {
    window.alert('Không tìm thấy file ảnh nào.')
    return
  }
  const first = entries[0]?.fileName ?? ''
  const label = first.includes('/') ? first.split('/')[0]! : `${entries.length} ảnh đã chọn`
  if (await confirmBatch(entries, label)) {
    setImages(appendBatch(state.images, entries))
  }
}
```

- [ ] **Step 3: Viết renderImagesSection**

```ts
function cardMeta(index: number): { itemNo: string; numberNo: string; amountRaw: string } | null {
  const { pairs } = buildMapping(state.summary, state.images)
  const pair = pairs[index]
  if (!pair) return null
  return {
    itemNo: pair.row.itemNo,
    numberNo: pair.row.numberNo,
    amountRaw: pair.row.amountRaw,
  }
}

function renderCard(entry: CheckImage, index: number, isExtra: boolean): HTMLElement {
  const card = el('div', isExtra ? 'card extra' : 'card')
  card.draggable = true
  card.dataset['index'] = String(index)

  card.appendChild(el('div', 'seq', `${index + 1}`))

  if (entry.kind === 'image') {
    const img = el('img')
    img.src = thumbUrl(entry)
    img.alt = entry.fileName
    img.title = entry.fileName
    card.appendChild(img)
  } else {
    card.appendChild(el('div', 'gapbox', 'Ô trống'))
  }

  const meta = el('div', 'meta')
  const info = cardMeta(index)
  if (info) {
    meta.innerHTML =
      `<b>Item #${info.itemNo}</b><br>Check #${info.numberNo}<br>${info.amountRaw}`
  } else {
    meta.textContent = 'Không dùng đến'
  }
  card.appendChild(meta)

  const del = el('button', 'del', '×')
  del.title = 'Xoá'
  del.onclick = (e) => {
    e.stopPropagation()
    setImages(removeById(state.images, entry.id))
  }
  card.appendChild(del)

  card.addEventListener('dragstart', (e) => {
    e.dataTransfer?.setData('text/x-card-index', String(index))
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
  })
  card.addEventListener('dragover', (e) => {
    if (!e.dataTransfer?.types.includes('text/x-card-index')) return
    e.preventDefault()
    card.classList.add('dragover')
  })
  card.addEventListener('dragleave', () => card.classList.remove('dragover'))
  card.addEventListener('drop', (e) => {
    const raw = e.dataTransfer?.getData('text/x-card-index')
    card.classList.remove('dragover')
    if (raw === undefined || raw === '') return
    e.preventDefault()
    e.stopPropagation()
    setImages(moveEntry(state.images, Number(raw), index))
  })

  return card
}

function renderImagesSection(): HTMLElement {
  const section = el('section')
  section.appendChild(el('h2', undefined, 'Bước 2 — Thêm ảnh check'))

  const bar = el('div', 'toolbar')

  const folderInput = el('input')
  folderInput.type = 'file'
  folderInput.multiple = true
  folderInput.setAttribute('webkitdirectory', '')
  folderInput.style.display = 'none'
  folderInput.onchange = async () => {
    await addFilesAsBatch(Array.from(folderInput.files ?? []), 'folder')
    folderInput.value = ''
  }

  const fileInput = el('input')
  fileInput.type = 'file'
  fileInput.multiple = true
  fileInput.accept = 'image/*'
  fileInput.style.display = 'none'
  fileInput.onchange = async () => {
    await addFilesAsBatch(Array.from(fileInput.files ?? []), 'files')
    fileInput.value = ''
  }

  const folderBtn = el('button', undefined, 'Chọn folder')
  folderBtn.onclick = () => folderInput.click()
  const fileBtn = el('button', undefined, 'Chọn file ảnh')
  fileBtn.onclick = () => fileInput.click()
  const gapBtn = el('button', undefined, 'Chèn ô trống vào cuối')
  gapBtn.onclick = () => setImages(insertGap(state.images, state.images.length, newId()))

  const sortLabel = el('label', undefined, 'Sắp xếp ảnh trong folder theo: ')
  sortLabel.style.fontSize = '13px'
  const sortSelect = el('select')
  for (const [value, text] of [
    ['name', 'Tên file'],
    ['date', 'Ngày tải về (cũ → mới)'],
  ] as const) {
    const opt = el('option', undefined, text)
    opt.value = value
    sortSelect.appendChild(opt)
  }
  sortSelect.value = state.folderSortMode
  sortSelect.onchange = () => {
    state = { ...state, folderSortMode: sortSelect.value as SortMode }
  }
  sortLabel.appendChild(sortSelect)

  bar.append(folderBtn, fileBtn, gapBtn, sortLabel, folderInput, fileInput)
  section.appendChild(bar)

  const dropzone = el(
    'div',
    'dropzone',
    'Kéo-thả folder hoặc ảnh vào đây · hoặc chụp bằng Win+Shift+S rồi bấm Ctrl+V',
  )
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault()
    dropzone.classList.add('hot')
  })
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('hot'))
  dropzone.addEventListener('drop', async (e) => {
    e.preventDefault()
    dropzone.classList.remove('hot')
    if (!e.dataTransfer) return
    const files = await filesFromDataTransfer(e.dataTransfer)
    await addFilesAsBatch(files, 'drop')
  })
  section.appendChild(dropzone)

  const { warnings, extraImages } = buildMapping(state.summary, state.images)
  for (const w of warnings) section.appendChild(el('div', 'warn', w))

  const extraIds = new Set(extraImages.map((x) => x.id))
  const grid = el('div', 'grid')
  state.images.forEach((entry, i) => {
    grid.appendChild(renderCard(entry, i, extraIds.has(entry.id)))
  })
  if (state.images.length === 0) {
    grid.appendChild(el('div', 'warn', 'Chưa có ảnh nào.'))
  }
  section.appendChild(grid)

  return section
}
```

- [ ] **Step 4: Nối section vào render và bắt sự kiện paste toàn trang**

Trong `render()`, thêm ngay sau dòng `appRoot.appendChild(renderSummarySection())`:

```ts
  appRoot.appendChild(renderImagesSection())
```

Trong `mountApp`, thêm trước lời gọi `render()`:

```ts
  document.addEventListener('paste', async (event) => {
    // The summary textarea owns its own paste handler; do not steal text from it.
    if ((event.target as HTMLElement | null)?.tagName === 'TEXTAREA') return
    const entries = await imagesFromClipboard(event.clipboardData)
    if (entries.length === 0) return
    event.preventDefault()
    let next = state.images
    for (const entry of entries) next = appendOne(next, entry)
    setImages(next)
  })
```

- [ ] **Step 5: Build**

Run: `npm run build`
Kỳ vọng: build thành công.

- [ ] **Step 6: Kiểm chứng kịch bản nghiệm thu về thứ tự**

Chuẩn bị hai folder trên ổ đĩa:
- `FolderA` chứa `check (1).png`, `check (2).png`, `check (10).png`
- `FolderB` chứa `x1.png`, `x2.png`

Mở `dist/check-pdf-tool.html`, dán bảng Summary mẫu (7 dòng), rồi làm đúng thứ tự:
1. Bấm `Chọn folder` → chọn `FolderA` → hộp thoại phải liệt kê đúng thứ tự `check (1)`, `check (2)`, `check (10)` → xác nhận
2. Chụp `Win+Shift+S` hai lần, mỗi lần bấm `Ctrl+V`
3. Bấm `Chọn folder` → chọn `FolderB` → xác nhận

Kỳ vọng: lưới có đúng 7 thẻ, đánh số 1–7, thứ tự là 3 ảnh FolderA → 2 ảnh dán → 2 ảnh FolderB.

Bảng Summary mẫu có 7 dòng nhưng 2 dòng là `Cash`, nên chỉ có **5 dòng cần ảnh**. Vì vậy với 7 ảnh:

- Thẻ 1–5 được gán lần lượt `Item #3 / Check #102` đến `Item #7 / Check #106`
- Thẻ 6–7 hiện mờ, ghi `Không dùng đến`
- Có cảnh báo `Dư 2 ảnh không được dùng.`

Đây là hành vi đúng — kịch bản 3+2+2 dùng để kiểm tra **thứ tự**, không phải để khớp số lượng.

Sau đó làm tiếp hai việc:

1. Kéo thẻ 1 sang vị trí 3, xác nhận phần `Item #` trên các thẻ tự cập nhật lại
2. Xoá thẻ 6 và 7 → cảnh báo dư biến mất, còn đúng 5 thẻ khớp 5 dòng cần ảnh

- [ ] **Step 7: Commit**

```bash
git add src/app/ui.ts
git commit -m "feat: step 2 UI for adding, ordering and reviewing check images"
```

---

## Task 12: Giao diện bước 3 — xuất PDF

**Files:**
- Modify: `src/app/ui.ts`

**Interfaces:**
- Consumes: `buildPdf` từ `pdf-builder.ts`; `buildMapping` từ `mapping.ts`
- Produces: `renderExportSection(): HTMLElement` (nội bộ module)

- [ ] **Step 1: Thêm import**

```ts
import { buildPdf } from './pdf-builder'
```

- [ ] **Step 2: Viết renderExportSection**

```ts
function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Give the browser a moment to start the download before dropping the URL.
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

function sanitiseFileName(name: string): string {
  const cleaned = name.replace(/[\\/:*?"<>|]/g, '_').trim()
  return cleaned === '' ? 'Checks' : cleaned
}

function renderExportSection(): HTMLElement {
  const section = el('section')
  section.appendChild(el('h2', undefined, 'Bước 3 — Xuất PDF'))

  const { pairs } = buildMapping(state.summary, state.images)

  const bar = el('div', 'toolbar')
  const label = el('label', undefined, 'Tên file: ')
  label.style.fontSize = '13px'
  const nameInput = el('input')
  nameInput.type = 'text'
  nameInput.value = state.pdfFileName
  nameInput.size = 26
  nameInput.style.padding = '6px 8px'
  nameInput.oninput = () => {
    state = { ...state, pdfFileName: nameInput.value }
  }
  label.appendChild(nameInput)
  label.append('.pdf')

  const exportBtn = el('button', 'primary', 'Xuất PDF')
  exportBtn.disabled = pairs.length === 0
  exportBtn.onclick = async () => {
    exportBtn.disabled = true
    const original = exportBtn.textContent
    exportBtn.textContent = 'Đang dựng PDF...'
    try {
      const fresh = buildMapping(state.summary, state.images)
      const blob = await buildPdf(fresh.pairs)
      downloadBlob(blob, `${sanitiseFileName(state.pdfFileName)}.pdf`)
    } catch (error) {
      window.alert('Xuất PDF thất bại: ' + (error instanceof Error ? error.message : String(error)))
    } finally {
      exportBtn.textContent = original
      exportBtn.disabled = false
    }
  }

  bar.append(label, exportBtn)
  section.appendChild(bar)

  const note = el(
    'div',
    pairs.length === 0 ? 'warn' : 'status-ok',
    pairs.length === 0
      ? 'Chưa xuất được — cần dán bảng Summary có ít nhất một dòng khác Cash.'
      : `File PDF sẽ có ${pairs.length} trang. Các dòng Cash không sinh trang.`,
  )
  section.appendChild(note)

  return section
}
```

- [ ] **Step 3: Nối vào render**

Trong `render()`, thêm sau `appRoot.appendChild(renderImagesSection())`:

```ts
  appRoot.appendChild(renderExportSection())
```

- [ ] **Step 4: Build**

Run: `npm run build`
Kỳ vọng: build thành công.

- [ ] **Step 5: Kiểm chứng đầu-cuối**

Lặp lại kịch bản ở Task 11 Step 6, rồi bấm `Xuất PDF`. Mở file PDF tải về và xác nhận đủ 5 điểm:
1. Đúng 5 trang (7 dòng Summary trừ 2 dòng Cash)
2. Trang 1 header `Item #3    Check #102    $12,740.56`
3. Trang 5 header `Item #7    Check #106    $4,770.64`
4. Ảnh trên mỗi trang đúng là ảnh đứng ở vị trí tương ứng trong lưới
5. Footer ghi `Page n of 5`

- [ ] **Step 6: Commit**

```bash
git add src/app/ui.ts
git commit -m "feat: step 3 UI for exporting the PDF"
```

---

## Task 13: Lưu phiên làm việc

**Files:**
- Create: `src/app/session.ts`
- Modify: `src/app/ui.ts`, `src/app/main.ts`

**Interfaces:**
- Consumes: `AppState`, `CheckImage` từ `types.ts`
- Produces:
  - `probeStorage(): Promise<boolean>`
  - `saveState(state: AppState): Promise<void>`
  - `loadState(): Promise<AppState | null>`
  - `clearState(): Promise<void>`
  - `exportSessionBlob(state: AppState): Promise<Blob>`
  - `importSessionFile(file: File): Promise<AppState>`

Đọc `docs/superpowers/plans/2026-08-20-spike-ket-qua.md` từ Task 1 trước khi bắt đầu. Cả hai nhánh đều được cài đặt; kết quả spike chỉ quyết định nhánh nào là mặc định lúc chạy. `probeStorage()` tự quyết định lúc khởi động nên không cần sửa code theo kết quả spike.

- [ ] **Step 1: Viết session.ts**

```ts
import type { AppState, CheckImage } from '../core/types'

const DB_NAME = 'check-pdf-tool'
const DB_VERSION = 1
const STORE = 'kv'
const STATE_KEY = 'app-state'
const SESSION_FORMAT = 1

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('indexedDB.open failed'))
  })
}

function runTx<T>(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const request = work(tx.objectStore(STORE))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'))
  })
}

/**
 * Storage behaviour on file:// origins is not guaranteed by any spec, so this
 * writes and reads back a real Blob rather than trusting feature detection.
 */
export async function probeStorage(): Promise<boolean> {
  if (typeof indexedDB === 'undefined') return false
  try {
    const db = await openDb()
    await runTx(db, 'readwrite', (s) => s.put(new Blob(['probe']), '__probe'))
    const value = await runTx<unknown>(db, 'readonly', (s) => s.get('__probe'))
    await runTx(db, 'readwrite', (s) => s.delete('__probe'))
    db.close()
    return value instanceof Blob && value.size === 5
  } catch {
    return false
  }
}

export async function saveState(state: AppState): Promise<void> {
  const db = await openDb()
  await runTx(db, 'readwrite', (s) => s.put(state, STATE_KEY))
  db.close()
}

export async function loadState(): Promise<AppState | null> {
  try {
    const db = await openDb()
    const value = await runTx<AppState | undefined>(db, 'readonly', (s) => s.get(STATE_KEY))
    db.close()
    return value ?? null
  } catch {
    return null
  }
}

export async function clearState(): Promise<void> {
  try {
    const db = await openDb()
    await runTx(db, 'readwrite', (s) => s.delete(STATE_KEY))
    db.close()
  } catch {
    // Nothing to clear.
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('Không đọc được ảnh'))
    reader.readAsDataURL(blob)
  })
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const [meta, base64] = dataUrl.split(',')
  const mime = /:(.*?);/.exec(meta ?? '')?.[1] ?? 'image/png'
  const binary = atob(base64 ?? '')
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

type SerialisedImage =
  | { kind: 'gap'; id: string }
  | {
      kind: 'image'
      id: string
      fileName: string
      lastModified: number | null
      source: string
      width: number
      height: number
      dataUrl: string
    }

export async function exportSessionBlob(state: AppState): Promise<Blob> {
  const images: SerialisedImage[] = []
  for (const entry of state.images) {
    if (entry.kind === 'gap') {
      images.push({ kind: 'gap', id: entry.id })
    } else {
      images.push({
        kind: 'image',
        id: entry.id,
        fileName: entry.fileName,
        lastModified: entry.lastModified,
        source: entry.source,
        width: entry.width,
        height: entry.height,
        dataUrl: await blobToDataUrl(entry.blob),
      })
    }
  }
  const payload = {
    format: SESSION_FORMAT,
    summary: state.summary,
    folderSortMode: state.folderSortMode,
    pdfFileName: state.pdfFileName,
    images,
  }
  return new Blob([JSON.stringify(payload)], { type: 'application/json' })
}

export async function importSessionFile(file: File): Promise<AppState> {
  const payload = JSON.parse(await file.text()) as {
    format?: number
    summary?: AppState['summary']
    folderSortMode?: AppState['folderSortMode']
    pdfFileName?: string
    images?: SerialisedImage[]
  }
  if (payload.format !== SESSION_FORMAT) {
    throw new Error('File phiên không đúng định dạng của công cụ này.')
  }

  const images: CheckImage[] = []
  for (const entry of payload.images ?? []) {
    if (entry.kind === 'gap') {
      images.push({ kind: 'gap', id: entry.id })
    } else {
      images.push({
        kind: 'image',
        id: entry.id,
        blob: await dataUrlToBlob(entry.dataUrl),
        fileName: entry.fileName,
        lastModified: entry.lastModified,
        source: entry.source as CheckImage extends { source: infer S } ? S : never,
        width: entry.width,
        height: entry.height,
      })
    }
  }

  return {
    summary: payload.summary ?? [],
    images,
    folderSortMode: payload.folderSortMode ?? 'name',
    pdfFileName: payload.pdfFileName ?? 'Checks',
  }
}
```

Nếu `tsc` phàn nàn về dòng `source: entry.source as ...`, thay bằng `source: entry.source as ImageSource` và thêm `ImageSource` vào danh sách import kiểu ở đầu file.

- [ ] **Step 2: Thêm thanh trạng thái và tự lưu vào ui.ts**

Thêm import:

```ts
import {
  probeStorage,
  saveState,
  loadState,
  clearState,
  exportSessionBlob,
  importSessionFile,
} from './session'
```

Thêm biến module và cơ chế tự lưu:

```ts
let storageWorks = false
let saveTimer: number | undefined

function scheduleSave(): void {
  if (!storageWorks) return
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    void saveState(state)
  }, 1000)
}

function hasUnsavedWork(): boolean {
  return state.summary.length > 0 || state.images.length > 0
}
```

Gọi `scheduleSave()` ở cuối hàm `render()`.

Thêm thanh trạng thái, chèn vào đầu `render()` ngay sau dòng `appRoot.appendChild(el('h1', ...))`:

```ts
  appRoot.appendChild(renderSessionBanner())
```

Và viết hàm:

```ts
function renderSessionBanner(): HTMLElement {
  const bar = el('div', 'banner')

  if (storageWorks) {
    bar.appendChild(el('span', undefined, 'Phiên làm việc được lưu tự động trên máy này.'))
  } else {
    bar.appendChild(
      el(
        'span',
        undefined,
        'Trình duyệt không lưu được phiên tự động. Hãy bấm "Lưu phiên" trước khi đóng tab.',
      ),
    )
  }

  const saveBtn = el('button', undefined, 'Lưu phiên ra file')
  saveBtn.onclick = async () => {
    const blob = await exportSessionBlob(state)
    downloadBlob(blob, `${sanitiseFileName(state.pdfFileName)}.checksession.json`)
  }

  const openInput = el('input')
  openInput.type = 'file'
  openInput.accept = '.json'
  openInput.style.display = 'none'
  openInput.onchange = async () => {
    const file = openInput.files?.[0]
    openInput.value = ''
    if (!file) return
    try {
      const restored = await importSessionFile(file)
      releaseUnusedThumbs([])
      state = restored
      render()
    } catch (error) {
      window.alert('Không mở được file phiên: ' + (error instanceof Error ? error.message : String(error)))
    }
  }
  const openBtn = el('button', undefined, 'Mở phiên từ file')
  openBtn.onclick = () => openInput.click()

  const resetBtn = el('button', undefined, 'Bắt đầu phiên mới')
  resetBtn.onclick = async () => {
    if (hasUnsavedWork() && !window.confirm('Xoá toàn bộ Summary và ảnh hiện tại?')) return
    await clearState()
    releaseUnusedThumbs([])
    state = createEmptyState()
    render()
  }

  bar.append(saveBtn, openBtn, resetBtn, openInput)
  return bar
}
```

- [ ] **Step 3: Thêm cảnh báo đóng tab và khôi phục lúc khởi động**

Sửa `mountApp` thành:

```ts
export async function mountApp(root: HTMLElement, initial: AppState): Promise<void> {
  appRoot = root
  state = initial

  storageWorks = await probeStorage()
  if (storageWorks) {
    const restored = await loadState()
    if (restored && (restored.summary.length > 0 || restored.images.length > 0)) {
      state = restored
    }
  }

  document.addEventListener('paste', async (event) => {
    if ((event.target as HTMLElement | null)?.tagName === 'TEXTAREA') return
    const entries = await imagesFromClipboard(event.clipboardData)
    if (entries.length === 0) return
    event.preventDefault()
    let next = state.images
    for (const entry of entries) next = appendOne(next, entry)
    setImages(next)
  })

  window.addEventListener('beforeunload', (event) => {
    if (!hasUnsavedWork()) return
    event.preventDefault()
    event.returnValue = ''
  })

  render()
}
```

Sửa `src/app/main.ts`:

```ts
import { mountApp, createEmptyState } from './ui'

const root = document.getElementById('app')
if (root) void mountApp(root, createEmptyState())
```

- [ ] **Step 4: Build**

Run: `npm run build`
Kỳ vọng: build thành công.

- [ ] **Step 5: Kiểm chứng bằng tay**

Mở `dist/check-pdf-tool.html`, dán Summary và thêm 2 ảnh.

Nếu thanh trạng thái ghi "được lưu tự động": đợi 2 giây, đóng tab, mở lại file. Kỳ vọng: Summary và 2 ảnh còn nguyên. Bấm `Bắt đầu phiên mới`, xác nhận, đóng mở lại. Kỳ vọng: trống trơn.

Nếu thanh trạng thái ghi "không lưu được phiên tự động": bấm `Lưu phiên ra file`, tải về file `.checksession.json`. Mở lại công cụ, bấm `Mở phiên từ file`, chọn file vừa tải. Kỳ vọng: Summary và 2 ảnh trở lại đúng thứ tự.

Trong cả hai trường hợp: khi còn dữ liệu, đóng tab phải hiện hộp thoại xác nhận rời trang của Chrome.

- [ ] **Step 6: Commit**

```bash
git add src/app/session.ts src/app/ui.ts src/app/main.ts
git commit -m "feat: persist the working session with a file-based fallback"
```

---

## Task 14: Tài liệu hướng dẫn và bản phát hành

**Files:**
- Create: `docs/huong-dan-su-dung.md`, `README.md`
- Modify: không

**Interfaces:**
- Consumes: toàn bộ hành vi đã hoàn thành ở Task 2–13
- Produces: `dist/check-pdf-tool.html` là bản phát hành cuối

- [ ] **Step 1: Chạy toàn bộ test và kiểm tra kiểu**

```bash
npm run test
npx tsc --noEmit
npm run build
```

Kỳ vọng: toàn bộ test PASS, `tsc` không lỗi, build in ra kích thước file. Nếu có lỗi, sửa trước khi đi tiếp.

- [ ] **Step 2: Viết hướng dẫn sử dụng**

Tạo `docs/huong-dan-su-dung.md`:

```markdown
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

## Bước 2 — Thêm ảnh check

Có ba cách, dùng lẫn lộn thoải mái. **Thứ tự luôn theo đúng trình tự bạn thao tác.**

**Cách 1 — Chọn cả folder.** Bấm `Chọn folder`. Công cụ hiện danh sách ảnh theo thứ tự
sẽ được thêm vào để bạn kiểm tra trước khi đồng ý.

**Cách 2 — Chụp màn hình.** Bấm `Win+Shift+S`, khoanh vùng ảnh check trên web ngân hàng,
rồi quay lại công cụ bấm `Ctrl+V`.

**Cách 3 — Kéo-thả.** Kéo folder hoặc ảnh thả vào khung nét đứt.

### Chọn kiểu sắp xếp cho folder

Ô `Sắp xếp ảnh trong folder theo` có hai lựa chọn:

- **Tên file** (mặc định) — hiểu số đúng cách, nên `check (2)` đứng trước `check (10)`
- **Ngày tải về** — theo thứ tự bạn tải ảnh từ web ngân hàng

Nếu ngân hàng đặt tên file lộn xộn, hãy tải ảnh tuần tự theo đúng thứ tự Summary rồi
chọn **Ngày tải về**. Cách này chắc chắn nhất.

### Kiểm tra và sửa

Mỗi thẻ trong lưới hiện ảnh cùng `Item #`, `Check #` và số tiền mà nó được gán.
Ảnh chụp từ web ngân hàng đã có sẵn số check và số tiền — nhìn hai chỗ có khớp nhau không.

- Sai thứ tự: kéo thẻ sang vị trí đúng
- Thừa ảnh: bấm dấu `×` góc trên bên phải thẻ
- Thiếu ảnh ở giữa: bấm `Chèn ô trống vào cuối` rồi kéo ô trống về đúng chỗ

## Bước 3 — Xuất PDF

Sửa tên file nếu muốn rồi bấm `Xuất PDF`. File được tải về thư mục Downloads.

Mỗi check một trang, đầu trang ghi `Item #`, số check và số tiền.

## Lưu phiên làm việc

Thanh màu vàng ở đầu trang cho biết công cụ có tự lưu được hay không.

- Nếu ghi *"được lưu tự động"*: cứ đóng tab, mở lại là còn nguyên
- Nếu ghi *"không lưu được phiên tự động"*: bấm `Lưu phiên ra file` trước khi đóng tab,
  lần sau bấm `Mở phiên từ file` để làm tiếp

Làm xong một hồ sơ thì bấm `Bắt đầu phiên mới` để xoá sạch trước khi làm hồ sơ tiếp theo.

## Xử lý sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| `Ctrl+V` không thêm được ảnh | Con trỏ đang ở trong ô Summary. Bấm ra chỗ trống rồi `Ctrl+V` lại |
| Dán Summary vào mà báo sai số dòng | Kiểm tra đã bôi đen đủ ba cột `Item #`, `Number #`, `Amount` chưa |
| Thứ tự ảnh trong folder không đúng | Đổi sang `Ngày tải về`, hoặc kéo-thả sửa trực tiếp |
| Nút `Xuất PDF` bị mờ | Chưa dán Summary, hoặc mọi dòng đều là `Cash` |
| Chrome báo trang bị quản trị viên chặn | Báo IT — cần bản đóng gói `.exe` thay thế |
```

- [ ] **Step 3: Viết README cho lập trình viên**

Tạo `README.md`:

```markdown
# Công cụ tổng hợp ảnh Check → PDF

Một file HTML độc lập, chạy offline trong Chrome. Nhận bảng Summary dán từ Excel và
ảnh check, xuất ra PDF với mỗi check một trang theo đúng thứ tự Summary.

- Thiết kế: `docs/superpowers/specs/2026-08-20-custom-check-images-design.md`
- Kế hoạch triển khai: `docs/superpowers/plans/2026-08-20-custom-check-images.md`
- Hướng dẫn cho người dùng cuối: `docs/huong-dan-su-dung.md`

## Lệnh

```bash
npm install
npm run test     # unit test cho src/core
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

## Phát hành

Chạy `npm run build`, gửi `dist/check-pdf-tool.html` cho người dùng qua Teams hoặc
thư mục dùng chung. Không có cơ chế tự cập nhật — phát hành bản mới bằng cách gửi file mới.
```

- [ ] **Step 4: Chạy checklist nghiệm thu cuối**

Trên máy kế toán viên, mở `dist/check-pdf-tool.html` và xác nhận đủ 12 mục của spec §10:

1. Dán Summary mẫu 7 dòng → báo đúng 7 dòng, 2 Cash, 5 cần ảnh
2. Dán Summary có `$` và dấu phẩy → parse đúng số tiền
3. Import folder có `check (1)`, `check (2)`, `check (10)` → hộp thoại liệt kê đúng thứ tự đó
4. Đổi sang `Ngày tải về` → thứ tự đổi theo `lastModified`
5. Kịch bản folder-3 → dán-2 → folder-2 cho ra đúng 7 thẻ đánh số 1–7
6. Các thẻ chỉ gán vào dòng non-Cash, thẻ 1 là `Item #3`
7. Xoá một ảnh → hiện cảnh báo thiếu ảnh; thêm dư ảnh → hiện cảnh báo dư
8. Ảnh ngang và ảnh dọc đều vừa trang, không méo, không tràn lề
9. Thanh trạng thái phiên hiện đúng một trong hai thông điệp
10. `Win+Shift+S` rồi `Ctrl+V` thêm được ảnh vào đúng cuối danh sách
11. Import folder giữ đúng thứ tự đã xác nhận
12. PDF mở được, đúng 5 trang, đúng thứ tự, header đúng, footer `Page n of 5`

Ghi lại kết quả vào `docs/superpowers/plans/2026-08-20-nghiem-thu.md` theo dạng bảng đánh dấu đạt/không đạt.

- [ ] **Step 5: Commit**

```bash
git add README.md docs/huong-dan-su-dung.md docs/superpowers/plans/2026-08-20-nghiem-thu.md
git commit -m "docs: add user guide, developer readme and acceptance results"
```

---

## Tự rà soát plan

**Đối chiếu với spec:**

| Mục spec | Task phụ trách |
|---|---|
| §3.1 một file HTML | Task 2 |
| §3.2 tránh File System Access API | Global Constraints, Task 9 |
| §4 mô hình dữ liệu | Task 3 |
| §5.1 danh sách chỉ nối thêm | Task 5 |
| §5.2 sắp xếp theo tên/ngày | Task 4 |
| §5.3 xác nhận trước khi nối | Task 11 |
| §6.1 mapping bỏ qua Cash | Task 6 |
| §6.2 cảnh báo thừa/thiếu/ô trống | Task 6, Task 11 |
| §6.3 lưới đối chiếu | Task 11 |
| §7.1 parser Summary | Task 3 |
| §7.2 sorting | Task 4 |
| §7.3 image-store | Task 5 |
| §7.4 mapping | Task 6 |
| §7.5 sinh PDF | Task 7, Task 8 |
| §7.6 lưu phiên | Task 13 |
| §7.7 giao diện, tách hai luồng paste | Task 10, 11, 12 |
| §8.1 spike IndexedDB | Task 1 |
| §8.2 spike Group Policy | Task 1 |
| §9 build và test | Task 2 |
| §10 tiêu chí nghiệm thu | Task 14 |

Không có mục nào của spec thiếu task phụ trách.

**Nhất quán kiểu:** `SortableFile` khai báo ở Task 3 và dùng ở Task 4, 9. `ImageEntry`/`GapEntry`/`CheckImage` khai báo ở Task 3, dùng ở Task 5, 6, 9, 11, 13. `MappedPair`/`MappingResult` khai báo ở Task 3, sinh ra ở Task 6, tiêu thụ ở Task 8, 11, 12. `imageArea`/`fitImage`/`encodeSize` khai báo ở Task 7, dùng ở Task 8. `downloadBlob` và `sanitiseFileName` định nghĩa ở Task 12, dùng lại ở Task 13 — cùng module `ui.ts` nên không cần import.

**Sai lệch có chủ ý so với spec:** spec §7.5 chỉ nói canh giữa theo chiều ngang; plan canh giữa cả hai chiều vì ảnh chụp có tỷ lệ rất khác nhau, canh giữa cả hai cho bố cục cân đối hơn mà không mâu thuẫn với yêu cầu nào.
