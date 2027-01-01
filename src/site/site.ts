// What the whole site knows about itself: its address, its pages, and the facts search
// engines and AI assistants read. Pages, the document head and the build all draw on this file.
import { versions, type Version } from '../VersionOptions'
import { articles, type Article } from './research/articles'

export const site = {
  name: 'Deriv8',
  legalName: 'Deriv8AGI Inc.',
  product: 'Play-E',
  /** The public address. Canonical links, the sitemap and social cards are built from it. */
  url: 'https://deriv8.ai',
  /** The two halves of the contact address. They are kept apart so the address appears nowhere in the site's files. */
  mailbox: ['info', 'deriv8.ai'],
  locations: ['Portland', 'San Francisco'],
  socialImage: '/deriv8/social-card.png',
}

/** The contact address, put together only in a visitor's browser. Pages show it with the Email component. */
export const emailAddress = () => site.mailbox.join(String.fromCharCode(8 * 8))

// ---- Pages and links ----

export type Route = { page: 'home' } | { page: 'contact' } | { page: 'research' } | { page: 'article'; article: Article } | { page: 'missing' }

/** The path the site is served under, with a closing slash. A published build may give a full address as its base. */
export const basePath = (() => {
  try { return new URL(import.meta.env.BASE_URL, 'https://deriv8.ai').pathname } catch { return '/' }
})()

/** Which page an address asks for. `path` is the part after the base, such as `research/some-article`. */
export function routeOf(path: string): Route {
  const [first = '', second, ...rest] = path.replace(/\.html$/, '').split('/').filter(Boolean)
  if (!first) return { page: 'home' }
  if (first === 'contact' && !second) return { page: 'contact' }
  if (first === 'research' && !second) return { page: 'research' }
  const article = first === 'research' && !rest.length ? articles.find(({ slug }) => slug === second) : undefined
  return article ? { page: 'article', article } : { page: 'missing' }
}
/** A page's address on the site. An address that names no page is answered with the homepage. */
export const pathOf = (route: Route) => route.page === 'contact' ? '/contact' : route.page === 'research' ? '/research'
  : route.page === 'article' ? `/research/${route.article.slug}` : '/'
/** Every page that has an address of its own, in the order the sitemap lists them. */
export const routes = (): Route[] => [{ page: 'home' }, { page: 'contact' }, { page: 'research' }, ...articles.map(article => ({ page: 'article' as const, article }))]

const optionNumber = (version: Version) => versions.find(({ id }) => id === version)?.label.match(/^Option (\d+)/)?.[1]
/** The design option a link asked for with ?option=7, if any. */
export const askedVersion = (): Version | undefined => {
  if (typeof window === 'undefined') return undefined
  const asked = new URLSearchParams(window.location.search).get('option')
  return asked ? versions.find(({ label }) => label.startsWith(`Option ${asked} `))?.id : undefined
}
/**
 * A link to another page of the site. While someone is reviewing a design option other than
 * the first, the link carries that option along, so the next page wears the same design.
 */
export function pageLink(path: string, query: Record<string, string> = {}) {
  const asked = askedVersion()
  const number = asked && optionNumber(asked)
  const search = new URLSearchParams({ ...(number ? { option: number } : {}), ...query }).toString()
  const [page, hash] = path.split('#')
  // A design option saved as a single file and opened from a folder has no site around it, so it links to the public one.
  const root = typeof window !== 'undefined' && window.location.protocol === 'file:' ? `${site.url}/` : basePath
  return `${root}${page.replace(/^\//, '')}${search ? `?${search}` : ''}${hash ? `#${hash}` : ''}`
}
/** Keeps the address in step with the design option on screen, so links and reloads keep it. */
export function rememberVersion(version: Version, first: Version) {
  const url = new URL(window.location.href)
  const number = optionNumber(version)
  if (version === first || !number) url.searchParams.delete('option'); else url.searchParams.set('option', number)
  window.history.replaceState(window.history.state, '', url)
}

// ---- Questions people ask ----

/** Shown on the homepage and published as structured data. Every answer restates what the page already says. */
export const faq = [
  ['What is Play-E?', 'Play-E is Deriv8’s deterministic AI for enterprise workflows. It learns how your teams work, then runs those workflows on demand, so you get repeatable answers you can trace to the source without using an LLM for the data work.'],
  ['What does deterministic AI mean?', 'Deterministic AI returns the same result for the same input and workflow state. Play-E runs captured workflows as state diagrams instead of asking a language model to reconstruct the logic each time, so a result can be repeated and checked.'],
  ['How is Play-E different from an LLM such as GPT-4, Claude, or Gemini?', 'An LLM generates an answer each time it is asked. Play-E executes a workflow it has already captured, and its execution engine doesn’t require a neural network and can run on a standard workstation. The two work together: keep data access, joins, and verification on Play-E, and bring in an LLM for language, summarization, or open-ended reasoning when the workflow calls for it.'],
  ['How does Play-E learn a workflow?', 'Play-E observes an expert at work, captures the sequence, generalizes it to new variations, and executes it on demand. No labeled training set or manual rule encoding is required for the demonstrated workflow. In Deriv8’s SQL demonstration, Play-E observed three query-handling examples and generalized to more than 10,000 variations.'],
  ['How fast is Play-E, and how much can it reduce LLM token use?', 'In Deriv8’s reported comparison, Play-E completed a data manipulation task in 1 ms, versus 3–5 minutes for GPT-4, Claude, and Gemini on the same task. Deriv8 also reports 65% fewer LLM tokens when Play-E handles 70% of the data work, rising to 92% when it handles all of it. These results reflect specific tasks and configurations, not a guarantee for every workload.'],
  ['Can Play-E’s results be audited?', 'Yes. Play-E records each step and traces results back to source data. A reviewer can replay a workflow to see how a decision was made, which suits functions such as financial reporting and compliance.'],
  ['What can an enterprise use Play-E for?', 'Play-E’s first focus is enterprise data orchestration: answering questions across fragmented data by querying existing sources in place, under the data owner’s permissions. It is also built to capture how a subject-matter expert handles a task so others can run it on demand, and to give reviewers a traceable result for governed decisions.'],
  ['How do we get started with Play-E?', 'Start with one high-value workflow. Deriv8 offers a fixed-price proof of concept using your enterprise data, then a pilot with defined success criteria, then rollout with ongoing support. Request a demo to begin.'],
] as const

