// Runs at build time only (see seo/prerender.ts). It prepares every public page as finished
// HTML, so search engines and AI assistants read the full content without running the site's code,
// and writes the plain-text files those readers look for.
import { renderToString } from 'react-dom/server'
import { differentiators, heroDescription, process as steps, results, solutions } from '../EnterpriseHome'
import { daylightPeople } from '../NarrativeHome'
import { defaultOption } from '../VersionOptions'
import { headTags } from './head'
import OptionHome from './OptionHome'
import Pages from './Pages'
import { articles } from './research/articles'
import { bodies } from './research/bodies'
import { faq, metaOf, pathOf, routes, site, type Route } from './site'

const entities: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'" }
const inline = (html: string) => html
  .replace(/<br>/g, ' ')
  .replace(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, '[$2]($1)')
  .replace(/<\/?strong>/g, '**').replace(/<\/?em>/g, '_')
  .replace(/<[^>]+>/g, '')
  .replace(/&(amp|lt|gt|quot|#x27);/g, entity => entities[entity])
  .replace(/\s+/g, ' ').trim()

/** An article's HTML as Markdown. It covers exactly the markup scripts/import-article.py writes. */
function articleMarkdown(html: string) {
  return html
    .replace(/<figure><svg[^>]*aria-label="([^"]*)"[\s\S]*?<\/svg>(?:<figcaption>([\s\S]*?)<\/figcaption>)?<\/figure>/g,
      (_, label: string, caption?: string) => `\n\n_Figure: ${inline(label)}${caption ? `. ${inline(caption)}` : ''}_\n\n`)
    .replace(/<div class="table-scroll"><table>([\s\S]*?)<\/table><\/div>/g, (_, rows: string) => {
      const lines = [...rows.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(([, row]) =>
        `| ${[...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(([, cell]) => inline(cell).replace(/\|/g, '\\|')).join(' | ')} |`)
      return `\n\n${[lines[0], lines[0].replace(/[^|]+/g, ' --- '), ...lines.slice(1)].join('\n')}\n\n`
    })
    .replace(/<(ol|ul)(?: start="(\d+)")?[^>]*>([\s\S]*?)<\/\1>/g, (_, list: string, start: string | undefined, items: string) => {
      let number = Number(start ?? 1)
      return `\n\n${[...items.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, item]) =>
        `${list === 'ol' ? `${number++}.` : '-'} ${inline(item.replace('</strong><p>', '</strong> '))}`).join('\n')}\n\n`
    })
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/g, (_, text: string) => `\n\n## ${inline(text)}\n\n`)
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/g, (_, text: string) => `\n\n### ${inline(text)}\n\n`)
    .replace(/<blockquote>([\s\S]*?)<\/blockquote>/g, (_, text: string) => `\n\n> ${inline(text)}\n\n`)
    .replace(/<p class="label">([\s\S]*?)<\/p>/g, (_, text: string) => `\n\n**${inline(text)}**\n\n`)
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/g, (_, text: string) => `\n\n${inline(text)}\n\n`)
    .replace(/<\/?(aside|div)[^>]*>/g, '')
    .replace(/\n{3,}/g, '\n\n').trim()
}

