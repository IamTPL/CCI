import type { AppState, CheckImage, ImageEntry, SortMode } from '../core/types'
import { parseSummary } from '../core/summary-parser'
import { appendBatch, appendOne, insertGap, removeById, moveEntry } from '../core/image-store'
import { buildMapping } from '../core/mapping'
import { sortBatch } from '../core/sorting'
import { sanitiseFileName } from '../core/file-name'
import { shouldTakeClipboardImage } from '../core/clipboard-routing'
import {
  entriesFromFiles,
  imagesFromClipboard,
  filesFromDataTransfer,
  newId,
} from './image-intake'
import { buildPdf } from './pdf-builder'
import {
  probeStorage,
  saveState,
  loadState,
  clearState,
  exportSessionBlob,
  importSessionFile,
} from './session'

export function createEmptyState(): AppState {
  const now = new Date()
  const stamp =
    String(now.getFullYear()) +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0')
  return {
    summary: [],
    summaryText: '',
    images: [],
    folderSortMode: 'name',
    pdfFileName: `Checks_${stamp}`,
  }
}

let state: AppState = createEmptyState()
let appRoot: HTMLElement | null = null
let storageWorks = false
let saveTimer: number | undefined
let reparseTimer: number | undefined

function scheduleSave(): void {
  if (!storageWorks) return
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    void saveState(state).then((ok) => {
      if (ok) return
      // Autosave stopped working mid-session (quota, eviction, a locked DB).
      // Demote to the manual branch so the banner stops promising otherwise.
      storageWorks = false
      render()
    })
  }, 1000)
}

function hasUnsavedWork(): boolean {
  return state.summary.length > 0 || state.images.length > 0
}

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
  textarea.addEventListener('paste', (event) => {
    const text = event.clipboardData?.getData('text/plain') ?? ''
    if (text.trim() === '') return
    event.preventDefault()
    state = { ...state, summaryText: text, summary: parseSummary(text) }
    render()
  })
  textarea.addEventListener('input', () => {
    // Keep the raw text synchronously so nothing typed can be lost, but defer
    // the reparse and the render: render() rebuilds all 33 cards and their
    // <img> elements, and doing that per keystroke also resets the box's
    // scroll position. Paste stays immediate — it is a single event.
    state = { ...state, summaryText: textarea.value }
    window.clearTimeout(reparseTimer)
    reparseTimer = window.setTimeout(() => {
      reparseTimer = undefined
      state = { ...state, summary: parseSummary(state.summaryText) }
      render()
    }, 300)
  })
  inputWrap.appendChild(textarea)
  pane.appendChild(inputWrap)

  pane.appendChild(el('p', 'supporting', 'Dán đè để thay bảng khác.'))

  if (state.summary.length > 0) pane.appendChild(renderSummaryTable())

  pane.appendChild(renderExportField())
  return pane
}

/**
 * `parseSummary` drops the `Total Checks` row on purpose, so Excel's declared
 * total is never redisplayed here. The `Tổng` row below is computed fresh
 * from `state.summary` instead — a real sum the accountant can check their
 * own spreadsheet against, not a copy of a number that no longer exists.
 */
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
  const total = state.summary.reduce((sum, row) => sum + (row.amount ?? 0), 0)
  const totalRow = el('tr', 'is-total')
  totalRow.appendChild(el('td'))
  totalRow.appendChild(el('td', undefined, 'Tổng'))
  totalRow.appendChild(
    el('td', undefined, total.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })),
  )
  tbody.appendChild(totalRow)
  table.appendChild(tbody)
  return table
}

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
  sortSelect.onchange = () => {
    state = { ...state, folderSortMode: sortSelect.value as SortMode }
    scheduleSave()
  }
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
  nameInput.oninput = () => {
    state = { ...state, pdfFileName: nameInput.value }
    scheduleSave()
  }
  nameWrap.appendChild(nameInput)
  wrap.appendChild(nameWrap)

  wrap.appendChild(el('p', 'supporting', `Sẽ lưu thành ${sanitiseFileName(state.pdfFileName)}.pdf`))
  wrap.appendChild(renderExportStatus())
  return wrap
}