// ---- What each page tells search engines and assistants ----

export type Meta = { title: string; description: string; path: string; type: 'website' | 'article'; index: boolean; data: object[] }

const organization = {
  '@type': 'Organization',
  '@id': `${site.url}/#organization`,
  name: site.name,
  legalName: site.legalName,
  url: `${site.url}/`,
  logo: `${site.url}/deriv8/deriv8-logo-light.png`,
  description: 'Deriv8 builds Play-E, deterministic AI that learns enterprise workflows and runs them on demand with repeatable, traceable results.',
  location: site.locations.map(name => ({ '@type': 'Place', name })),
  contactPoint: { '@type': 'ContactPoint', contactType: 'sales', url: `${site.url}/contact` },
}
const website = { '@type': 'WebSite', '@id': `${site.url}/#website`, name: site.name, url: `${site.url}/`, publisher: { '@id': organization['@id'] }, inLanguage: 'en' }
const crumbs = (...trail: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: trail.map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, item: `${site.url}${path}` })),
})

export function metaOf(route: Route): Meta {
  const path = pathOf(route)
  const page = { url: `${site.url}${path}`, isPartOf: { '@id': website['@id'] }, inLanguage: 'en' }
  if (route.page === 'contact') return {
    title: 'Contact Deriv8 | Request a Play-E Demo', path, type: 'website', index: true,
    description: 'Send Deriv8 a message or request a Play-E demo. Tell us which workflow you’d like to make faster, more repeatable, or easier to audit.',
    data: [organization, { '@type': 'ContactPage', name: 'Contact Deriv8', ...page, about: { '@id': organization['@id'] } }, crumbs(['Home', '/'], ['Contact', path])],
  }
  if (route.page === 'research') return {
    title: 'Research | Deriv8', path, type: 'website', index: true,
    description: 'Position papers from Deriv8 on grounded experiential intelligence, the limits of large language models, and the design of safe machine intelligence.',
    data: [organization, {
      '@type': 'CollectionPage', name: 'Deriv8 Research', ...page,
      mainEntity: { '@type': 'ItemList', itemListElement: articles.map((article, index) => ({ '@type': 'ListItem', position: index + 1, name: article.title, url: `${site.url}/research/${article.slug}` })) },
    }, crumbs(['Home', '/'], ['Research', path])],
  }
  if (route.page === 'article') {
    const { article } = route
    return {
      title: `${article.title} | Deriv8 Research`, description: article.summary, path, type: 'article', index: true,
      data: [organization, {
        '@type': 'Article', headline: article.title, alternativeHeadline: article.subtitle, description: article.summary, ...page,
        mainEntityOfPage: `${site.url}${path}`, datePublished: article.published, wordCount: article.words, articleSection: article.kind,
        author: { '@type': 'Person', name: article.author, jobTitle: 'Founder & Chief Scientist', worksFor: { '@id': organization['@id'] } },
        publisher: { '@id': organization['@id'] }, image: `${site.url}${site.socialImage}`,
      }, crumbs(['Home', '/'], ['Research', '/research'], [article.title, path])],
    }
  }
  return {
    title: 'Deriv8 Play-E | Deterministic AI for Enterprise Workflows', path, type: 'website', index: true,
    description: 'Play-E learns how your teams work, then runs those workflows on demand. Get repeatable answers you can trace to the source, without using an LLM for the data work.',
    data: [organization, website, {
      '@type': 'SoftwareApplication', '@id': `${site.url}/#play-e`, name: site.product, applicationCategory: 'BusinessApplication', operatingSystem: 'Any', url: `${site.url}/`,
      description: 'Deterministic AI for enterprise workflows. Play-E observes how an expert handles a task, captures it as a reusable state diagram, and executes it on demand with results that can be traced to source data.',
      featureList: ['Deterministic execution', 'Auditable by design', 'Learns by observing', 'Works alongside LLMs'],
      publisher: { '@id': organization['@id'] },
    }, {
      '@type': 'FAQPage', '@id': `${site.url}/#questions`,
      mainEntity: faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })),
    }],
  }
}