const list = (rows: string[]) => rows.map(row => `- ${row}`).join('\n')
/** A page's content as Markdown, for assistants that prefer text to HTML. */
function markdownOf(route: Route) {
  if (route.page === 'article') {
    const { article } = route
    return `# ${article.title}\n\n${article.subtitle}\n\nBy ${article.author} (${site.legalName}). ${article.kind}${article.source ? `, ${article.source}` : ''}, ${article.publishedLabel}.\n\n${articleMarkdown(bodies[article.slug])}`
  }
  if (route.page === 'research') return `# Deriv8 Research\n\n${metaOf(route).description}\n\n${articles.map(article =>
    `## [${article.title}](${site.url}/research/${article.slug})\n\n${article.subtitle}\n\n${article.summary}\n\nBy ${article.author}, ${article.publishedLabel}. ${article.minutes} min read.`).join('\n\n')}`
  if (route.page === 'contact') return `# Contact Deriv8\n\nHave questions or feedback, or want to see Play-E run one of your workflows? Send a message with the form at ${site.url}/contact and the team will get back to you as soon as possible.\n\n${list([
    `Email: ${site.email}`, `Locations: ${site.locations.join(' and ')}`, `Request a demo: ${site.url}/contact?subject=demo`])}`
  return [
    `# ${site.name} ${site.product}: Deterministic AI, built for enterprise`,
    heroDescription,
    '## How Play-E works',
    'Play-E uses grounded experiential intelligence to turn observed actions into reusable state diagrams. It observes an expert at work, captures the sequence, generalizes it to new variations, and executes it on demand. Its execution engine doesn’t require a neural network and can run on a standard workstation.',
    list(differentiators.map(([, label, text]) => `**${label}.** ${text}`)),
    '## Solutions',
    list(solutions.map(([label, heading, text]) => `**${label}: ${heading}** ${text}`)),
    '## Benchmarks',
    'These results come from Deriv8’s presentation. Each reflects a specific task, demonstration, or hybrid configuration, not a guarantee for every workload.',
    list(results.map(({ value, label, description, context }) => `**${value}, ${label}.** ${description} (${context})`)),
    '## Getting started',
    list(steps.map(([label, note]) => `**${label}.** ${note}`)),
    '## Company',
    `${site.legalName} brings together AI research, enterprise systems engineering, and finance. Its first focus is enterprise data orchestration: helping teams make fragmented data usable without relying on an LLM to run the workflow. The team is based in ${site.locations.join(' and ')}.`,
    list(daylightPeople.map(([name, role]) => `${name}, ${role}`)),
    '## Frequently asked questions',
    ...faq.map(([question, answer]) => `### ${question}\n\n${answer}`),
    '## Contact',
    `Request a demo or send a message at ${site.url}/contact, or email ${site.email}.`,
  ].join('\n\n')
}

const fileOf = (route: Route) => pathOf(route) === '/' ? 'index' : pathOf(route).slice(1)

/** Every public page: the file it is written to, its <head> tags, its HTML and its Markdown. */
export function pages(indexable: boolean) {
  return routes().map(route => ({
    file: fileOf(route),
    /** The source file whose code takes the page over in the browser, so the build can ask for it early. */
    entry: route.page === 'home' ? 'src/App.tsx' : 'src/site/Pages.tsx',
    head: [...headTags(metaOf(route), indexable), `<link rel="alternate" type="text/markdown" href="${site.url}/${fileOf(route)}.md">`],
    html: renderToString(route.page === 'home' ? <OptionHome option={defaultOption} /> : <Pages route={route} option={defaultOption} menu={false} />),
    markdown: `${markdownOf(route)}\n`,
  }))
}

// Search and assistant crawlers, named so that a future site-wide rule cannot shut them out by accident.
const crawlers = ['Googlebot', 'Bingbot', 'Applebot', 'DuckDuckBot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Amazonbot', 'Meta-ExternalAgent', 'MistralAI-User', 'CCBot']
// Single-file copies of the design options, shared by email. They repeat the homepage.
const rules = 'Allow: /\nDisallow: /share/'

/** The plain-text files at the site's root that crawlers and assistants look for. */
export function files(today: string): Record<string, string> {
  const all = routes()
  const link = (route: Route) => `[${metaOf(route).title.split(' | ')[0]}](${site.url}/${fileOf(route)}.md): ${metaOf(route).description}`
  const about = `${site.name} (${site.legalName}) builds ${site.product}, deterministic AI for enterprise workflows. ${heroDescription}`
  return {
    'robots.txt': `# ${site.name}: search engines and AI assistants are welcome.\nUser-agent: *\n${rules}\n\n${crawlers.map(name => `User-agent: ${name}`).join('\n')}\n${rules}\n\nSitemap: ${site.url}/sitemap.xml\n`,
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map(route =>
      `  <url><loc>${site.url}${pathOf(route)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`,
    'llms.txt': [
      `# ${site.name}`, `> ${about}`,
      `Key facts: Play-E learns a workflow by observing an expert, captures it as a reusable state diagram, and executes it on demand with results traceable to source data. It works alongside LLMs rather than replacing them. Contact: ${site.email}. Locations: ${site.locations.join(' and ')}.`,
      '## Pages', list(all.filter(({ page }) => page === 'home' || page === 'contact').map(link)),
      '## Research', list(all.filter(({ page }) => page === 'research' || page === 'article').map(link)),
      '## Optional', `- [Full text of every page](${site.url}/llms-full.txt): all of the above in one file`,
    ].join('\n\n') + '\n',
    'llms-full.txt': all.map(route => `<!-- ${site.url}${pathOf(route)} -->\n\n${markdownOf(route)}`).join('\n\n---\n\n') + '\n',
  }
}
