import { describe, it, expect } from 'vitest'
import { sortBatch, compareByName } from '../src/core/sorting'
import type { SortableFile } from '../src/core/types'

const f = (name: string, lastModified: number | null = null, relativePath?: string): SortableFile => ({
  name,
  lastModified,
  relativePath,
})

describe('compareByName', () => {
  it('orders embedded numbers numerically, not alphabetically', () => {
    const input = [f('check (10).png'), f('check (2).png'), f('check (1).png')]
    const sorted = [...input].sort(compareByName).map((x) => x.name)
    expect(sorted).toEqual(['check (1).png', 'check (2).png', 'check (10).png'])
  })

  it('handles zero-padded and unpadded numbers in the same batch', () => {
    const input = [f('img9.png'), f('img10.png'), f('img007.png')]
    const sorted = [...input].sort(compareByName).map((x) => x.name)
    expect(sorted).toEqual(['img007.png', 'img9.png', 'img10.png'])
  })

  it('prefers relativePath over name when relativePath is present', () => {
    const input = [f('b.png', null, 'root/z/b.png'), f('a.png', null, 'root/a/a.png')]
    const sorted = [...input].sort(compareByName).map((x) => x.name)
    expect(sorted).toEqual(['a.png', 'b.png'])
  })
})

describe('sortBatch', () => {
  it('sorts by lastModified ascending in date mode', () => {
    const input = [f('c.png', 300), f('a.png', 100), f('b.png', 200)]
    expect(sortBatch(input, 'date').map((x) => x.name)).toEqual(['a.png', 'b.png', 'c.png'])
  })

  it('puts files with no lastModified last in date mode', () => {
    const input = [f('none.png', null), f('has.png', 100)]
    expect(sortBatch(input, 'date').map((x) => x.name)).toEqual(['has.png', 'none.png'])
  })

  it('does not mutate the input array', () => {
    const input = [f('b.png'), f('a.png')]
    const snapshot = input.map((x) => x.name)
    sortBatch(input, 'name')
    expect(input.map((x) => x.name)).toEqual(snapshot)
  })

  it('returns an empty array unchanged', () => {
    expect(sortBatch([], 'name')).toEqual([])
  })
})
