import { describe, it, expect } from 'vitest'
import { parseSummary, parseAmount } from '../src/core/summary-parser'

const SPEC_SAMPLE = [
  'Item #\tNumber #\tAmount',
  '1\tCash\t15400',
  '2\tCash\t15400',
  '3\t102\t12740.56',
  '4\t103\t7623.63',
  '5\t104\t6389.97',
  '6\t105\t5202.2',
  '7\t106\t4770.64',
  'Total Checks\t\t67527',
].join('\n')

describe('parseAmount', () => {
  it('strips currency symbol and thousands separators', () => {
    expect(parseAmount('$12,740.56')).toBe(12740.56)
  })

  it('reads parentheses as negative', () => {
    expect(parseAmount('(123.45)')).toBe(-123.45)
  })

  it('returns null for an empty cell', () => {
    expect(parseAmount('   ')).toBeNull()
  })

  it('returns null for text that is not a number', () => {
    expect(parseAmount('n/a')).toBeNull()
  })

  it('strips the quotes Excel adds around cells containing commas', () => {
    expect(parseAmount('"15,400"')).toBe(15400)
  })
})

describe('parseSummary', () => {
  it('parses the sample from the requirement into 7 rows, dropping header and total', () => {
    const rows = parseSummary(SPEC_SAMPLE)
    expect(rows).toHaveLength(7)
    expect(rows[0]).toEqual({
      itemNo: '1',
      numberNo: 'Cash',
      amount: 15400,
      amountRaw: '15400',
      isCash: true,
    })
    expect(rows[2]).toEqual({
      itemNo: '3',
      numberNo: '102',
      amount: 12740.56,
      amountRaw: '12740.56',
      isCash: false,
    })
  })

  it('marks exactly the two Cash rows', () => {
    const rows = parseSummary(SPEC_SAMPLE)
    expect(rows.filter((r) => r.isCash)).toHaveLength(2)
  })

  it('works without a header row', () => {
    const rows = parseSummary('1\tCash\t15400\n2\t102\t99.00')
    expect(rows).toHaveLength(2)
    expect(rows[1]?.numberNo).toBe('102')
  })

  it('recognises Cash case-insensitively and with surrounding spaces', () => {
    const rows = parseSummary('1\t  CASH  \t15400')
    expect(rows[0]?.isCash).toBe(true)
  })

  it('handles CRLF line endings', () => {
    const rows = parseSummary('1\t102\t10\r\n2\t103\t20\r\n')
    expect(rows).toHaveLength(2)
  })

  it('drops any row whose first cell starts with "total"', () => {
    const rows = parseSummary('1\t102\t10\nTOTAL CHECKS\t\t10')
    expect(rows).toHaveLength(1)
  })

  it('keeps a row whose amount cell is empty', () => {
    const rows = parseSummary('1\t102\t')
    expect(rows).toHaveLength(1)
    expect(rows[0]?.amount).toBeNull()
    expect(rows[0]?.amountRaw).toBe('')
  })

  it('reads columns by header position when the header is present', () => {
    const rows = parseSummary('Amount\tItem #\tNumber #\n15400\t1\tCash')
    expect(rows[0]?.itemNo).toBe('1')
    expect(rows[0]?.numberNo).toBe('Cash')
    expect(rows[0]?.amount).toBe(15400)
  })

  it('ignores blank lines', () => {
    const rows = parseSummary('1\t102\t10\n\n\n2\t103\t20')
    expect(rows).toHaveLength(2)
  })

  it('returns an empty array for empty input', () => {
    expect(parseSummary('')).toEqual([])
    expect(parseSummary('   \n  ')).toEqual([])
  })

  it('keeps a row whose Item # is empty but which has other data', () => {
    const rows = parseSummary('1\t102\t10\n\t103\t20')
    expect(rows).toHaveLength(2)
    expect(rows[1]?.itemNo).toBe('')
    expect(rows[1]?.numberNo).toBe('103')
    expect(rows[1]?.amount).toBe(20)
  })

  it('drops a row whose cells are all empty', () => {
    const rows = parseSummary('1\t102\t10\n\t\t')
    expect(rows).toHaveLength(1)
  })

  it('keeps a Cash row that has no Item #', () => {
    const rows = parseSummary('\tCash\t15400')
    expect(rows).toHaveLength(1)
    expect(rows[0]?.isCash).toBe(true)
  })
})
