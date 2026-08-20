export type ImageSource = 'folder' | 'files' | 'paste' | 'drop'
export type SortMode = 'name' | 'date'

export type SummaryRow = {
  itemNo: string
  numberNo: string
  amount: number | null
  amountRaw: string
  isCash: boolean
}

export type ImageEntry = {
  kind: 'image'
  id: string
  blob: Blob
  fileName: string
  lastModified: number | null
  source: ImageSource
  width: number
  height: number
}

export type GapEntry = {
  kind: 'gap'
  id: string
}

export type CheckImage = ImageEntry | GapEntry

/** Minimal shape sorting needs, so tests do not have to build real File objects. */
export type SortableFile = {
  name: string
  relativePath?: string
  lastModified: number | null
}

export type MappedPair = {
  row: SummaryRow
  image: CheckImage | null
}

export type MappingResult = {
  pairs: MappedPair[]
  extraImages: CheckImage[]
  warnings: string[]
}

export type AppState = {
  summary: SummaryRow[]
  summaryText: string
  images: CheckImage[]
  folderSortMode: SortMode
  pdfFileName: string
}
