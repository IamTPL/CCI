import { describe, it, expect } from 'vitest'
import { formatAmount } from '../src/app/pdf-builder'

describe('formatAmount', () => {
  it('renders a normal amount with exactly two decimal places', () => {
    expect(formatAmount(12740.56, '12740.56')).toBe('$12,740.56')
  })

  it('renders a whole number with two decimal places', () => {
    expect(formatAmount(15400, '15400')).toBe('$15,400.00')
  })

  it('falls back to the raw string when amount is null', () => {
    expect(formatAmount(null, '12,740.56 VND')).toBe('12,740.56 VND')
  })

  it('strips non-ASCII characters from the raw string fallback', () => {
    expect(formatAmount(null, '12.740,56 đ')).toBe('12.740,56 ')
  })
})
