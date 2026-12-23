// Fails when source uses var(--x) for a custom property that index.css never declares,
// or when raw Tailwind palette colors / arbitrary 10-11px sizes come back.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const src = fileURLToPath(new URL('../src', import.meta.url))
const css = readFileSync(join(src, 'index.css'), 'utf8')
const declared = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((m) => m[1]))

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

// Component code uses the scale and semantic utilities, not Tailwind defaults.
const GUARDS = [
  [/\btext-(?:xs|sm|base|lg|[2-9]?xl)\b/, 'Tailwind default text size (use text-label/caption/callout/body/headline/title-*/display*)'],
  [/\btext-\[\d+(?:px|rem)\]/, 'arbitrary text size'],
  [/\b(?:text|bg|border)-\[var\(--(?:muted|text|text-2|text-3|accent|surface|surface-2|surface-3|bg|border)\)\]/, 'arbitrary var() color (use text-text, bg-surface, border-hairline, ...)'],
  [/\bdisabled:opacity-/, 'disabled:opacity (use --text-disabled and a dashed control border)'],
  [/\bopacity-(?:[1-9]|[1-9]\d)\b/, 'opacity fade on content (use the text tiers)'],
  [/\banimate-(?:pulse|spin|bounce|ping)\b/, 'Tailwind looping animation (use the motion tokens)'],
  [/\brounded-(?:xl|2xl|3xl)\b/, 'radius off the token scale (use rounded-card / rounded-sheet)'],
]

const problems = []
for (const file of walk(src)) {
  if (!/\.(tsx|ts|css)$/.test(file) || /\.test\./.test(file)) continue
  const text = readFileSync(file, 'utf8')
  for (const m of text.matchAll(/var\((--[a-z0-9-]+)/gi)) {
    if (!declared.has(m[1])) problems.push(`${file}: undeclared ${m[1]}`)
  }
  if (!file.endsWith('.css')) {
    if (/text-\[(10|11)px\]/.test(text)) problems.push(`${file}: arbitrary 10/11px text size`)
    for (const [re, why] of GUARDS) {
      if (re.test(text)) problems.push(`${file}: ${why}`)
    }
    if (/\bshadow-/.test(text) && !file.endsWith('PhoneFrame.tsx')) {
      problems.push(`${file}: shadow (elevation is tone + hairline)`)
    }
    if (/\b(?:text|bg|border)-(?:red|amber|green|yellow|blue)-\d{2,3}/.test(text)) {
      problems.push(`${file}: raw Tailwind palette color`)
    }
  }
}
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('tokens ok')
