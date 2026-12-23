// Post-build check: the web manifest must be emitted and valid, or the app is not installable.
import { readFileSync } from 'node:fs'

const path = new URL('../dist/manifest.webmanifest', import.meta.url)
let manifest
try {
  manifest = JSON.parse(readFileSync(path, 'utf8'))
} catch (err) {
  console.error(`manifest check failed: ${err.message}`)
  process.exit(1)
}
const sizes = new Set((manifest.icons ?? []).map((i) => i.sizes))
if (!manifest.name || !manifest.start_url || !sizes.has('192x192') || !sizes.has('512x512')) {
  console.error('manifest check failed: name, start_url and 192/512 icons are required')
  process.exit(1)
}
const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8')
if (!html.includes('rel="manifest"')) {
  console.error('manifest check failed: index.html does not link the manifest')
  process.exit(1)
}
console.log('manifest ok')
