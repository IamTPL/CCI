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
