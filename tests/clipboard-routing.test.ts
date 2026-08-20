import { describe, it, expect } from 'vitest'
import { shouldTakeClipboardImage } from '../src/core/clipboard-routing'

describe('shouldTakeClipboardImage', () => {
  it('ignores a paste with no image item at all', () => {
    expect(shouldTakeClipboardImage(false, false, '')).toBe(false)
    expect(shouldTakeClipboardImage(false, true, 'Item\tNumber')).toBe(false)
  })

  it('takes a Win+Shift+S capture pasted with the caret in the Summary box', () => {
    // The screenshot flow: an image item and no text at all. A previous fix
    // round restored this case, so it must keep working.
    expect(shouldTakeClipboardImage(true, true, '')).toBe(true)
  })

  it('takes a Win+Shift+S capture pasted with the caret anywhere else', () => {
    expect(shouldTakeClipboardImage(true, false, '')).toBe(true)
  })

  it('refuses an Excel paste (tab-separated text plus bitmap) in the textarea', () => {
    expect(shouldTakeClipboardImage(true, true, '1\t1001\t$250.00')).toBe(false)
  })

  it('refuses an Excel paste with the caret outside the textarea', () => {
    // The bug: the old guard only looked at the caret, so this appended a
    // screenshot of the spreadsheet and shifted every later pairing by one.
    expect(shouldTakeClipboardImage(true, false, '1\t1001\t$250.00')).toBe(false)
  })

  it('refuses multi-line clipboard text wherever the caret is', () => {
    expect(shouldTakeClipboardImage(true, false, 'row one\nrow two')).toBe(false)
    expect(shouldTakeClipboardImage(true, true, 'row one\r\nrow two')).toBe(false)
  })

  it('takes an image plus a short plain caption when the caret is elsewhere', () => {
    expect(shouldTakeClipboardImage(true, false, 'check 1001')).toBe(true)
  })

  it('leaves a short plain caption to the textarea when the caret is in it', () => {
    expect(shouldTakeClipboardImage(true, true, 'check 1001')).toBe(false)
  })

  it('treats whitespace-only text in the textarea as no text', () => {
    expect(shouldTakeClipboardImage(true, true, '   ')).toBe(true)
  })
})
