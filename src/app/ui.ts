import type { AppState, CheckImage, ImageEntry, SortMode } from '../core/types'
import { parseSummary } from '../core/summary-parser'
import { appendBatch, appendOne, removeById, moveEntry } from '../core/image-store'
import { buildMapping } from '../core/mapping'
import { sortBatch } from '../core/sorting'
import { sanitiseFileName } from '../core/file-name'
import { shouldTakeClipboardImage } from '../core/clipboard-routing'
import { entriesFromFiles, imagesFromClipboard, filesFromDataTransfer } from './image-intake'
import { buildPdf } from './pdf-builder'
import { probeStorage, saveState, loadState, clearState } from './session'
import { el, icon, iconButton, banner } from './dom'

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
let slotRoot: HTMLElement | null = null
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
  const body = el('div', 'sidenav__body')

  const head = el('div', 'section-head')
  head.appendChild(el('h2', 'heading-4', 'Summary'))
  const rowCount = el('span', 'badge badge--neutral', `${state.summary.length} dòng`)
  head.appendChild(rowCount)
  body.appendChild(head)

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
  body.appendChild(inputWrap)

  body.appendChild(el('p', 'supporting', 'Dán đè để thay bảng khác.'))

  if (state.summary.length > 0) body.appendChild(renderSummaryTable())

  pane.appendChild(body)

  const foot = el('div', 'sidenav__foot')

  const nameLabel = el('label', 'supporting', 'Tên file PDF')
  nameLabel.htmlFor = 'pdf-filename-input'
  foot.appendChild(nameLabel)

  const nameWrap = el('div', 'input')
  const nameInput = el('input')
  nameInput.type = 'text'
  nameInput.id = 'pdf-filename-input'
  nameInput.placeholder = 'Checks_20260821'
  nameInput.value = state.pdfFileName
  nameInput.oninput = () => {
    state = { ...state, pdfFileName: nameInput.value }
    scheduleSave()
  }
  nameWrap.appendChild(nameInput)
  foot.appendChild(nameWrap)

  foot.appendChild(
    el('p', 'supporting', `Sẽ lưu thành ${sanitiseFileName(state.pdfFileName)}.pdf`),
  )

  foot.appendChild(renderExportControls())
  pane.appendChild(foot)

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

    const head = el('div', 'dlg__head')
    head.appendChild(
      el('h2', 'dlg__title', `Xác nhận ${entries.length} ảnh từ "${folderLabel}"`),
    )
    dialog.appendChild(head)

    const body = el('div', 'dlg__body dlg__body--list')
    body.appendChild(
      el(
        'p',
        undefined,
        'Kiểm tra thứ tự dưới đây. Các ảnh sẽ được nối vào cuối danh sách hiện tại.',
      ),
    )

    const sortBar = el('div', 'toolbar')
    const sortLabel = el('label', 'field', 'Sắp xếp theo: ')
    const sortSelect = el('select', 'select')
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
    body.appendChild(sortBar)

    const list = el('ol')
    const fillList = (): void => {
      list.replaceChildren()
      for (const entry of ordered) list.appendChild(el('li', undefined, entry.fileName))
    }
    fillList()
    body.appendChild(list)

    dialog.appendChild(body)

    sortSelect.onchange = () => {
      mode = sortSelect.value as SortMode
      ordered = sortEntries(entries, mode)
      fillList()
    }

    const foot = el('div', 'dlg__foot')
    const cancel = el('button', 'btn', 'Huỷ')
    const ok = el('button', 'btn btn--primary', 'Thêm vào cuối danh sách')
    foot.append(cancel, ok)
    dialog.appendChild(foot)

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

