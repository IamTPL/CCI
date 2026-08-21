import { loadPdf, mergeAndDrop, type LoadedPdf } from './pdf-ops'
import { parsePageRanges, type PageRangeResult } from '../../core/page-ranges'
import { sanitiseFileName } from '../../core/file-name'
import { el, icon, iconButton, banner } from '../dom'

// Module-level state, so it survives switching tabs away from this view and
// back — the shell tears down and rebuilds the container on every tab switch.
let files: LoadedPdf[] = []
let dropInput = ''
let outputName = 'merged'
let loadErrors: string[] = []
let viewRoot: HTMLElement | null = null

function rerender(): void {
  if (viewRoot) renderPdfView(viewRoot)
}

function totalPageCount(list: readonly LoadedPdf[]): number {
  return list.reduce((sum, file) => sum + file.pageCount, 0)
}

/**
 * A file is only worth keeping disabled-merge-wise if there are files, the
 * range parses cleanly, and it does not drop every page — an empty result PDF
 * would not open (see `mergeAndDrop`).
 */
function computeMergeDisabled(result: PageRangeResult, totalPages: number): boolean {
  if (files.length === 0 || result.error) return true
  return totalPages - result.pages.length === 0
}

async function addFiles(newFiles: readonly File[]): Promise<void> {
  if (newFiles.length === 0) return
  const loaded: LoadedPdf[] = []
  const errors: string[] = []
  for (const file of newFiles) {
    try {
      loaded.push(await loadPdf(file))
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      errors.push(`${file.name}: ${message}`)
    }
  }
  files = [...files, ...loaded]
  // Report only this batch's failures — stale errors from an earlier add no
  // longer describe anything the user is looking at.
  loadErrors = errors
  rerender()
}

function removeFile(id: string): void {
  files = files.filter((file) => file.id !== id)
  rerender()
}

// Same download approach as the check page (src/app/ui.ts `downloadBlob`):
// duplicated here, not imported, because ui.ts must stay untouched.
function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

async function handleMerge(mergeBtn: HTMLButtonElement, statusBox: HTMLElement): Promise<void> {
  const totalPages = totalPageCount(files)
  const result = parsePageRanges(dropInput, totalPages)
  if (computeMergeDisabled(result, totalPages)) return

  statusBox.replaceChildren()
  mergeBtn.disabled = true
  const label = mergeBtn.querySelector('span')
  const originalLabel = label?.textContent ?? ''
  if (label) label.textContent = 'Đang trộn...'

  try {
    const blob = await mergeAndDrop(files, result.pages)
    downloadBlob(blob, `${sanitiseFileName(outputName)}.pdf`)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    statusBox.appendChild(banner('warning', message))
  } finally {
    if (label) label.textContent = originalLabel
    const freshTotal = totalPageCount(files)
    mergeBtn.disabled = computeMergeDisabled(parsePageRanges(dropInput, freshTotal), freshTotal)
  }
}

function renderFileRow(file: LoadedPdf, first: number, last: number): HTMLElement {
  const row = el('div', 'pdf-file')

  const body = el('div', 'pdf-file__body')
  const name = el('span', 'pdf-file__name', file.name)
  name.title = file.name
  body.appendChild(name)
  body.appendChild(el('span', 'pdf-file__meta', `${file.pageCount} trang · ${first}–${last}`))
  row.appendChild(body)

  const removeBtn = el('button', 'btn btn--icon btn--sm')
  removeBtn.type = 'button'
  removeBtn.title = 'Xoá'
  removeBtn.setAttribute('aria-label', 'Xoá')
  removeBtn.appendChild(icon('close'))
  removeBtn.onclick = () => removeFile(file.id)
  row.appendChild(removeBtn)

  return row
}

function renderSideNav(mergeBtn: HTMLButtonElement, mergeStatusBox: HTMLElement): HTMLElement {
  const pane = el('aside', 'sidenav')
  const body = el('div', 'sidenav__body')

  const head = el('div', 'section-head')
  head.appendChild(el('h2', 'heading-4', 'File đã nạp'))
  head.appendChild(el('span', 'badge badge--neutral', `${files.length} file`))
  body.appendChild(head)

  if (files.length === 0) {
    body.appendChild(el('p', 'supporting', 'Chưa nạp file PDF nào.'))
  } else {
    let first = 1
    for (const file of files) {
      const last = first + file.pageCount - 1
      body.appendChild(renderFileRow(file, first, last))
      first = last + 1
    }
    body.appendChild(el('p', 'supporting', `Tổng ${totalPageCount(files)} trang`))
  }

  pane.appendChild(body)

  const foot = el('div', 'sidenav__foot')

  const nameWrap = el('div', 'input')
  const nameField = el('input')
  nameField.type = 'text'
  nameField.value = outputName
  nameField.oninput = () => {
    // Deliberately not calling rerender() here: nothing else on screen depends
    // on the output name, so updating the module variable in place is enough
    // and there is no caret/focus to preserve because the field never rebuilds.
    outputName = nameField.value
  }
  nameWrap.appendChild(nameField)
  foot.appendChild(nameWrap)

  foot.appendChild(mergeStatusBox)
  foot.appendChild(mergeBtn)
  pane.appendChild(foot)

  return pane
}

