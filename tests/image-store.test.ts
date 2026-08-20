import { describe, it, expect } from 'vitest'
import { appendBatch, appendOne, insertGap, removeById, moveEntry } from '../src/core/image-store'
import type { CheckImage, ImageEntry, ImageSource } from '../src/core/types'

const img = (id: string, source: ImageSource = 'folder'): ImageEntry => ({
  kind: 'image',
  id,
  blob: new Blob(['x']),
  fileName: id + '.png',
  lastModified: null,
  source,
  width: 800,
  height: 400,
})

const ids = (list: readonly CheckImage[]): string[] => list.map((x) => x.id)

describe('append operations', () => {
  it('appends a batch to the end', () => {
    const start = [img('a'), img('b')]
    expect(ids(appendBatch(start, [img('c'), img('d')]))).toEqual(['a', 'b', 'c', 'd'])
  })

  it('appends a single entry to the end', () => {
    expect(ids(appendOne([img('a')], img('b')))).toEqual(['a', 'b'])
  })

  it('does not mutate the input list', () => {
    const start = [img('a')]
    appendOne(start, img('b'))
    expect(ids(start)).toEqual(['a'])
  })

  it('reproduces the acceptance scenario: folder 3, paste 2, folder 2', () => {
    let list: CheckImage[] = []
    list = appendBatch(list, [img('f1'), img('f2'), img('f3')])
    list = appendOne(list, img('p1', 'paste'))
    list = appendOne(list, img('p2', 'paste'))
    list = appendBatch(list, [img('g1'), img('g2')])
    expect(ids(list)).toEqual(['f1', 'f2', 'f3', 'p1', 'p2', 'g1', 'g2'])
    expect(list).toHaveLength(7)
  })

  it('keeps an empty batch a no-op', () => {
    expect(ids(appendBatch([img('a')], []))).toEqual(['a'])
  })
})

describe('insertGap', () => {
  it('inserts a gap at the given index and shifts the rest down', () => {
    const list = insertGap([img('a'), img('b')], 1, 'g')
    expect(ids(list)).toEqual(['a', 'g', 'b'])
    expect(list[1]?.kind).toBe('gap')
  })

  it('appends when the index equals the list length', () => {
    expect(ids(insertGap([img('a')], 1, 'g'))).toEqual(['a', 'g'])
  })

  it('clamps an out-of-range index to the end', () => {
    expect(ids(insertGap([img('a')], 99, 'g'))).toEqual(['a', 'g'])
  })
})

describe('removeById', () => {
  it('removes the matching entry', () => {
    expect(ids(removeById([img('a'), img('b'), img('c')], 'b'))).toEqual(['a', 'c'])
  })

  it('is a no-op when the id is absent', () => {
    expect(ids(removeById([img('a')], 'zzz'))).toEqual(['a'])
  })
})

describe('moveEntry', () => {
  it('moves an entry forward', () => {
    expect(ids(moveEntry([img('a'), img('b'), img('c')], 0, 2))).toEqual(['b', 'c', 'a'])
  })

  it('moves an entry backward', () => {
    expect(ids(moveEntry([img('a'), img('b'), img('c')], 2, 0))).toEqual(['c', 'a', 'b'])
  })

  it('is a no-op when indices are equal', () => {
    expect(ids(moveEntry([img('a'), img('b')], 1, 1))).toEqual(['a', 'b'])
  })

  it('is a no-op for out-of-range indices', () => {
    expect(ids(moveEntry([img('a'), img('b')], 5, 0))).toEqual(['a', 'b'])
    expect(ids(moveEntry([img('a'), img('b')], 0, 5))).toEqual(['a', 'b'])
  })
})
