import { Arrow, primary, quiet, shell } from './Frame'
import { articles, type Article } from './research/articles'
import { bodies } from './research/bodies'
import { pageLink } from './site'

const byline = (article: Article) => `${article.publishedLabel} · ${article.minutes} min read`

/** The list of public articles. */
export function ResearchIndex() {
  return <div className={`${shell} py-14 sm:py-20 lg:py-24`}>
    <h1 className="text-[clamp(2.25rem,6vw,3.75rem)] leading-none font-medium tracking-[-.04em]">Research</h1>
    <p className="mt-6 max-w-[56ch] text-lg leading-relaxed text-(color:--e-muted)">Position papers from Deriv8 on grounded experiential intelligence, the limits of large language models, and the design of safe machine intelligence.</p>
    <ul className="mt-12 border-t border-(--e-lineStrong)">
      {articles.map(article => <li key={article.slug} className="border-b border-(--e-line)">
        <article className="grid gap-x-10 gap-y-3 py-9 md:grid-cols-[13rem_minmax(0,1fr)]">
          <p className="text-sm leading-relaxed text-(color:--e-muted) md:pt-1.5"><span className="block font-medium text-(color:--e-accent)">{article.kind}</span>{byline(article)}</p>
          <div>
            <h2 className="text-[clamp(1.5rem,2.8vw,2.125rem)] leading-tight font-medium tracking-[-.025em]">
              <a href={pageLink(`/research/${article.slug}`)} className="hover:text-(color:--e-accent)">{article.title}</a>
            </h2>
            <p className="mt-2 max-w-[60ch] text-lg leading-snug">{article.subtitle}</p>
            <p className="mt-3 max-w-[66ch] text-base leading-relaxed text-(color:--e-muted)">{article.summary}</p>
            <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-(color:--e-muted)">
              <span>By {article.author}</span>
              <a href={pageLink(`/research/${article.slug}`)} aria-label={`Read ${article.title}`} className={quiet}>Read the paper <Arrow /></a>
            </p>
          </div>
        </article>
      </li>)}
    </ul>
  </div>
}

/** One article: its title block, a list of sections to jump to, and the text. */
export function ResearchArticle({ article }: { article: Article }) {
  const others = articles.filter(({ slug }) => slug !== article.slug)
  return <article className={`${shell} py-12 sm:py-16 lg:py-20`}>
    <header className="max-w-[54rem]">
      <p className="text-sm font-medium text-(color:--e-accent)">{article.kind}{article.source ? ` · ${article.source}` : ''}</p>
      <h1 className="mt-4 text-[clamp(2.25rem,6.4vw,4.25rem)] leading-none font-medium tracking-[-.045em] text-balance">{article.title}</h1>
      <p className="mt-5 max-w-[44ch] text-[clamp(1.125rem,2.2vw,1.5rem)] leading-snug text-(color:--e-muted)">{article.subtitle}</p>
      <p className="mt-7 text-sm text-(color:--e-muted)">By <span className="font-medium text-(color:--e-text)">{article.author}</span> · <time dateTime={article.published}>{byline(article)}</time></p>
    </header>
    <div className="mt-10 grid gap-x-16 gap-y-8 border-t border-(--e-lineStrong) pt-10 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <nav aria-label="On this page" className="text-sm lg:sticky lg:top-8 lg:self-start">
        <p className="font-medium">On this page</p>
        <ol className="mt-3 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-1">
          {article.sections.map(({ id, title }) => <li key={id}><a href={`#${id}`} className="block py-1.5 leading-snug text-(color:--e-muted) hover:text-(color:--e-text)">{title}</a></li>)}
        </ol>
      </nav>
      <div className="min-w-0">
        <div className="article-body" dangerouslySetInnerHTML={{ __html: bodies[article.slug] }} />
        <aside className="mt-14 max-w-[44rem] border-t border-(--e-lineStrong) pt-8">
          {others.map(other => <p key={other.slug} className="mb-8">
            <span className="block text-sm text-(color:--e-muted)">Read next</span>
            <a href={pageLink(`/research/${other.slug}`)} className="mt-1 inline-block text-2xl leading-tight font-medium tracking-[-.02em] hover:text-(color:--e-accent)">{other.title}</a>
            <span className="mt-1 block max-w-[52ch] text-base text-(color:--e-muted)">{other.subtitle}</span>
          </p>)}
          <a href={pageLink('/contact')} className={primary}>Talk to Deriv8 <Arrow diagonal /></a>
        </aside>
      </div>
    </div>
  </article>
}
