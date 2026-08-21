import { el } from '../dom'

export function renderPdfView(container: HTMLElement): void {
  container.replaceChildren()
  container.appendChild(el('div', 'empty', 'Đang xây dựng.'))
}
