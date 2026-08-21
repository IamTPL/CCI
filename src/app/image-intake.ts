import type { ImageEntry, ImageSource, SortMode, SortableFile } from '../core/types'
import { sortBatch } from '../core/sorting'

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'id-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36)
}

function isImage(file: File): boolean {
  return file.type.startsWith('image/')
}

export function readImageMeta(blob: Blob): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve({ width: img.naturalWidth, height: img.naturalHeight })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve({ width: 0, height: 0 })
    }
    img.src = url
  })
}

type FileWithPath = File & { webkitRelativePath?: string }

function toSortable(file: File): SortableFile & { file: File } {
  const rel = (file as FileWithPath).webkitRelativePath
  return {
    name: file.name,
    relativePath: rel && rel !== '' ? rel : undefined,
    lastModified: Number.isFinite(file.lastModified) ? file.lastModified : null,
    file,
  }
}

export async function entriesFromFiles(
  files: readonly File[],
  source: ImageSource,
  mode: SortMode,
): Promise<ImageEntry[]> {
  const sortable = files.filter(isImage).map(toSortable)
  const ordered = sortBatch(sortable, mode)

  const entries: ImageEntry[] = []
  for (const item of ordered) {
    const meta = await readImageMeta(item.file)
    entries.push({
      kind: 'image',
      id: newId(),
      blob: item.file,
      fileName: item.relativePath ?? item.name,
      lastModified: item.lastModified,
      source,
      width: meta.width,
      height: meta.height,
    })
  }
  return entries
}

export async function imagesFromClipboard(data: DataTransfer | null): Promise<ImageEntry[]> {
  if (!data) return []

  const files: File[] = []
  for (const item of Array.from(data.items)) {
    if (item.kind !== 'file' || !item.type.startsWith('image/')) continue
    const file = item.getAsFile()
    if (file) files.push(file)
  }
  if (files.length === 0) return []

  // A Win+Shift+S capture arrives as a single unnamed image; copying several
  // files from Explorer arrives as many, so sort those by name.
  const entries = await entriesFromFiles(files, 'paste', 'name')
  const stamp = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  return entries.map((e, i) => ({
    ...e,
    fileName: e.blob instanceof File && e.blob.name !== '' && e.blob.name !== 'image.png'
      ? e.fileName
      : `Ảnh dán ${stamp}${entries.length > 1 ? ` (${i + 1})` : ''}`,
  }))
}

function readAllEntries(reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> {
  // readEntries returns at most 100 items per call, so keep reading until empty.
  return new Promise((resolve, reject) => {
    const all: FileSystemEntry[] = []
    const pump = (): void => {
      reader.readEntries((batch) => {
        if (batch.length === 0) {
          resolve(all)
          return
        }
        all.push(...batch)
        pump()
      }, reject)
    }
    pump()
  })
}

/** `directoryFailed` covers a dropped folder Chrome refuses to read via the
 *  Entries API — currently every folder drop on a `file://` origin. */
type WalkResult = { files: File[]; skipped: number; directoryFailed: boolean }

async function walkEntry(entry: FileSystemEntry, out: WalkResult): Promise<void> {
  if (entry.isFile) {
    const fileEntry = entry as FileSystemFileEntry
    const file = await new Promise<File | null>((resolve) => {
      fileEntry.file((f) => resolve(f), () => resolve(null))
    })
    if (!file) {
      // The OS refused to hand the browser this file. Dropping it silently
      // would shorten the batch and shift every later pairing, so count it.
      out.skipped++
      return
    }
    // fullPath looks like "/Bank Checks/check (1).png"; strip the leading slash
    // so sorting sees the same shape webkitRelativePath produces.
    Object.defineProperty(file, 'webkitRelativePath', {
      value: entry.fullPath.replace(/^\//, ''),
      configurable: true,
    })
    out.files.push(file)
    return
  }
  if (entry.isDirectory) {
    const dirEntry = entry as FileSystemDirectoryEntry
    let children: FileSystemEntry[]
    try {
      children = await readAllEntries(dirEntry.createReader())
    } catch {
      // Chrome refuses the Entries API on a file:// origin, so reading a
      // dropped directory throws instead of listing its contents. Record it
      // here rather than letting the rejection escape, so a directory that
      // fails does not also cost the files dropped alongside it.
      out.directoryFailed = true
      return
    }
    for (const child of children) await walkEntry(child, out)
  }
}

/** `skipped` counts files the OS would not let the browser open, so the caller
 *  can warn instead of letting the batch quietly come up short.
 *  `directoryFailed` means a dropped folder could not be read at all — see
 *  `walkEntry`. */
export async function filesFromDataTransfer(data: DataTransfer): Promise<WalkResult> {
  // Capture this before any await: the DataTransfer's file list goes stale
  // once the drop handler yields.
  const plainFiles = Array.from(data.files)

  const entries: FileSystemEntry[] = []
  for (const item of Array.from(data.items)) {
    if (item.kind !== 'file') continue
    const entry = item.webkitGetAsEntry?.()
    if (entry) entries.push(entry)
  }

  if (entries.length === 0) {
    return { files: plainFiles, skipped: 0, directoryFailed: false }
  }

  const out: WalkResult = { files: [], skipped: 0, directoryFailed: false }
  for (const entry of entries) {
    try {
      await walkEntry(entry, out)
    } catch {
      // Belt and suspenders: walkEntry already catches a failed directory
      // read internally, but nothing here should be allowed to reject and
      // turn a drop into an unhandled rejection.
      if (entry.isDirectory) out.directoryFailed = true
      else out.skipped++
    }
  }

  // On file:// every entry read fails, but the plain file list is still
  // populated for dropped files. Prefer it over reporting nothing at all.
  if (out.files.length === 0 && plainFiles.length > 0) {
    return { files: plainFiles, skipped: 0, directoryFailed: out.directoryFailed }
  }
  return out
}