function renderContent(mergeBtn: HTMLButtonElement): HTMLElement {
  const pane = el('main', 'content')

  const head = el('div', 'section-head')
  head.appendChild(el('h2', 'heading-4', 'Edit PDF'))
  pane.appendChild(head)

  for (const message of loadErrors) pane.appendChild(banner('warning', message))

  const fileInput = el('input')
  fileInput.type = 'file'
  fileInput.multiple = true
  fileInput.accept = 'application/pdf'
  fileInput.style.display = 'none'
  fileInput.onchange = () => {
    const picked = Array.from(fileInput.files ?? [])
    fileInput.value = ''
    void addFiles(picked)
  }

  const chooseBtn = iconButton('plus', 'Chọn file PDF', 'btn')
  chooseBtn.type = 'button'
  chooseBtn.onclick = () => fileInput.click()

  // A browser reload already clears this page's module-level state, so
  // Refresh here needs no persistence layer — it just does in-place what a
  // reload would do, without losing the tab or forcing a real navigation.
  const refreshBtn = iconButton('refresh', 'Refresh', 'btn btn--primary')
  refreshBtn.type = 'button'
  refreshBtn.onclick = () => {
    if (files.length > 0 && !window.confirm('Xoá toàn bộ file PDF đã nạp?')) return
    files = []
    dropInput = ''
    loadErrors = []
    rerender()
  }

  const bar = el('div', 'toolbar')
  bar.append(chooseBtn, refreshBtn, fileInput)
  pane.appendChild(bar)

  const dropzone = el('div', 'dropzone')
  dropzone.appendChild(icon('upload'))
  dropzone.appendChild(el('span', undefined, 'Kéo-thả file PDF vào đây'))
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault()
    dropzone.classList.add('hot')
  })
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('hot'))
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault()
    dropzone.classList.remove('hot')
    void addFiles(Array.from(e.dataTransfer?.files ?? []))
  })
  pane.appendChild(dropzone)

  if (files.length === 0) {
    pane.appendChild(el('p', 'empty', 'Chưa có file PDF nào — thêm ít nhất một file để bắt đầu.'))
    mergeBtn.disabled = true
    return pane
  }

  const totalPages = totalPageCount(files)

  const dropField = el('input')
  dropField.type = 'text'
  dropField.id = 'pdf-drop-input'
  dropField.placeholder = 'ví dụ 2, 5-7'
  dropField.value = dropInput

  const dropLabel = el('label', 'supporting', 'Xoá trang')
  dropLabel.htmlFor = dropField.id
  pane.appendChild(dropLabel)

  const dropWrap = el('div', 'input')
  dropWrap.appendChild(dropField)
  pane.appendChild(dropWrap)

  const status = el('div')
  pane.appendChild(status)

  const updateStatus = (): void => {
    const result = parsePageRanges(dropField.value, totalPages)
    status.replaceChildren()
    if (result.error) {
      status.appendChild(banner('warning', result.error))
    } else {
      const kept = totalPages - result.pages.length
      status.appendChild(el('p', 'supporting', `Giữ lại ${kept} / ${totalPages} trang`))
    }
    mergeBtn.disabled = computeMergeDisabled(result, totalPages)
  }

  // Typing here must not lose focus or caret. A full rerender() would rebuild
  // every row and both panes, so instead only the status line and the merge
  // button's disabled state are touched — the input element itself is never
  // replaced, so there is no caret to restore in the first place.
  dropField.oninput = () => {
    dropInput = dropField.value
    updateStatus()
  }

  updateStatus()

  return pane
}

export function renderPdfView(container: HTMLElement): void {
  viewRoot = container
  container.replaceChildren()

  const mergeBtn = iconButton('download', 'Trộn và tải về', 'btn btn--primary btn--lg')
  const mergeStatusBox = el('div')
  mergeBtn.type = 'button'
  mergeBtn.onclick = () => {
    void handleMerge(mergeBtn, mergeStatusBox)
  }

  const workspace = el('div', 'workspace')
  workspace.appendChild(renderSideNav(mergeBtn, mergeStatusBox))
  workspace.appendChild(renderContent(mergeBtn))
  container.appendChild(workspace)
}
