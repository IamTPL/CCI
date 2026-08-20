import { describe, it, expect } from 'vitest'
import { LETTER_PORTRAIT, imageArea, fitImage, encodeSize } from '../src/core/pdf-layout'

describe('LETTER_PORTRAIT', () => {
  it('is 612 x 792 pt with a 36 pt margin', () => {
    expect(LETTER_PORTRAIT.pageWidth).toBe(612)
    expect(LETTER_PORTRAIT.pageHeight).toBe(792)
    expect(LETTER_PORTRAIT.margin).toBe(36)
  })
})

describe('imageArea', () => {
  it('sits inside the margins, below the header and above the footer', () => {
    const a = imageArea(LETTER_PORTRAIT)
    const g = LETTER_PORTRAIT
    expect(a.x).toBe(g.margin)
    expect(a.width).toBe(g.pageWidth - g.margin * 2)
    expect(a.y).toBe(g.margin + g.headerHeight)
    expect(a.height).toBe(g.pageHeight - g.margin * 2 - g.headerHeight - g.footerHeight)
    expect(a.height).toBeGreaterThan(0)
  })
})

describe('fitImage', () => {
  const area = { x: 36, y: 100, width: 540, height: 600 }

  it('scales a wide image down to the area width', () => {
    const r = fitImage(1080, 540, area)
    expect(r.width).toBe(540)
    expect(r.height).toBe(270)
  })

  it('scales a tall image down to the area height', () => {
    const r = fitImage(600, 1200, area)
    expect(r.height).toBe(600)
    expect(r.width).toBe(300)
  })

  it('never enlarges an image smaller than the area', () => {
    const r = fitImage(100, 50, area)
    expect(r.width).toBe(100)
    expect(r.height).toBe(50)
  })

  it('preserves aspect ratio', () => {
    const r = fitImage(1600, 900, area)
    expect(r.width / r.height).toBeCloseTo(1600 / 900, 6)
  })

  it('centres the image inside the area both ways', () => {
    const r = fitImage(100, 50, area)
    expect(r.x).toBeCloseTo(area.x + (area.width - 100) / 2, 6)
    expect(r.y).toBeCloseTo(area.y + (area.height - 50) / 2, 6)
  })

  it('returns a zero rect for a degenerate image size', () => {
    expect(fitImage(0, 0, area)).toEqual({ x: area.x, y: area.y, width: 0, height: 0 })
  })
})

describe('encodeSize', () => {
  it('caps the width of a landscape image and scales the height proportionally', () => {
    expect(encodeSize(3200, 1600, 1600)).toEqual({ width: 1600, height: 800 })
  })

  it('leaves a landscape image inside the cap untouched', () => {
    expect(encodeSize(900, 450, 1600)).toEqual({ width: 900, height: 450 })
  })

  it('caps the height of a portrait image and scales the width proportionally', () => {
    // The bug this replaces: 800 x 3000 passed straight through at full height
    // and was drawn at 666 pt, roughly 4.5x oversampled.
    expect(encodeSize(800, 3000, 1600)).toEqual({ width: 427, height: 1600 })
  })

  it('caps a portrait image whose height is exactly over the cap', () => {
    expect(encodeSize(1600, 3200, 1600)).toEqual({ width: 800, height: 1600 })
  })

  it('leaves a portrait image inside the cap untouched', () => {
    expect(encodeSize(450, 900, 1600)).toEqual({ width: 450, height: 900 })
  })

  it('never upscales an image smaller than the cap in either orientation', () => {
    expect(encodeSize(10, 10, 1600)).toEqual({ width: 10, height: 10 })
    expect(encodeSize(1600, 1600, 1600)).toEqual({ width: 1600, height: 1600 })
  })

  it('floors a sub-pixel width at 1 px for an extremely tall image', () => {
    const r = encodeSize(1, 4000, 1600)
    expect(r.height).toBe(1600)
    expect(r.width).toBe(1)
  })

  it('rounds to whole pixels', () => {
    const r = encodeSize(3201, 1000, 1600)
    expect(Number.isInteger(r.width)).toBe(true)
    expect(Number.isInteger(r.height)).toBe(true)
  })

  it('floors a sub-pixel height at 1 px', () => {
    // scale = 1600/4000 = 0.4, so Math.round(1 * 0.4) is 0 without the guard
    const r = encodeSize(4000, 1, 1600)
    expect(r.width).toBe(1600)
    expect(r.height).toBe(1)
  })

  it('rounds a half-pixel height up rather than relying on the floor', () => {
    // scale = 0.5, so Math.round(0.5) is already 1 in JavaScript
    expect(encodeSize(3200, 1, 1600).height).toBe(1)
  })
})
