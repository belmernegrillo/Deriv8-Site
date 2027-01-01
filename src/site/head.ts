import { site, type Meta } from './site'

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** The tags a page carries in its <head>. Both the build and the browser write exactly this list. */
export function headTags(meta: Meta, indexable = true): string[] {
  const url = `${site.url}${meta.path}`
  const image = `${site.url}${site.socialImage}`
  const tag = (attribute: 'name' | 'property', key: string, content: string) => `<meta ${attribute}="${key}" content="${escape(content)}">`
  return [
    `<title>${escape(meta.title)}</title>`,
    tag('name', 'description', meta.description),
    tag('name', 'robots', indexable && meta.index ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex, nofollow'),
    `<link rel="canonical" href="${url}">`,
    tag('property', 'og:site_name', site.name),
    tag('property', 'og:type', meta.type),
    tag('property', 'og:title', meta.title),
    tag('property', 'og:description', meta.description),
    tag('property', 'og:url', url),
    tag('property', 'og:image', image),
    tag('property', 'og:image:width', '1200'),
    tag('property', 'og:image:height', '630'),
    tag('property', 'og:image:alt', 'Deriv8 Play-E: Deterministic AI, built for enterprise.'),
    tag('name', 'twitter:card', 'summary_large_image'),
    tag('name', 'twitter:title', meta.title),
    tag('name', 'twitter:description', meta.description),
    tag('name', 'twitter:image', image),
    ...(meta.data.length ? [`<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': meta.data }).replace(/</g, '\\u003c')}</script>`] : []),
  ]
}

/** Puts a page's tags into the live document, replacing the ones from the page before. A site-wide robots rule is left as it is. */
export function applyHead(meta: Meta) {
  const robots = document.head.querySelector('meta[name="robots"]')
  document.head.querySelectorAll('title, meta[name="description"], link[rel="canonical"], meta[property^="og:"], meta[name^="twitter:"], script[type="application/ld+json"]')
    .forEach(node => node.remove())
  const holder = document.createElement('template')
  holder.innerHTML = headTags(meta).filter(tag => !robots || !tag.includes('name="robots"')).join('')
  document.head.append(holder.content)
}
