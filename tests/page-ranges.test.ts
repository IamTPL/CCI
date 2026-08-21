import { describe, it, expect } from 'vitest'
import { parsePageRanges } from '../src/core/page-ranges'

describe('parsePageRanges', () => {
  it('expands a mix of singles and ranges', () => {
    expect(parsePageRanges('1-3, 7, 10-12', 20)).toEqual({
      pages: [1, 2, 3, 7, 10, 11, 12],
      error: null,
    })
  })

  it('treats an empty string as selecting nothing', () => {
    expect(parsePageRanges('', 20)).toEqual({ pages: [], error: null })
    expect(parsePageRanges('   ', 20)).toEqual({ pages: [], error: null })
  })

  it('sorts and de-duplicates', () => {
    expect(parsePageRanges('3, 1, 2, 2', 20).pages).toEqual([1, 2, 3])
  })

  it('accepts an en dash, which Word substitutes for a typed hyphen', () => {
    expect(parsePageRanges('2–4', 20).pages).toEqual([2, 3, 4])
  })

  it('tolerates spaces around separators', () => {
    expect(parsePageRanges('  1 - 3 ,   7  ', 20).pages).toEqual([1, 2, 3, 7])
  })

  it('accepts a range whose ends are equal', () => {
    expect(parsePageRanges('5-5', 20).pages).toEqual([5])
  })

  it('ignores empty segments between commas', () => {
    expect(parsePageRanges('1,,3', 20).pages).toEqual([1, 3])
  })

  it('rejects page zero', () => {
    const r = parsePageRanges('0', 20)
    expect(r.pages).toEqual([])
    expect(r.error).toContain('1')
  })

  it('rejects a page past the end of the document', () => {
    const r = parsePageRanges('21', 20)
    expect(r.pages).toEqual([])
    expect(r.error).toContain('20')
  })

  it('rejects a page past the end inside a range', () => {
    expect(parsePageRanges('18-25', 20).error).not.toBeNull()
  })

  it('rejects a reversed range', () => {
    const r = parsePageRanges('7-3', 20)
    expect(r.pages).toEqual([])
    expect(r.error).toContain('7-3')
  })

  it('rejects text that is not a number', () => {
    const r = parsePageRanges('abc', 20)
    expect(r.pages).toEqual([])
    expect(r.error).toContain('abc')
  })

  it('rejects a malformed range', () => {
    expect(parsePageRanges('1-2-3', 20).error).not.toBeNull()
  })

  it('reports the first problem and returns no pages at all', () => {
    // Partial deletion from a partly-valid string would be worse than none.
    const r = parsePageRanges('1-3, abc, 9', 20)
    expect(r.pages).toEqual([])
    expect(r.error).not.toBeNull()
  })

  it('handles a single page document', () => {
    expect(parsePageRanges('1', 1).pages).toEqual([1])
    expect(parsePageRanges('2', 1).error).not.toBeNull()
  })
})
