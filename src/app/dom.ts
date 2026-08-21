export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

export const SVG_NS = 'http://www.w3.org/2000/svg'

export type IconName =
  | 'folder'
  | 'image'
  | 'plus'
  | 'upload'
  | 'download'
  | 'check-circle'
  | 'alert'
  | 'close'
  | 'refresh'

export const ICON_PATHS: Record<IconName, readonly string[]> = {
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
  refresh: ['M13 8a5 5 0 1 1-1.46-3.54', 'M13.5 2v3h-3'],
}

/**
 * Icons are hand-drawn inline SVG. The page ships as a single file and may
 * never reach the network, so an icon font or sprite sheet is not an option,
 * and innerHTML is banned in this file — hence createElementNS.
 */
export function icon(name: IconName): SVGSVGElement {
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

export function iconButton(name: IconName, label: string, className?: string): HTMLButtonElement {
  const button = el('button', className)
  button.appendChild(icon(name))
  button.appendChild(el('span', undefined, label))
  return button
}

export function banner(kind: 'warning' | 'info', text: string): HTMLElement {
  const box = el('div', `banner banner--${kind}`)
  box.appendChild(icon(kind === 'warning' ? 'alert' : 'check-circle'))
  box.appendChild(el('span', undefined, text))
  return box
}
