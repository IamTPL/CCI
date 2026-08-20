import type { SummaryRow } from './types'

/** Excel wraps a cell in double quotes when it contains a comma. */
function unquote(cell: string): string {
  const t = cell.trim()
  if (t.length >= 2 && t.startsWith('"') && t.endsWith('"')) {
    return t.slice(1, -1).trim()
  }
  return t
}

export function parseAmount(raw: string): number | null {
  const cleaned = unquote(raw)
  if (cleaned === '') return null

  const negative = cleaned.startsWith('(') && cleaned.endsWith(')')
  const body = negative ? cleaned.slice(1, -1) : cleaned
  const digits = body.replace(/[$\s,]/g, '')
  if (digits === '' || !/^-?\d*\.?\d+$/.test(digits)) return null

  const value = Number(digits)
  if (!Number.isFinite(value)) return null
  return negative ? -value : value
}

type ColumnIndex = { item: number; number: number; amount: number }
const DEFAULT_COLUMNS: ColumnIndex = { item: 0, number: 1, amount: 2 }

function detectHeader(cells: string[]): ColumnIndex | null {
  const lower = cells.map((c) => unquote(c).toLowerCase())
  const hasItem = lower.some((c) => c.includes('item'))
  const hasNumber = lower.some((c) => c.includes('number'))
  if (!hasItem || !hasNumber) return null

  const find = (needle: string, fallback: number): number => {
    const i = lower.findIndex((c) => c.includes(needle))
    return i === -1 ? fallback : i
  }
  return {
    item: find('item', DEFAULT_COLUMNS.item),
    number: find('number', DEFAULT_COLUMNS.number),
    amount: find('amount', DEFAULT_COLUMNS.amount),
  }
}

export function parseSummary(tsv: string): SummaryRow[] {
  const lines = tsv.split(/\r\n|\n|\r/).filter((l) => l.trim() !== '')
  if (lines.length === 0) return []

  const table = lines.map((l) => l.split('\t'))
  const header = detectHeader(table[0] ?? [])
  const columns = header ?? DEFAULT_COLUMNS
  const body = header ? table.slice(1) : table

  const rows: SummaryRow[] = []
  for (const cells of body) {
    const itemNo = unquote(cells[columns.item] ?? '')
    const numberNo = unquote(cells[columns.number] ?? '')
    const amountRaw = unquote(cells[columns.amount] ?? '')

    if (/^total/i.test(itemNo)) continue
    if (itemNo === '' && numberNo === '' && amountRaw === '') continue

    rows.push({
      itemNo,
      numberNo,
      amount: parseAmount(amountRaw),
      amountRaw,
      isCash: numberNo.trim().toLowerCase() === 'cash',
    })
  }
  return rows
}
