// Writes one self-contained HTML file per design option, for sharing by email.
// Usage: node scripts/export-options.mjs [option-id ...]   (default: the Top Options)
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Each option's title, and the local typefaces it draws on. Options 1-5 use hosted fonts and are not covered.
const options = {
  'enterprise-orbit': { name: 'Option 6 - Orbit Dark', fonts: ['outfit', 'libre-franklin'] },
  'enterprise-daylight': { name: 'Option 7 - Daylight', fonts: ['manrope', 'dm-sans'] },
  'narrative-paper': { name: 'Option 8 - Paper', fonts: ['instrument-sans'] },
  'narrative-graphite': { name: 'Option 9 - Graphite', fonts: ['geist', 'geist-mono'] },
  'narrative-daylight': { name: 'Option 10 - Paper Daylight', fonts: ['instrument-sans'] },
  'narrative-rings': { name: 'Option 11 - Daylight Rings', fonts: ['instrument-sans'] },
  'path-home': { name: 'Option 12 - Pathline', fonts: ['host-grotesk', 'geist-mono'] },
  'path-orbit': { name: 'Option 13 - Orbit Trace', fonts: ['host-grotesk', 'geist-mono'] },
  'narrative-rings-dark': { name: 'Option 14 - Rings Dark', fonts: ['instrument-sans'] },
}
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : ['narrative-rings', 'enterprise-orbit', 'path-home', 'path-orbit']
for (const id of wanted) assert(options[id], `Unknown or unsupported option "${id}". Choose from: ${Object.keys(options).join(', ')}`)

await mkdir('.figma', { recursive: true })
const tmp = await mkdtemp('.figma/options-export-')
let js, builtCss
try {
  await build({
    configFile: false,
    logLevel: 'warn',
    plugins: [react(), tailwindcss()],
    build: { outDir: tmp, copyPublicDir: false, cssCodeSplit: false, modulePreload: false, rollupOptions: { input: 'scripts/standalone-option.tsx', output: { codeSplitting: false } } },
  })
  const files = await readdir(join(tmp, 'assets'))
  const scripts = files.filter(file => file.endsWith('.js'))
  const sheets = files.filter(file => file.endsWith('.css'))
  assert(scripts.length === 1 && sheets.length === 1, `Expected one script and one stylesheet, found ${files.join(', ')}`)
  js = await readFile(join(tmp, 'assets', scripts[0]), 'utf8')
  builtCss = await readFile(join(tmp, 'assets', sheets[0]), 'utf8')
} finally {
  await rm(tmp, { recursive: true, force: true })
}
assert(!/\bimport\s*[("']/.test(js.slice(0, 200)), 'The script should be a single chunk')
// Safe to place inside an inline <script>.
js = js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')

const dataUrl = async (path, type) => `data:${type};base64,${(await readFile(path)).toString('base64')}`
const types = { png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml' }
// Images the pages ask for by site path. Each is swapped for its embedded copy as the page sets it.
const imagePaths = ['/deriv8/deriv8-logo.png', '/deriv8/deriv8-logo-light.png', '/deriv8/play-e-logo.svg',
  ...['ravi-arikapudi', 'steve-taylor', 'kartik-gada', 'steve-van-natta', 'belmer-negrillo', 'shalu-maheshwari'].map(name => `/deriv8/${name}.webp`),
  ...['daylight-apricot', 'daylight-tide', '7f14db7fb6660fe2', 'a412bca0fb4eec43', '1e626d1d71174181', '7d7e3c045c186cae'].map(name => `/assets/${name}.svg`)]
// The two dark hero circles are 1.5 to 2 MB each as SVG. Lighter WebP copies stand in for them here.
const light = path => `scripts/export-assets/${path.split('/').pop().replace('.svg', '.webp')}`
const images = Object.fromEntries(await Promise.all(imagePaths.map(async path => [path, existsSync(light(path))
  ? await dataUrl(light(path), types.webp)
  : await dataUrl(`public${path}`, types[path.split('.').pop()])])))

await mkdir('exports', { recursive: true })
for (const id of wanted) {
  const { name, fonts } = options[id]
  // Keep only this option's typefaces, embedded. Hosted fonts and other options' fonts are dropped.
  let css = builtCss.replace(/@import\s*(?:url\([^)]*\)|"[^"]*"|'[^']*')[^;]*;/g, '')
  const faces = [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map(([face]) => face)
  for (const face of faces) {
    const file = face.match(/\/deriv8\/fonts\/([\w-]+)\.woff2/)?.[1]
    css = css.replace(face, file && fonts.includes(file)
      ? face.replace(/url\([^)]*\)/, `url(${await dataUrl(`public/deriv8/fonts/${file}.woff2`, 'font/woff2')})`)
      : '')
  }
  assert.equal(css.split('data:font/woff2').length - 1, fonts.length, `Expected ${fonts.length} embedded typefaces for ${name}`)
  assert(!/url\(\s*["']?(?!data:|#)[a-z/]/i.test(css), 'A stylesheet URL is not embedded')

  const used = Object.fromEntries(Object.entries(images).filter(([path]) => path.startsWith('/deriv8/') || id.startsWith('enterprise-') || id === 'narrative-daylight'))
  const setup = `window.__DERIV8_OPTION__=${JSON.stringify(id)};(function(){var a=${JSON.stringify(used)};var s=Element.prototype.setAttribute;`
    + `Element.prototype.setAttribute=function(n,v){return s.call(this,n,n==="src"&&a[v]?a[v]:v)};`
    + `var d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"src");Object.defineProperty(HTMLImageElement.prototype,"src",{get:d.get,set:function(v){d.set.call(this,a[v]||v)},configurable:true,enumerable:true})})();`
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Play-E by Deriv8.ai: deterministic AI for enterprise workflows.">
<title>Deriv8 Play-E | ${name}</title>
<style>${css}</style>
</head><body><div id="root"></div>
<script>${setup}</script>
<script type="module">${js}</script>
</body></html>
`
  const output = join('exports', `Deriv8-${name.replace(/ - /g, '-').replace(/ /g, '-')}.html`)
  await writeFile(output, html)
  console.log(`${output} (${Math.round(Buffer.byteLength(html) / 1024)} KB)`)
}
