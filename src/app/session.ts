import type { AppState, CheckImage, ImageSource } from '../core/types'

const DB_NAME = 'check-pdf-tool'
const DB_VERSION = 1
const STORE = 'kv'
const STATE_KEY = 'app-state'
const SESSION_FORMAT = 1

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('indexedDB.open failed'))
  })
}

function runTx<T>(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const request = work(tx.objectStore(STORE))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'))
  })
}

/**
 * Storage behaviour on file:// origins is not guaranteed by any spec, so this
 * writes and reads back a real Blob rather than trusting feature detection.
 */
export async function probeStorage(): Promise<boolean> {
  if (typeof indexedDB === 'undefined') return false
  try {
    const db = await openDb()
    await runTx(db, 'readwrite', (s) => s.put(new Blob(['probe']), '__probe'))
    const value = await runTx<unknown>(db, 'readonly', (s) => s.get('__probe'))
    await runTx(db, 'readwrite', (s) => s.delete('__probe'))
    db.close()
    return value instanceof Blob && value.size === 5
  } catch {
    return false
  }
}

export async function saveState(state: AppState): Promise<void> {
  const db = await openDb()
  await runTx(db, 'readwrite', (s) => s.put(state, STATE_KEY))
  db.close()
}

export async function loadState(): Promise<AppState | null> {
  try {
    const db = await openDb()
    const value = await runTx<AppState | undefined>(db, 'readonly', (s) => s.get(STATE_KEY))
    db.close()
    return value ?? null
  } catch {
    return null
  }
}

export async function clearState(): Promise<void> {
  try {
    const db = await openDb()
    await runTx(db, 'readwrite', (s) => s.delete(STATE_KEY))
    db.close()
  } catch {
    // Nothing to clear.
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('Không đọc được ảnh'))
    reader.readAsDataURL(blob)
  })
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const [meta, base64] = dataUrl.split(',')
  const mime = /:(.*?);/.exec(meta ?? '')?.[1] ?? 'image/png'
  const binary = atob(base64 ?? '')
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

type SerialisedImage =
  | { kind: 'gap'; id: string }
  | {
      kind: 'image'
      id: string
      fileName: string
      lastModified: number | null
      source: string
      width: number
      height: number
      dataUrl: string
    }

export async function exportSessionBlob(state: AppState): Promise<Blob> {
  const images: SerialisedImage[] = []
  for (const entry of state.images) {
    if (entry.kind === 'gap') {
      images.push({ kind: 'gap', id: entry.id })
    } else {
      images.push({
        kind: 'image',
        id: entry.id,
        fileName: entry.fileName,
        lastModified: entry.lastModified,
        source: entry.source,
        width: entry.width,
        height: entry.height,
        dataUrl: await blobToDataUrl(entry.blob),
      })
    }
  }
  const payload = {
    format: SESSION_FORMAT,
    summary: state.summary,
    summaryText: state.summaryText,
    folderSortMode: state.folderSortMode,
    pdfFileName: state.pdfFileName,
    images,
  }
  return new Blob([JSON.stringify(payload)], { type: 'application/json' })
}

export async function importSessionFile(file: File): Promise<AppState> {
  const payload = JSON.parse(await file.text()) as {
    format?: number
    summary?: AppState['summary']
    summaryText?: string
    folderSortMode?: AppState['folderSortMode']
    pdfFileName?: string
    images?: SerialisedImage[]
  }
  if (payload.format !== SESSION_FORMAT) {
    throw new Error('File phiên không đúng định dạng của công cụ này.')
  }

  const images: CheckImage[] = []
  for (const entry of payload.images ?? []) {
    if (entry.kind === 'gap') {
      images.push({ kind: 'gap', id: entry.id })
    } else {
      images.push({
        kind: 'image',
        id: entry.id,
        blob: await dataUrlToBlob(entry.dataUrl),
        fileName: entry.fileName,
        lastModified: entry.lastModified,
        source: entry.source as ImageSource,
        width: entry.width,
        height: entry.height,
      })
    }
  }

  return {
    summary: payload.summary ?? [],
    summaryText: payload.summaryText ?? '',
    images,
    folderSortMode: payload.folderSortMode ?? 'name',
    pdfFileName: payload.pdfFileName ?? 'Checks',
  }
}
