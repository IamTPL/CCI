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
