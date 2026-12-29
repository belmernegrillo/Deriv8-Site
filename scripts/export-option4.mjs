import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, join, dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Script } from 'node:vm'
import { build } from 'vite'
import react from '@vitejs/plugin-react'

const localHtml = 'share/deriv8-play-e-option-4.html'
const builtIndex = await readFile('dist/index.html', 'utf8')
const sheetLinks = [...builtIndex.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)]
assert(sheetLinks.length, 'Could not locate the production stylesheet')
const builtCss = (await Promise.all(sheetLinks.map(([, url]) => readFile(join('dist/assets', basename(url)), 'utf8')))).join('\n')

// Bundle the same React page for static rendering, independently of the preview app and menus.
await mkdir('.figma', { recursive: true })
const tmp = await mkdtemp('.figma/option4-export-')
let markup
let revealScript
try {
  await build({
    configFile: false,
    plugins: [react()],
    build: { ssr: 'scripts/partner-page.tsx', outDir: tmp, copyPublicDir: false },
  })
  const entry = await import(pathToFileURL(resolve(tmp, 'partner-page.js')).href)
  markup = entry.renderPage()
  revealScript = entry.revealScript
} finally {
  await rm(tmp, { recursive: true, force: true })
}

const cachedAssets = new Map()
for (const [, asset, ext] of markup.matchAll(/(?:src|href)="(\/deriv8\/[\w-]+\.(png|webp))"/g)) {
  if (!cachedAssets.has(asset)) {
    const bytes = await readFile(`public${asset}`)
    cachedAssets.set(asset, `data:image/${ext};base64,${bytes.toString('base64')}`)
  }
}
assert.equal(cachedAssets.size, 4, 'The export should include the logo and three team portraits')
markup = markup
  .replace(/<link\b[^>]*rel="preload"[^>]*>/g, '')
  .replace(/src="(\/deriv8\/[\w-]+\.(?:png|webp))"/g, (_, asset) => `src="${cachedAssets.get(asset)}"`)

// Embed the same two typefaces; other app views' fonts are not needed in this document.
const ua = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const fetch = (url) => execFileSync('curl', ['-fsSL', '--retry', '2', '--max-time', '30', '-A', ua, url])
const fontCss = fetch('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400..700&family=IBM+Plex+Mono:wght@400;500&display=swap').toString('utf8')
const faces = [...fontCss.matchAll(/\/\* (latin(?:-ext)?) \*\/\s*(@font-face\s*\{[^}]+\})/g)].map(([, , face]) => face)
assert(faces.some((face) => face.includes('Space Grotesk')) && faces.some((face) => face.includes('IBM Plex Mono')), 'Missing export typefaces')
const fonts = faces.join('\n').replace(/url\((https:\/\/[^)]+)\)/g, (_, url) => {
  const bytes = fetch(url)
  assert.equal(bytes.subarray(0, 4).toString(), 'wOF2', 'Expected a WOFF2 font')
  return `url(data:font/woff2;base64,${bytes.toString('base64')})`
})
const css = fonts + '\n' + builtCss
  .replace(/@import\s*(?:url\([^)]*\)|"[^"]*"|'[^']*')\s*;/g, '')
  .replace(/@font-face\s*\{[^}]*static\.figma\.com[^}]*\}/g, '')
assert(!/url\(\s*["']?(?!data:|#)[a-z/]/i.test(css), 'A stylesheet URL is not embedded')
assert(!/<img\b[^>]*src="(?!data:)/.test(markup), 'An image is not embedded')
assert(markup.includes('Deterministic AI.') && markup.includes('mailto:info@deriv8.ai') && !markup.includes('version-options'))
assert(markup.includes('data-scroll-reveal=') && revealScript.includes('prefers-reduced-motion'))
assert(!/<\/script/i.test(revealScript), 'The reveal script must be safe to embed inline')
new Script(revealScript)

const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Play-E by Deriv8.ai: deterministic AI for enterprise workflows.">
<title>Play-E by Deriv8.ai | Deterministic AI for Enterprise</title>
<style>${css}</style>
</head><body>${markup}<script>${revealScript}</script></body></html>
`
for (const dir of ['public', 'dist']) {
  const output = join(dir, localHtml)
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, html)
}
console.log(`Exported ${join('public', localHtml)} (${Buffer.byteLength(html).toLocaleString()} bytes; no runtime dependencies)`)
