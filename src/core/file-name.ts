/** Names Windows refuses outright, with or without an extension. */
const RESERVED_DEVICE_NAME = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\..*)?$/i

/**
 * Makes a user-typed string safe to hand to a download attribute on Windows.
 *
 * Beyond the characters the filesystem forbids, Windows also rejects a name
 * that ends in a dot or a space, and reserves the old DOS device names — a
 * download called `CON.pdf` silently fails to save.
 */
export function sanitiseFileName(name: string): string {
  const cleaned = name
    .replace(/[\\/:*?"<>|]/g, '_')
    .trim()
    .replace(/[. ]+$/, '')
  if (cleaned === '') return 'Checks'
  return RESERVED_DEVICE_NAME.test(cleaned) ? `${cleaned}_` : cleaned
}
