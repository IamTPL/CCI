import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'

const result = await build({
  entryPoints: ['src/app/main.ts'],
  bundle: true,
  format: 'iife',
  target: 'chrome110',
  minify: true,
  write: false,
  legalComments: 'none',
})

// Escape closing script tags so an inline </script> inside a string cannot
// terminate the host <script> element early.
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const css = await readFile('src/styles.css', 'utf8')
const template = await readFile('src/template.html', 'utf8')

// Replacement functions avoid $& and $1 being interpreted in the payload.
const html = template
  .replace('/*__CSS__*/', () => css)
  .replace('/*__JS__*/', () => js)

await mkdir('dist', { recursive: true })
await writeFile('dist/check-pdf-tool.html', html, 'utf8')

const kb = Math.round(Buffer.byteLength(html, 'utf8') / 1024)
console.log(`dist/check-pdf-tool.html  ${kb} KB`)