/**
 * The Summary reparse is debounced, so a click that lands inside the window
 * would otherwise act on the previous parse — a PDF built from stale rows
 * looks correct and is not caught anywhere downstream.
 */
function flushPendingReparse(): void {
  if (reparseTimer === undefined) return
  window.clearTimeout(reparseTimer)
  reparseTimer = undefined
  state = { ...state, summary: parseSummary(state.summaryText) }
}

/**
 * `ImageEntry` does not structurally satisfy `SortableFile`: sorting keys on
 * `name`, and the entry calls the same string `fileName` — already holding the
 * relative path when the file came from a folder, which is exactly the key
 * `sortBatch` would have built. So wrap, sort, unwrap, rather than duplicate
 * the Intl.Collator ordering inline.
 */
function sortEntries(entries: readonly ImageEntry[], mode: SortMode): ImageEntry[] {
  const wrapped = entries.map((entry) => ({
    name: entry.fileName,
    lastModified: entry.lastModified,
    entry,
  }))
  return sortBatch(wrapped, mode).map((item) => item.entry)
}

type BatchChoice = { entries: ImageEntry[]; mode: SortMode }

/**
 * Resolves null when the user cancels. The sort control lives in the dialog
 * because showModal() puts the toolbar's dropdown out of reach: without it a
 * wrong preview order means cancelling and re-picking the whole folder.
 */
