export type Rect = { x: number; y: number; width: number; height: number }

export type PageGeometry = {
  pageWidth: number
  pageHeight: number
  margin: number
  headerHeight: number
  footerHeight: number
}

/** US Letter portrait in points: 8.5in x 11in at 72 pt/in. */
export const LETTER_PORTRAIT: PageGeometry = {
  pageWidth: 612,
  pageHeight: 792,
  margin: 36,
  headerHeight: 34,
  footerHeight: 20,
}

/** Cap for the longest edge fed into the JPEG encoder, in pixels. */
export const MAX_ENCODE_WIDTH = 1600

export function imageArea(geo: PageGeometry): Rect {
  return {
    x: geo.margin,
    y: geo.margin + geo.headerHeight,
    width: geo.pageWidth - geo.margin * 2,
    height: geo.pageHeight - geo.margin * 2 - geo.headerHeight - geo.footerHeight,
  }
}

export function fitImage(imgWidth: number, imgHeight: number, area: Rect): Rect {
  if (imgWidth <= 0 || imgHeight <= 0) {
    return { x: area.x, y: area.y, width: 0, height: 0 }
  }
  // Cap at 1 so an image smaller than the area keeps its natural size.
  const scale = Math.min(area.width / imgWidth, area.height / imgHeight, 1)
  const width = imgWidth * scale
  const height = imgHeight * scale
  return {
    x: area.x + (area.width - width) / 2,
    y: area.y + (area.height - height) / 2,
    width,
    height,
  }
}

export function encodeSize(
  width: number,
  height: number,
  maxWidth: number,
): { width: number; height: number } {
  if (width <= maxWidth) return { width: Math.round(width), height: Math.round(height) }
  const scale = maxWidth / width
  return {
    width: maxWidth,
    height: Math.max(1, Math.round(height * scale)),
  }
}
