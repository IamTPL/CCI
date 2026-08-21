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
