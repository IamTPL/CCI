import type { SortableFile, SortMode } from './types'

/**
 * numeric: true is what makes "check (2)" sort before "check (10)".
 * Without it the browser sorts character by character and produces 1, 10, 11, 2.
 */
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

function sortKey(file: SortableFile): string {
  return file.relativePath ?? file.name
}

export function compareByName(a: SortableFile, b: SortableFile): number {
  return collator.compare(sortKey(a), sortKey(b))
}

export function compareByDate(a: SortableFile, b: SortableFile): number {
  // Files with no timestamp sort last, then fall back to name for stability.
  if (a.lastModified === null && b.lastModified === null) return compareByName(a, b)
  if (a.lastModified === null) return 1
  if (b.lastModified === null) return -1
  if (a.lastModified !== b.lastModified) return a.lastModified - b.lastModified
  return compareByName(a, b)
}

export function sortBatch<T extends SortableFile>(files: readonly T[], mode: SortMode): T[] {
  return [...files].sort(mode === 'date' ? compareByDate : compareByName)
}