function confirmBatch(
  entries: readonly ImageEntry[],
  folderLabel: string,
): Promise<BatchChoice | null> {
  return new Promise((resolve) => {
    let mode: SortMode = state.folderSortMode
    let ordered = sortEntries(entries, mode)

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

    const sortBar = el('div', 'toolbar')
    const sortLabel = el('label', 'field', 'Sắp xếp theo: ')
    const sortSelect = el('select')
    for (const [value, text] of [
      ['name', 'Tên file'],
      ['date', 'Ngày tải về (cũ → mới)'],
    ] as const) {
      const opt = el('option', undefined, text)
      opt.value = value
      sortSelect.appendChild(opt)
    }
    sortSelect.value = mode
    sortLabel.appendChild(sortSelect)
    sortBar.appendChild(sortLabel)
    dialog.appendChild(sortBar)

    const list = el('ol')
    const fillList = (): void => {
      list.replaceChildren()
      for (const entry of ordered) list.appendChild(el('li', undefined, entry.fileName))
    }
    fillList()
    dialog.appendChild(list)

    sortSelect.onchange = () => {
      mode = sortSelect.value as SortMode
      ordered = sortEntries(entries, mode)
      fillList()
    }

    const bar = el('div', 'toolbar toolbar--end')
    const cancel = el('button', undefined, 'Huỷ')
    const ok = el('button', 'primary', 'Thêm vào cuối danh sách')
    bar.append(cancel, ok)
    dialog.appendChild(bar)

    const close = (result: BatchChoice | null): void => {
      dialog.close()
      dialog.remove()
      resolve(result)
    }
    cancel.onclick = () => close(null)
    ok.onclick = () => close({ entries: ordered, mode })
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault()
      close(null)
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
  const choice = await confirmBatch(entries, label)
  if (!choice) return
  // Apply exactly the order the user just looked at, and remember the mode
  // they picked so the next folder starts there.
  state = { ...state, folderSortMode: choice.mode }
  setImages(appendBatch(state.images, choice.entries))
}

type CardInfo = { itemNo: string; numberNo: string; amountRaw: string }

function renderCard(
  entry: CheckImage,
  index: number,
  isExtra: boolean,
  info: CardInfo | null,
): HTMLElement {
  const card = el('div', isExtra ? 'card extra' : 'card')
  card.draggable = true
  card.dataset['index'] = String(index)

  card.appendChild(el('div', 'seq', `${index + 1}`))

  if (entry.kind === 'image') {
    const img = el('img')
    // Otherwise the <img> becomes the drag source instead of the card: the
    // ghost is the photo and the dataTransfer picks up a stray text/uri-list.
    img.draggable = false
    img.src = thumbUrl(entry)
    img.alt = entry.fileName
    img.title = entry.fileName
    card.appendChild(img)
  } else {
    card.appendChild(el('div', 'gapbox', 'Ô trống'))
  }

  const meta = el('div', 'meta')
  if (info) {
    const itemLine = el('div')
    itemLine.appendChild(el('b', undefined, `Item #${info.itemNo}`))
    meta.appendChild(itemLine)
    meta.appendChild(el('div', undefined, `Check #${info.numberNo}`))
    meta.appendChild(el('div', undefined, info.amountRaw))
  } else {
    meta.textContent = 'Không dùng đến'
  }
  card.appendChild(meta)

  const del = el('button', 'del')
  del.appendChild(icon('close'))
  del.title = 'Xoá'
  del.setAttribute('aria-label', 'Xoá')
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

function renderContent(): HTMLElement {
  const section = el('main', 'content')
  section.appendChild(sectionHead('2', 'Thêm ảnh check'))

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

  const folderBtn = iconButton('folder', 'Chọn folder')
  folderBtn.onclick = () => folderInput.click()
  const fileBtn = iconButton('image', 'Chọn file ảnh')
  fileBtn.onclick = () => fileInput.click()
  const gapBtn = iconButton('plus', 'Chèn ô trống vào cuối')
  gapBtn.onclick = () => setImages(insertGap(state.images, state.images.length, newId()))

  bar.append(folderBtn, fileBtn, gapBtn, folderInput, fileInput)
  section.appendChild(bar)

  const dropzone = el('div', 'dropzone')
  dropzone.appendChild(icon('upload'))
  dropzone.appendChild(
    el('span', undefined,
      'Kéo-thả folder hoặc ảnh vào đây · hoặc chụp bằng Win+Shift+S rồi bấm Ctrl+V'),
  )
  dropzone.addEventListener('dragover', (e) => {
    // A card being reordered also fires dragover here, since the dropzone sits
    // directly above the grid; let the card's own dragover/drop handle that.
    if (e.dataTransfer?.types.includes('text/x-card-index')) return
    e.preventDefault()
    dropzone.classList.add('hot')
  })
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('hot'))
  dropzone.addEventListener('drop', async (e) => {
    if (e.dataTransfer?.types.includes('text/x-card-index')) return
    e.preventDefault()
    dropzone.classList.remove('hot')
    if (!e.dataTransfer) return
    const { files, skipped } = await filesFromDataTransfer(e.dataTransfer)
    if (skipped > 0) {
      window.alert(
        `Có ${skipped} file trong thư mục không đọc được và đã bị bỏ qua. ` +
          'Hãy kiểm tra lại số ảnh trước khi xuất PDF.',
      )
    }
    await addFilesAsBatch(files, 'drop')
  })
  section.appendChild(dropzone)

  const { pairs, warnings, extraImages } = buildMapping(state.summary, state.images)
  for (const w of warnings) section.appendChild(note('warn', w))

  const extraIds = new Set(extraImages.map((x) => x.id))
  const grid = el('div', 'grid')
  state.images.forEach((entry, i) => {
    const pair = pairs[i]
    const info: CardInfo | null = pair
      ? { itemNo: pair.row.itemNo, numberNo: pair.row.numberNo, amountRaw: pair.row.amountRaw }
      : null
    grid.appendChild(renderCard(entry, i, extraIds.has(entry.id), info))
  })
  if (state.images.length === 0) {
    grid.appendChild(note('warn', 'Chưa có ảnh nào.'))
  }
  section.appendChild(grid)

  return section
}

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

function renderExportControls(): HTMLButtonElement {
  const { pairs } = buildMapping(state.summary, state.images)

  const exportBtn = iconButton('download', 'Xuất PDF', 'btn btn--primary btn--lg')
  exportBtn.disabled = pairs.length === 0
  exportBtn.onclick = async () => {
    flushPendingReparse()
    exportBtn.disabled = true
    const originalLabel = exportBtn.querySelector('span')
    if (originalLabel) originalLabel.textContent = 'Đang dựng PDF...'
    try {
      const fresh = buildMapping(state.summary, state.images)
      const { blob, failed } = await buildPdf(fresh.pairs)
      downloadBlob(blob, `${sanitiseFileName(state.pdfFileName)}.pdf`)
      if (failed.length > 0) {
        // The PDF is still worth keeping; the user only needs to know which
        // pages to redo, and the file name is the only handle they have.
        const list = failed.map((f) => `Item #${f.itemNo} (${f.fileName})`).join(', ')
        window.alert(
          `PDF đã xuất nhưng ${failed.length} ảnh không đọc được, ` +
            `các trang đó ghi "Image unreadable": ${list}`,
        )
      }
    } catch (error) {
      window.alert('Xuất PDF thất bại: ' + (error instanceof Error ? error.message : String(error)))
    } finally {
      if (originalLabel) originalLabel.textContent = 'Xuất PDF'
      exportBtn.disabled = false
    }
  }

  return exportBtn
}

function renderSessionControls(): HTMLElement {
  const bar = el('div', 'topnav__group')

  const saveBtn = el('button', 'btn btn--ghost', 'Lưu phiên ra file')
  saveBtn.onclick = async () => {
    flushPendingReparse()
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
  const openBtn = el('button', 'btn btn--ghost', 'Mở phiên từ file')
  openBtn.onclick = () => openInput.click()

  const resetBtn = el('button', 'btn btn--ghost', 'Bắt đầu phiên mới')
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

export async function mountApp(root: HTMLElement, initial: AppState): Promise<void> {
  appRoot = root
  state = initial

  // A corrupt or unreadable record must not cost the user the whole page: a
  // throw here would skip render() and leave <div id="app"> empty, with no
  // reset button to reach. Fall back to an empty session instead.
  try {
    storageWorks = await probeStorage()
    if (storageWorks) {
      const restored = await loadState()
      if (restored && (restored.summary.length > 0 || restored.images.length > 0)) {
        state = restored
      }
    }
  } catch {
    storageWorks = false
    state = createEmptyState()
  }

  // The paste handler must stay synchronous so preventDefault() lands before
  // the browser acts, and imagesFromClipboard must be called un-awaited so the
  // event's DataTransfer is still alive when getAsFile() runs inside it.
  document.addEventListener('paste', (event) => {
    const data = event.clipboardData
    if (!data) return

    const hasImage = Array.from(data.items).some(
      (item) => item.kind === 'file' && item.type.startsWith('image/'),
    )
    const inTextarea = (event.target as HTMLElement | null)?.tagName === 'TEXTAREA'
    if (!shouldTakeClipboardImage(hasImage, inTextarea, data.getData('text/plain'))) return

    event.preventDefault()

    void imagesFromClipboard(data).then((entries) => {
      if (entries.length === 0) return
      let next = state.images
      for (const entry of entries) next = appendOne(next, entry)
      setImages(next)
    })
  })

  // Chrome navigates to a dropped file by default. Anywhere that is not a real
  // drop target must eat the event, or a near-miss throws the session away.
  document.addEventListener('dragover', (event) => event.preventDefault())
  document.addEventListener('drop', (event) => event.preventDefault())

  window.addEventListener('beforeunload', (event) => {
    if (!hasUnsavedWork()) return
    event.preventDefault()
    event.returnValue = ''
  })

  render()
}
