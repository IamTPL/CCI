import { jsPDF } from 'jspdf'
import type { MappedPair } from '../core/types'
import {
  LETTER_PORTRAIT,
  MAX_ENCODE_EDGE,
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
  const size = encodeSize(img.naturalWidth, img.naturalHeight, MAX_ENCODE_EDGE)

  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Không tạo được canvas context')

  // Bank screenshots may carry alpha; paint white so JPEG does not go black.
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, size.width, size.height)
  ctx.drawImage(img, 0, 0, size.width, size.height)

  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY)
  // Drop the backing store now; 33 pages of full-size canvases in a tight loop
  // is a lot of external memory the GC is slow to reclaim on its own.
  canvas.width = 0
  canvas.height = 0

  return { dataUrl, width: size.width, height: size.height }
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

export type PdfFailure = { itemNo: string; fileName: string }
export type PdfResult = { blob: Blob; failed: PdfFailure[] }

function drawPlaceholder(
  doc: jsPDF,
  geo: typeof LETTER_PORTRAIT,
  area: ReturnType<typeof imageArea>,
  text: string,
): void {
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(12)
  doc.setTextColor(150, 150, 150)
  doc.text(text, geo.pageWidth / 2, area.y + area.height / 2, { align: 'center' })
  doc.setTextColor(0, 0, 0)
}

/**
 * Resolves even when individual images fail to decode: a truncated PNG must not
 * throw away a multi-minute 33-page export. Those pages get a placeholder and
 * the caller is handed the list so it can tell the user which ones to redo.
 */
export async function buildPdf(pairs: readonly MappedPair[]): Promise<PdfResult> {
  const geo = LETTER_PORTRAIT
  const area = imageArea(geo)
  const doc = new jsPDF({ unit: 'pt', format: 'letter', orientation: 'portrait' })
  const failed: PdfFailure[] = []

  for (let i = 0; i < pairs.length; i++) {
    const pair = pairs[i]
    if (!pair) continue
    if (i > 0) doc.addPage()

    const headerBaseline = geo.margin + 14

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.setTextColor(0, 0, 0)
    const itemText = `Item #${asciiOnly(pair.row.itemNo)}`
    doc.text(itemText, geo.margin, headerBaseline)
    // itemNo comes straight from Excel and is free-form, so measure it in the
    // font it was just drawn in. 110 pt keeps the common case exactly where it
    // was; a long item number pushes the Check # column right instead of
    // colliding with it.
    const checkColumnX = geo.margin + Math.max(110, doc.getTextWidth(itemText) + 16)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(11)
    doc.text(`Check #${asciiOnly(pair.row.numberNo)}`, checkColumnX, headerBaseline)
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
      const image = pair.image
      try {
        const encoded = await encodeImageForPdf(image.blob)
        const rect = fitImage(encoded.width, encoded.height, area)
        doc.addImage(encoded.dataUrl, 'JPEG', rect.x, rect.y, rect.width, rect.height)
      } catch {
        failed.push({ itemNo: pair.row.itemNo, fileName: image.fileName })
        drawPlaceholder(doc, geo, area, 'Image unreadable')
      }
    } else {
      drawPlaceholder(doc, geo, area, 'No image')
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

  return { blob: doc.output('blob'), failed }
}
