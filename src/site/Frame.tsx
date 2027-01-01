import type { ReactNode } from 'react'
import Deriv8Logo from '../Deriv8Logo'
import type { Version } from '../VersionOptions'
import { pageLink } from './site'

// Each design option's look, for the pages beyond its homepage. Options 1 to 5 borrow the first option's.
const looks: Partial<Record<Version, { className: string; dark?: boolean }>> = {
  'narrative-rings': { className: 'narrative tone-daylight rings' },
  'narrative-rings-dark': { className: 'narrative tone-daylight rings dusk', dark: true },
  'narrative-daylight': { className: 'narrative tone-daylight' },
  'narrative-paper': { className: 'narrative tone-paper' },
  'narrative-graphite': { className: 'narrative tone-graphite', dark: true },
  'path-home': { className: 'narrative tone-path' },
  'path-orbit': { className: 'narrative tone-path path-daylight' },
  'enterprise-orbit': { className: 'orbit midnight', dark: true },
  'enterprise-daylight': { className: 'orbit daylight' },
}
export const lookOf = (version: Version) => looks[version] ?? looks['narrative-rings']!

export const shell = 'mx-auto w-full max-w-[1200px] px-5 sm:px-8'
export const primary = 'inline-flex min-h-11 w-fit cursor-pointer items-center justify-center gap-2 rounded-(--radius) bg-(--e-actionFill) px-5 text-sm font-medium text-(color:--e-actionText) hover:bg-(--e-actionHover)'
export const quiet = 'inline-flex min-h-11 w-fit items-center gap-2 text-sm font-medium text-(color:--e-text) underline decoration-(--e-lineAccent) underline-offset-[5px] hover:text-(color:--e-accent)'
const pill = 'inline-flex min-h-11 items-center gap-2 rounded-(--radius) border border-(--e-lineStrong) px-4 text-sm font-medium hover:bg-(--e-hover)'

export function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" className={diagonal ? '-rotate-45' : undefined}>
    <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

/** The header and footer around every page that is not a homepage, in the look of the design option on screen. */
export default function Frame({ version, versionControl, back, children }: { version: Version; versionControl: ReactNode; back: { label: string; path: string }; children: ReactNode }) {
  const { className, dark = false } = lookOf(version)
  return <div className={`pages ${className} flex min-h-svh flex-col bg-(--e-base) text-(color:--e-text)`}>
    <header className="border-b border-(--e-line)">
      <div className={`${shell} flex min-h-16 items-center justify-between gap-3`}>
        <a href={pageLink('/')} className="inline-flex min-h-11 shrink-0 items-center" aria-label="Deriv8 home"><Deriv8Logo className="h-5" darkInk={!dark} /></a>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {versionControl}
          <a href={pageLink(back.path)} className={pill}>
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 7H2m4-4L2 7l4 4" /></svg>
            {back.label}
          </a>
        </div>
      </div>
    </header>
    <main className="grow">{children}</main>
    <footer className="border-t border-(--e-line) py-6">
      <div className={`${shell} flex flex-wrap items-center justify-between gap-x-5 gap-y-2`}>
        <a href={pageLink('/')} className="flex min-h-11 items-center" aria-label="Deriv8 home"><Deriv8Logo className="h-4" darkInk={!dark} /></a>
        <p className="text-sm text-(color:--e-muted)">© {new Date().getFullYear()} Deriv8AGI Inc.</p>
        <a href={pageLink('/contact')} className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-(--e-lineAccent) underline-offset-4 hover:text-(color:--e-accent)">Contact us</a>
      </div>
    </footer>
  </div>
}
