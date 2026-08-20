/**
 * Decides whether a paste should be taken as a check image.
 *
 * Excel puts a bitmap on the clipboard alongside the tab-separated text, so
 * "there is an image" is not enough on its own — a spreadsheet screenshot
 * appended as a check would shift every later pairing by one. Tabular text is
 * therefore always treated as a Summary paste, wherever the caret happens to be.
 */
export function shouldTakeClipboardImage(
  hasImageItem: boolean,
  isTextareaTarget: boolean,
  plainText: string,
): boolean {
  if (!hasImageItem) return false
  if (/[\t\n\r]/.test(plainText)) return false
  if (isTextareaTarget && plainText.trim() !== '') return false
  return true
}
