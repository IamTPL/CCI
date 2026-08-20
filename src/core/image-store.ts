import type { CheckImage, ImageEntry } from './types'

export function appendBatch(images: readonly CheckImage[], batch: readonly ImageEntry[]): CheckImage[] {
  return [...images, ...batch]
}

export function appendOne(images: readonly CheckImage[], entry: ImageEntry): CheckImage[] {
  return [...images, entry]
}

export function insertGap(images: readonly CheckImage[], index: number, id: string): CheckImage[] {
  const at = Math.max(0, Math.min(index, images.length))
  const next = [...images]
  next.splice(at, 0, { kind: 'gap', id })
  return next
}

export function removeById(images: readonly CheckImage[], id: string): CheckImage[] {
  return images.filter((x) => x.id !== id)
}

export function moveEntry(images: readonly CheckImage[], fromIndex: number, toIndex: number): CheckImage[] {
  const inRange = (i: number): boolean => i >= 0 && i < images.length
  if (!inRange(fromIndex) || !inRange(toIndex) || fromIndex === toIndex) return [...images]

  const next = [...images]
  const [moved] = next.splice(fromIndex, 1)
  if (moved === undefined) return [...images]
  next.splice(toIndex, 0, moved)
  return next
}
