import { describe, it, expect } from 'vitest'
import { buildMapping } from '../src/core/mapping'
import type { CheckImage, ImageEntry, SummaryRow } from '../src/core/types'

const row = (itemNo: string, numberNo: string, amount: number): SummaryRow => ({
  itemNo,
  numberNo,
  amount,
  amountRaw: String(amount),
  isCash: numberNo.trim().toLowerCase() === 'cash',
})

const img = (id: string): ImageEntry => ({
  kind: 'image',
  id,
  blob: new Blob(['x']),
  fileName: id + '.png',
  lastModified: null,
  source: 'folder',
  width: 800,
  height: 400,
})

const gap = (id: string): CheckImage => ({ kind: 'gap', id })

const SPEC_SUMMARY: SummaryRow[] = [
  row('1', 'Cash', 15400),
  row('2', 'Cash', 15400),
  row('3', '102', 12740.56),
  row('4', '103', 7623.63),
  row('5', '104', 6389.97),
  row('6', '105', 5202.2),
  row('7', '106', 4770.64),
]

describe('buildMapping', () => {
  it('skips Cash rows and pairs images with the remaining rows in order', () => {
    const images = [img('i1'), img('i2'), img('i3'), img('i4'), img('i5')]
    const { pairs, extraImages, warnings } = buildMapping(SPEC_SUMMARY, images)

    expect(pairs).toHaveLength(5)
    expect(pairs.map((p) => p.row.itemNo)).toEqual(['3', '4', '5', '6', '7'])
    expect(pairs.map((p) => p.image?.id)).toEqual(['i1', 'i2', 'i3', 'i4', 'i5'])
    expect(extraImages).toHaveLength(0)
    expect(warnings).toHaveLength(0)
  })

  it('reports how many images are missing and leaves those pairs null', () => {
    const { pairs, warnings } = buildMapping(SPEC_SUMMARY, [img('i1'), img('i2')])
    expect(pairs).toHaveLength(5)
    expect(pairs[2]?.image).toBeNull()
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('5')
    expect(warnings[0]).toContain('2')
  })

  it('reports surplus images and lists them in extraImages', () => {
    const images = [img('i1'), img('i2'), img('i3'), img('i4'), img('i5'), img('x1'), img('x2')]
    const { pairs, extraImages, warnings } = buildMapping(SPEC_SUMMARY, images)
    expect(pairs).toHaveLength(5)
    expect(extraImages.map((x) => x.id)).toEqual(['x1', 'x2'])
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('2')
  })

  it('treats a gap as an occupied slot that still counts as missing an image', () => {
    const images = [img('i1'), gap('g1'), img('i3'), img('i4'), img('i5')]
    const { pairs, warnings } = buildMapping(SPEC_SUMMARY, images)
    expect(pairs[1]?.image?.kind).toBe('gap')
    expect(pairs[1]?.row.itemNo).toBe('4')
    expect(pairs[2]?.image?.id).toBe('i3')
    expect(warnings.some((w) => w.includes('ô trống'))).toBe(true)
  })

  it('returns no pairs when every row is Cash', () => {
    const { pairs, warnings } = buildMapping([row('1', 'Cash', 10)], [])
    expect(pairs).toHaveLength(0)
    expect(warnings).toHaveLength(0)
  })

  it('returns no pairs and no warnings for an empty summary', () => {
    expect(buildMapping([], [])).toEqual({ pairs: [], extraImages: [], warnings: [] })
  })

  it('reports surplus when there is no summary but images exist', () => {
    const { extraImages, warnings } = buildMapping([], [img('i1')])
    expect(extraImages).toHaveLength(1)
    expect(warnings).toHaveLength(1)
  })
})
