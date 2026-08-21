import { describe, it, expect } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { mergeAndDrop, type LoadedPdf } from '../src/app/pdf/pdf-ops'

/** Page n gets width n*10, so the merged document's page widths spell out
 *  exactly which source pages survived and in what order. */
async function makePdf(widths: number[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  for (const w of widths) doc.addPage([w, 100])
  return doc.save()
}

async function widthsOf(blob: Blob): Promise<number[]> {
  const doc = await PDFDocument.load(new Uint8Array(await blob.arrayBuffer()))
  return doc.getPages().map((p) => Math.round(p.getWidth()))
}

async function makeLoadedPdf(name: string, widths: number[]): Promise<LoadedPdf> {
  return {
    id: name,
    name,
    bytes: await makePdf(widths),
    pageCount: widths.length,
  }
}

describe('mergeAndDrop', () => {
  it('merges two files with no drops in file order', async () => {
    const a = await makeLoadedPdf('a.pdf', [10, 20, 30, 40]) // merged pages 1-4
    const b = await makeLoadedPdf('b.pdf', [50, 60, 70]) // merged pages 5-7

    const result = await mergeAndDrop([a, b], [])

    expect(await widthsOf(result)).toEqual([10, 20, 30, 40, 50, 60, 70])
  })

  it('drops a page in the middle of the first file without disturbing the second', async () => {
    const a = await makeLoadedPdf('a.pdf', [10, 20, 30, 40]) // pages 1-4
    const b = await makeLoadedPdf('b.pdf', [50, 60, 70]) // pages 5-7

    // drop page 2 (width 20)
    const result = await mergeAndDrop([a, b], [2])

    expect(await widthsOf(result)).toEqual([10, 30, 40, 50, 60, 70])
  })

  it('drops a page in the second file — the case a broken page counter gets wrong', async () => {
    const a = await makeLoadedPdf('a.pdf', [10, 20, 30, 40]) // pages 1-4
    const b = await makeLoadedPdf('b.pdf', [50, 60, 70]) // pages 5-7

    // drop page 6 (width 60), the second page of file b
    const result = await mergeAndDrop([a, b], [6])

    expect(await widthsOf(result)).toEqual([10, 20, 30, 40, 50, 70])
  })

  it('drops pages spanning both files: last page of file one and first of file two', async () => {
    const a = await makeLoadedPdf('a.pdf', [10, 20, 30, 40]) // pages 1-4
    const b = await makeLoadedPdf('b.pdf', [50, 60, 70]) // pages 5-7

    // drop page 4 (last of a) and page 5 (first of b)
    const result = await mergeAndDrop([a, b], [4, 5])

    expect(await widthsOf(result)).toEqual([10, 20, 30, 60, 70])
  })

  it('drops every page of one file entirely, leaving the other intact', async () => {
    const a = await makeLoadedPdf('a.pdf', [10, 20, 30, 40]) // pages 1-4
    const b = await makeLoadedPdf('b.pdf', [50, 60, 70]) // pages 5-7

    const result = await mergeAndDrop([a, b], [1, 2, 3, 4])

    expect(await widthsOf(result)).toEqual([50, 60, 70])
  })

  it('drops nothing when dropPages is empty, even with three files', async () => {
    const a = await makeLoadedPdf('a.pdf', [10, 20])
    const b = await makeLoadedPdf('b.pdf', [30])
    const c = await makeLoadedPdf('c.pdf', [40, 50])

    const result = await mergeAndDrop([a, b, c], [])

    expect(await widthsOf(result)).toEqual([10, 20, 30, 40, 50])
  })

  it('rejects with the Vietnamese empty-PDF message when every page of every file is dropped', async () => {
    const a = await makeLoadedPdf('a.pdf', [10, 20])
    const b = await makeLoadedPdf('b.pdf', [30])

    await expect(mergeAndDrop([a, b], [1, 2, 3])).rejects.toThrow(
      'Không còn trang nào — một file PDF rỗng sẽ không mở được.',
    )
  })

  it('handles a single file on its own with no drops', async () => {
    const a = await makeLoadedPdf('a.pdf', [10, 20, 30])

    const result = await mergeAndDrop([a], [])

    expect(await widthsOf(result)).toEqual([10, 20, 30])
  })

  it('handles a single file on its own with a drop', async () => {
    const a = await makeLoadedPdf('a.pdf', [10, 20, 30])

    const result = await mergeAndDrop([a], [2])

    expect(await widthsOf(result)).toEqual([10, 30])
  })

  it('ticks the page counter across three files, dropping one page from the middle file', async () => {
    const a = await makeLoadedPdf('a.pdf', [10, 20]) // pages 1-2
    const b = await makeLoadedPdf('b.pdf', [30, 40, 50]) // pages 3-5
    const c = await makeLoadedPdf('c.pdf', [60, 70]) // pages 6-7

    // drop page 4 (width 40), the middle page of the middle file
    const result = await mergeAndDrop([a, b, c], [4])

    expect(await widthsOf(result)).toEqual([10, 20, 30, 50, 60, 70])
  })

  it('drops the very first and very last page of the merged document', async () => {
    const a = await makeLoadedPdf('a.pdf', [10, 20, 30]) // pages 1-3
    const b = await makeLoadedPdf('b.pdf', [40, 50, 60]) // pages 4-6

    const result = await mergeAndDrop([a, b], [1, 6])

    expect(await widthsOf(result)).toEqual([20, 30, 40, 50])
  })

  it('ignores duplicate entries in dropPages', async () => {
    const a = await makeLoadedPdf('a.pdf', [10, 20, 30])

    const result = await mergeAndDrop([a], [2, 2, 2])

    expect(await widthsOf(result)).toEqual([10, 30])
  })
})
