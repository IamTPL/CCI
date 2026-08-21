export type PageRangeResult = { pages: number[]; error: string | null }

function checkBounds(page: number, maxPage: number): string | null {
  if (page < 1) return 'Số trang phải từ 1 trở lên.'
  if (page > maxPage) return `Tài liệu chỉ có ${maxPage} trang, không có trang ${page}.`
  return null
}

/**
 * Any problem anywhere rejects the whole string. Deleting the pages from the
 * valid half of a malformed input would be worse than deleting nothing.
 */
export function parsePageRanges(input: string, maxPage: number): PageRangeResult {
  const trimmed = input.trim()
  if (trimmed === '') return { pages: [], error: null }

  const pages = new Set<number>()

  for (const rawPart of trimmed.split(',')) {
    const part = rawPart.trim()
    if (part === '') continue

    // Word silently rewrites a typed hyphen as an en dash, so accept both.
    const range = /^(\d+)\s*[-–]\s*(\d+)$/.exec(part)
    if (range) {
      const from = Number(range[1])
      const to = Number(range[2])
      const bad = checkBounds(from, maxPage) ?? checkBounds(to, maxPage)
      if (bad) return { pages: [], error: bad }
      if (from > to) {
        return { pages: [], error: `Khoảng "${part}" ngược — số đầu phải nhỏ hơn số cuối.` }
      }
      for (let page = from; page <= to; page++) pages.add(page)
      continue
    }

    if (/^\d+$/.test(part)) {
      const single = Number(part)
      const bad = checkBounds(single, maxPage)
      if (bad) return { pages: [], error: bad }
      pages.add(single)
      continue
    }

    return {
      pages: [],
      error: `Không hiểu "${part}". Chỉ nhận số trang và khoảng, ví dụ 1-3, 7.`,
    }
  }

  return { pages: [...pages].sort((a, b) => a - b), error: null }
}