async function addFilesAsBatch(
  files: File[],
  source: 'folder' | 'files' | 'drop',
  dropDiagnostic?: readonly string[],
): Promise<void> {
  const entries = await entriesFromFiles(files, source, state.folderSortMode)
  if (entries.length === 0) {
    if (source === 'drop') {
      // A silent "no images" here is exactly the bug report: something was
      // dropped and nothing happened. Name what the drop actually carried so
      // the user can paste it back and the cause is obvious immediately.
      const items = dropDiagnostic ?? []
      const detail = items.length > 0 ? items.join(', ') : '(không có item nào)'
      window.alert(
        `Không tìm thấy file ảnh nào trong nội dung kéo-thả. ` +
          `DataTransfer có ${items.length} item: ${detail}`,
      )
      return
    }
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

/**
 * The grid thumbnail is far too small to read the check number printed inside a
 * bank screenshot, and comparing that number against the mapped row is the only
 * way a user catches a mis-ordered import. This is that comparison.
 */
function openImageViewer(startIndex: number): void {
  let index = startIndex
  const dialog = el('dialog')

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
      // lifetime, so minting a second object URL here would leak.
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

function renderCard(
  entry: CheckImage,
  index: number,
  isExtra: boolean,
  info: CardInfo | null,
): HTMLElement {
  const card = el(
    'div',
    'card' + (isExtra ? ' is-extra' : '') + (entry.kind === 'gap' ? ' is-gap' : ''),
  )
  card.draggable = true
  card.tabIndex = 0
  card.dataset['index'] = String(index)

  const frame = el('div', 'card__frame')
  if (entry.kind === 'image') {
    const img = el('img')
    // Otherwise the <img> becomes the drag source instead of the card: the
    // ghost is the photo and the dataTransfer picks up a stray text/uri-list.
    img.draggable = false
    img.src = thumbUrl(entry)
    img.alt = entry.fileName
    img.title = entry.fileName
    frame.appendChild(img)
  } else {
    frame.textContent = 'Ô trống'
  }

  const del = el('button', 'card__del')
  del.title = 'Xoá'
  del.setAttribute('aria-label', 'Xoá')
  del.appendChild(icon('close'))
  del.onclick = (e) => {
    e.stopPropagation()
    setImages(removeById(state.images, entry.id))
  }
  frame.appendChild(del)
  card.appendChild(frame)

  const meta = el('div', 'card__meta')
  meta.appendChild(el('span', 'card__seq', String(index + 1).padStart(2, '0')))
  meta.appendChild(el('span', 'card__item', info ? `Item #${info.itemNo}` : 'Không dùng đến'))
  if (info) meta.appendChild(el('span', 'card__amt', info.amountRaw))
  card.appendChild(meta)

  const sub = el('div', 'card__sub')
  if (entry.kind === 'gap') {
    sub.appendChild(el('span', 'badge badge--warning', 'Chưa có ảnh'))
  } else if (info) {
    sub.appendChild(el('span', 'badge badge--blue', `Check #${info.numberNo}`))
  } else {
    sub.appendChild(el('span', 'badge badge--warning', 'Dư'))
  }
  card.appendChild(sub)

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

  card.addEventListener('click', () => openImageViewer(index))
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') openImageViewer(index)
  })
  card.tabIndex = 0

  return card
}

function renderContent(): HTMLElement {
  const pane = el('main', 'content')
  const { pairs, warnings, extraImages } = buildMapping(state.summary, state.images)

  const head = el('div', 'section-head')
  head.appendChild(el('h2', 'heading-4', 'Ảnh check'))
  head.appendChild(
    el('span', 'badge badge--blue', `${state.images.length} ảnh · ${pairs.length} cần ảnh`),
  )
  pane.appendChild(head)

  pane.appendChild(renderExportStatus())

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

  const folderBtn = iconButton('folder', 'Import folder', 'btn')
  folderBtn.onclick = () => folderInput.click()
  const fileBtn = iconButton('image', 'Import image', 'btn')
  fileBtn.onclick = () => fileInput.click()

  bar.append(folderBtn, fileBtn, folderInput, fileInput)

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
  bar.appendChild(sortLabel)

  pane.appendChild(bar)

  // The dashed strip is the visual affordance only; the actual drop target is
  // the whole pane below (see the pane-level listeners at the end of this
  // function) so a drop that lands off the thin strip is not swallowed
  // silently by the document-level preventDefault() guard in initCheckView.
  const dropzone = el('div', 'dropzone')
  dropzone.appendChild(icon('upload'))
  dropzone.appendChild(
    el('span', undefined,
      'Kéo-thả ảnh vào đây (folder thì bấm Import folder) · hoặc chụp bằng Win+Shift+S rồi bấm Ctrl+V'),
  )
  pane.appendChild(dropzone)

  for (const w of warnings) pane.appendChild(banner('warning', w))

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
    grid.appendChild(banner('warning', 'Chưa có ảnh nào.'))
  }
  pane.appendChild(grid)

  // The drop target is the whole pane, not just the dashed strip — a drop
  // anywhere in the right-hand side works, and the dashed strip stays purely
  // as the visual affordance for where to aim.
  pane.addEventListener('dragover', (e) => {
    // A card being reordered also fires dragover here; let the card's own
    // dragover/drop handle that instead of treating it as a file drop.
    if (e.dataTransfer?.types.includes('text/x-card-index')) return
    e.preventDefault()
    pane.classList.add('drag-hot')
  })
  pane.addEventListener('dragleave', () => pane.classList.remove('drag-hot'))
  pane.addEventListener('drop', async (e) => {
    if (e.dataTransfer?.types.includes('text/x-card-index')) return
    e.preventDefault()
    pane.classList.remove('drag-hot')
    if (!e.dataTransfer) return
    const dropDiagnostic = Array.from(e.dataTransfer.items).map(
      (item) => `${item.kind}/${item.type || '(không có type)'}`,
    )
    // Chrome refuses the Entries API on a file:// origin, so a dropped
    // directory throws instead of listing its contents. filesFromDataTransfer
    // already catches that internally, but nothing here should be allowed to
    // escape as an unhandled rejection, so the whole body is guarded too.
    try {
      const { files, skipped, directoryFailed } = await filesFromDataTransfer(e.dataTransfer)
      if (directoryFailed) {
        window.alert(
          'Không đọc được folder vừa kéo-thả: Chrome không cho phép trang đọc trực tiếp một ' +
            'folder khi công cụ đang mở thẳng từ file trên máy (không qua mạng) — đây là giới ' +
            'hạn của trình duyệt, không phải lỗi của công cụ. Hãy dùng nút Import folder ở phía ' +
            'trên để thêm cả folder.',
        )
        if (files.length === 0) return
      }
      if (skipped > 0) {
        window.alert(
          `Có ${skipped} file trong thư mục không đọc được và đã bị bỏ qua. ` +
            'Hãy kiểm tra lại số ảnh trước khi xuất PDF.',
        )
      }
      await addFilesAsBatch(files, 'drop', dropDiagnostic)
    } catch (error) {
      window.alert(
        'Không đọc được nội dung vừa kéo-thả: ' +
          (error instanceof Error ? error.message : String(error)) +
          '. Hãy dùng nút Import folder hoặc Import image ở phía trên thay cho kéo-thả.',
      )
    }
  })

  return pane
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

  const resetBtn = iconButton('refresh', 'Refresh', 'btn btn--primary')
  resetBtn.onclick = async () => {
    if (hasUnsavedWork() && !window.confirm('Xoá toàn bộ Summary và ảnh hiện tại?')) return
    await clearState()
    releaseUnusedThumbs([])
    state = createEmptyState()
    render()
  }

  bar.append(resetBtn)
  return bar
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

/** Runs once for the life of the app. Attaching the paste listener twice would
 *  add every pasted screenshot twice. */
export async function initCheckView(): Promise<void> {
  state = createEmptyState()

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
}

export function renderCheckView(container: HTMLElement): void {
  appRoot = container
  render()
}

export function renderCheckSlot(slot: HTMLElement): void {
  slotRoot = slot
  paintSlot()
}
