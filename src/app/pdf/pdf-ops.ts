import { PDFDocument } from 'pdf-lib'

export type LoadedPdf = {
  id: string
  name: string
  bytes: Uint8Array
  pageCount: number
}

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'pdf-' + Math.random().toString(36).slice(2)
}

/** Throws with a Vietnamese message the UI can show directly. */
export async function loadPdf(file: File): Promise<LoadedPdf> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let doc
  try {
    doc = await PDFDocument.load(bytes)
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error)
    if (/encrypt/i.test(text)) {
      throw new Error('File có mật khẩu, không đọc được.')
    }
    throw new Error('Không đọc được file này — có thể không phải PDF hoặc đã hỏng.')
  }
  return { id: newId(), name: file.name, bytes, pageCount: doc.getPageCount() }
}

/**
 * `dropPages` is 1-based and numbered against the merged document, which is the
 * numbering the user sees in the file list.
 */
export async function mergeAndDrop(
  files: readonly LoadedPdf[],
  dropPages: readonly number[],
): Promise<Blob> {
  const drop = new Set(dropPages)
  const out = await PDFDocument.create()

  let pageNumber = 1
  for (const file of files) {
    const source = await PDFDocument.load(file.bytes)
    const indices = source.getPageIndices()
    const keep = indices.filter(() => !drop.has(pageNumber++))
    if (keep.length === 0) continue
    const copied = await out.copyPages(source, keep)
    for (const page of copied) out.addPage(page)
  }

  if (out.getPageCount() === 0) {
    throw new Error('Không còn trang nào — một file PDF rỗng sẽ không mở được.')
  }

  const bytes = await out.save()
  return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' })
}
