import type { CheckImage, MappedPair, MappingResult, SummaryRow } from './types'

export function buildMapping(
  summary: readonly SummaryRow[],
  images: readonly CheckImage[],
): MappingResult {
  const targetRows = summary.filter((r) => !r.isCash)

  const pairs: MappedPair[] = targetRows.map((row, i) => ({
    row,
    image: images[i] ?? null,
  }))

  const extraImages = images.slice(targetRows.length)
  const warnings: string[] = []

  const missing = targetRows.length - Math.min(images.length, targetRows.length)
  if (missing > 0) {
    warnings.push(
      `Có ${targetRows.length} check cần ảnh nhưng mới nhận ${images.length} ảnh — thiếu ${missing}.`,
    )
  }
  if (extraImages.length > 0) {
    warnings.push(`Dư ${extraImages.length} ảnh không được dùng.`)
  }

  const gapCount = pairs.filter((p) => p.image?.kind === 'gap').length
  if (gapCount > 0) {
    warnings.push(`Còn ${gapCount} ô trống chưa có ảnh — trang tương ứng sẽ ghi "No image".`)
  }

  return { pairs, extraImages, warnings }
}
