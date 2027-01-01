import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import react from '@vitejs/plugin-react'
import { build, type Plugin } from 'vite'

/**
 * After the site is built, writes each public page as finished HTML (content, title, description,
 * social card and structured data included), along with robots.txt, sitemap.xml, llms.txt and a
 * Markdown copy of every page. Search engines and AI assistants then read the site without
 * running its code. The pages and their wording live in src/site; this file only writes them out.
 *
 * `index: false` (from .figma/make/site.json) keeps the whole site out of search results.
 * A failure here is reported and skipped, so it can never stop the site from publishing.
 */
export default function prerender({ index }: { index: boolean }): Plugin {
  let root = '', out = '', base = '/'
  const chunks = new Map<string, string[]>()
  return {
    name: 'deriv8-prerender',
    apply: 'build',
    configResolved(config) {
      root = config.root
      out = path.resolve(config.root, config.build.outDir)
      base = config.base
    },
    // Notes which built files each page's code needs, so the page can ask for them straight away.
    writeBundle(_, bundle) {
      const needs = (file: string, seen = new Set<string>()): string[] => {
        const chunk = bundle[file]
        if (!chunk || chunk.type !== 'chunk' || seen.has(file)) return []
        seen.add(file)
        return [file, ...chunk.imports.flatMap(next => needs(next, seen))]
      }
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === 'chunk' && chunk.facadeModuleId) chunks.set(path.relative(root, chunk.facadeModuleId), needs(chunk.fileName))
      }
    },
    async closeBundle() {
      const work = path.join(root, 'node_modules/.deriv8-prerender')
      try {
        const shell = await fs.readFile(path.join(out, 'index.html'), 'utf8').catch(() => '')
        if (!shell.includes('<div id="root"></div>')) return
        await build({
          configFile: false, root, logLevel: 'warn', publicDir: false, plugins: [react()],
          build: { ssr: 'src/site/prerender.tsx', outDir: work, emptyOutDir: true },
        })
        const site: typeof import('../src/site/prerender') = await import(`${pathToFileURL(path.join(work, 'prerender.js')).href}?${Date.now()}`)

        // The shell without the tags each page sets for itself.
        const bare = shell.replace(/\s*<title>[\s\S]*?<\/title>/, '')
          .replace(/\s*<meta (?:name="(?:description|robots|twitter:[^"]*)"|property="og:[^"]*")[^>]*>/g, '')
        const page = (head: string[], html = '') => bare
          .replace('</head>', `  ${head.join('\n    ')}\n  </head>`)
          .replace('<div id="root"></div>', html ? `<div id="root" data-prerendered>${html}</div>` : '<div id="root"></div>')
        const write = async (file: string, text: string) => {
          await fs.mkdir(path.dirname(path.join(out, file)), { recursive: true })
          await fs.writeFile(path.join(out, file), text)
        }

        const all = site.pages(index)
        for (const { file, entry, head, html, markdown } of all) {
          const preload = (chunks.get(entry) ?? []).filter(chunk => !shell.includes(chunk)).map(chunk => `<link rel="modulepreload" crossorigin href="${base}${chunk}">`)
          const text = page([...head, ...preload], html)
          await write(`${file}.html`, text)
          // A host may answer /research from a folder rather than from research.html. Both hold the page.
          if (all.some(other => other.file.startsWith(`${file}/`))) await write(`${file}/index.html`, text)
          await write(`${file}.md`, markdown)
        }
        // Pages that are not public: no content in the file, and a request to stay out of search results.
        for (const file of ['internal', 'hero-lab']) await write(`${file}.html`, page(['<title>Deriv8</title>', '<meta name="robots" content="noindex, nofollow">']))
        for (const [file, text] of Object.entries(site.files(new Date().toISOString().slice(0, 10)))) {
          if (file !== 'robots.txt' || index) await write(file, text)
        }
        this.info(`Prepared ${all.length} pages for search engines and AI assistants.`)
      } catch (error) {
        this.warn(`Pages were not prepared for search engines. The site itself is unaffected. ${error instanceof Error ? error.stack : error}`)
      } finally {
        await fs.rm(work, { recursive: true, force: true })
      }
    },
  }
}
