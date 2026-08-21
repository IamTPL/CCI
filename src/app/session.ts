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
    let result: T | undefined

    // onsuccess means the request produced a value, not that it is durable.
    // Only oncomplete guarantees the transaction actually committed, so a
    // rollback after a successful request is reported as the failure it is.
    request.onsuccess = () => {
      result = request.result
    }
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
    tx.oncomplete = () => resolve(result as T)
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'))
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'))
  })
}

const STARTUP_TIMEOUT_MS = 5000

/** Resolves to `fallback` if `work` has not settled in time. A hung IndexedDB
 *  transaction must not leave the app on a blank page. */
function withDeadline<T>(work: Promise<T>, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), STARTUP_TIMEOUT_MS)
    work.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      () => {
        clearTimeout(timer)
        resolve(fallback)
      },
    )
  })
}

/**
 * Storage behaviour on file:// origins is not guaranteed by any spec, so this
 * writes and reads back a real Blob rather than trusting feature detection.
 */
export async function probeStorage(): Promise<boolean> {
  if (typeof indexedDB === 'undefined') return false
  return withDeadline(
    (async () => {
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
    })(),
    false,
  )
}

/**
 * Releases ship as a new emailed HTML file, so a v2 bundle will meet a record
 * written by v1 with no upgrade path in between. Stamping the format lets the
 * newer build recognise a shape it cannot read and start clean instead of
 * handing a malformed object to the UI.
 */
type StoredState = { format: number; state: AppState }

/** Never throws. Returns false when the write did not land. */
export async function saveState(state: AppState): Promise<boolean> {
  try {
    const db = await openDb()
    const stored: StoredState = { format: SESSION_FORMAT, state }
    await runTx(db, 'readwrite', (s) => s.put(stored, STATE_KEY))
    db.close()
    return true
  } catch {
    return false
  }
}

export async function loadState(): Promise<AppState | null> {
  return withDeadline(
    (async () => {
      try {
        const db = await openDb()
        const value = await runTx<unknown>(db, 'readonly', (s) => s.get(STATE_KEY))
        db.close()
        if (typeof value !== 'object' || value === null) return null
        const stored = value as Partial<StoredState>
        if (stored.format !== SESSION_FORMAT) return null
        if (typeof stored.state !== 'object' || stored.state === null) return null
        return stored.state
      } catch {
        return null
      }
    })(),
    null,
  )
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

// Unused by the UI right now, but kept on purpose: storage behaviour on a
// file:// origin is not guaranteed by any spec, and probeStorage — the check
// that would tell us whether it actually works here — has never been run
// against it. If that probe comes back bad, this is how the manual "save to
// file" button gets wired back in within a few lines, so do not delete it
// as dead code.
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

// Unused by the UI right now, but kept on purpose: storage behaviour on a
// file:// origin is not guaranteed by any spec, and probeStorage — the check
// that would tell us whether it actually works here — has never been run
// against it. If that probe comes back bad, this is how the manual "open
// from file" button gets wired back in within a few lines, so do not delete
// it as dead code.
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
