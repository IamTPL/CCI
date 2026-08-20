import { describe, it, expect } from 'vitest'
import { sanitiseFileName } from '../src/core/file-name'

describe('sanitiseFileName', () => {
  it('leaves an ordinary name untouched', () => {
    expect(sanitiseFileName('Checks_20260820')).toBe('Checks_20260820')
  })

  it('replaces every character Windows forbids in a file name', () => {
    expect(sanitiseFileName('a\\b/c:d*e?f"g<h>i|j')).toBe('a_b_c_d_e_f_g_h_i_j')
  })

  it('trims surrounding whitespace', () => {
    expect(sanitiseFileName('  Checks  ')).toBe('Checks')
  })

  it('strips a trailing dot, which Windows rejects', () => {
    expect(sanitiseFileName('Checks.')).toBe('Checks')
    expect(sanitiseFileName('Checks...')).toBe('Checks')
  })

  it('strips trailing dots and spaces together', () => {
    expect(sanitiseFileName('Checks. . ')).toBe('Checks')
  })

  it('falls back to Checks when nothing usable is left', () => {
    expect(sanitiseFileName('')).toBe('Checks')
    expect(sanitiseFileName('   ')).toBe('Checks')
    expect(sanitiseFileName('...')).toBe('Checks')
    expect(sanitiseFileName('///')).toBe('___')
  })

  it('appends _ to a reserved Windows device name', () => {
    expect(sanitiseFileName('CON')).toBe('CON_')
    expect(sanitiseFileName('nul')).toBe('nul_')
    expect(sanitiseFileName('Aux')).toBe('Aux_')
    expect(sanitiseFileName('PRN')).toBe('PRN_')
    expect(sanitiseFileName('COM1')).toBe('COM1_')
    expect(sanitiseFileName('lpt9')).toBe('lpt9_')
  })

  it('appends _ to a reserved device name that carries an extension', () => {
    expect(sanitiseFileName('con.txt')).toBe('con.txt_')
    expect(sanitiseFileName('COM3.checks')).toBe('COM3.checks_')
  })

  it('does not touch a name that merely starts with a device name', () => {
    expect(sanitiseFileName('CONTRACT')).toBe('CONTRACT')
    expect(sanitiseFileName('COM10')).toBe('COM10')
    expect(sanitiseFileName('LPT0')).toBe('LPT0')
  })
})
