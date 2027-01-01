import { useState } from 'react'
import GovernancePreview, { governanceScreens } from './GovernancePreview'
import Deriv8Logo from './Deriv8Logo'
import Email from './site/Email'
import { pageLink } from './site/site'

export const homeLinks = [
  ['Our Difference', '#our-difference'],
  ['Why Play-E™', '#why-play-e'],
  ['About', '#about'],
  ['Contact Us', '#contact'],
] as const

const features = [
  ['Deterministic Outcomes', 'Unlike LLMs, Play-E AI™ operates on a deterministic engine, providing safe, auditable, and repeatable decisions. This eliminates hallucinations, disturbing comments, or lies.'],
  ['No Training Data Required', 'Play-E AI™ learns and retains workflows by "watching" knowledge workers\' activities and network traffic without needing training data. This ensures complete data privacy with no risk of information leakage.'],
  ['Built-in Governance', 'The platform features inherent governance and policy enforcement, unifying compliance and preventing non-compliant behavior. Traceability, policy, and governance are core features.'],
  ['Real-time Adaptation', 'It autonomously updates its knowledge base as changes occur, adapting to enterprise operational fingerprints without retraining.'],
]

const governance = [
  'AI unifies compliance across departments and prevents non-compliant behavior before it happens.',
  'Continuously adapts to enterprise operations without retraining and seamlessly integrates with existing infrastructure, enabling rapid deployment of new applications.',
  'Reduces costs of investigations and legal procedures with traceability tools, unifying compliance and ensuring accountability.',
  'Ensures complete data privacy with no information leakage. Forms the core of a Unified AI-Driven Cybersecurity Platform, creating a safe environment for new agents and applications.',
]

const comparison = [
  ['Play-E AI™', [
    'Real-time self-learning & adaptation.', 'Deterministic outcomes.', 'Auditable and traceable.',
    'Built-In Governance and Policy Enforcement.', 'Real-time performance in milliseconds for many tasks.', 'Harmonizing different data formats.',
  ]],
  ['Manual Coded Solutions', [
    'No real-time learning without high cost in programming time & money!', 'Possible in specific ML techniques, pre-determined through exhaustive analysis.',
    'In general, not traceable or auditable without tremendous cost in programming and only works with specific ML techniques.', 'Cannot do real-time policy or governance making them, almost useless for these tasks.',
    'Only in specific cases can results be real-time.', 'Not inherently capable of translating data formats in real-time.',
  ]],
  ['LLMs', [
    'Training Data dependence & leakage.', 'Hallucinations & unpredictable outputs.', 'Non-traceable logic process. Different answers every time.',
    'Cannot do real-time policy or governance making, them almost useless for these tasks.', 'Minutes to do what Play-E can do in ms making many tasks impossible.', 'No chance! Takes forever.',
  ]],
] as const

const team = [
  ['Steve Taylor', 'Founder & Chief Scientist', 'A pioneering leader in AI and Synthetic Sentience, Steve is known for his research in Artificial General Intelligence (AGI). His career spans C-level roles where he led major product developments and opened $100M growth channels. He brings deep expertise in systems, causality, and CPU design.', 'steve-taylor'],
  ['Kartik Gada', 'Co-Founder & CFO', 'A recognized AI thought leader and Stanford instructor, Kartik is a finance executive with 20 years of experience. As CFO, he specializes in financial strategy for tech companies, with deep expertise in capital raising, M&A, and financial modeling to guide AI startups to Unicorn status.', 'kartik-gada'],
  ['Steve Van Natta', 'VP of Engineering & Product', 'An expert in many areas of software development, "Van" brings architectural expertise with extensive product design in databases, platform structure, memory management, data structure organization and many areas of system design. He has both led teams and been an individual contributor in current and past companies.', 'steve-van-natta'],
  ['Hope Knapp', 'VP of Marketing', 'Hope is a seasoned Marketing leader and CEO with 25+ years of experience across technical fields, specializing in positioning, branding, sales, and product definition for tech companies. An expert in crafting marketing messaging that drives sales, she is also an accomplished singer/songwriter and Berklee School of Music graduate.', 'hope-knapp'],
  ['Shalu Maheshwari', 'Corporate Counsel - IP Litigation Attorney', 'Shalu is a highly experienced legal and business strategist with a demonstrated history of successful outcomes for clients in the Legal Sector. Strong entrepreneurship professional with significant expertise in Complex Agreements and Licensing, Trials, Intellectual Property Strategy, and Patent Litigation, Extensive experience working with start-ups guiding them through their legal, business, and strategic issues.', 'shalu-maheshwari'],
]

const trademarks = 'Deriv8AGI Inc. | Deriv8™, Deriv8AGI™, Play-E™, Play-E AI™, are all trademarks of Deriv8AGI Inc.'
const wrap = 'mx-auto w-full max-w-[1320px] px-5 sm:px-9 lg:px-[5.15vw]'
const section = 'relative isolate border-t border-[#29213c] py-16 sm:py-23 lg:py-28'
const heading = 'text-[clamp(36px,5.9vw,82px)] font-semibold leading-[.99] tracking-[-.052em] text-balance'
const body = 'text-base leading-relaxed text-[#d0c3df] sm:text-lg'
const arrowLink = 'inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-[#645084] bg-[#1b1330] px-5 text-sm font-medium text-[#f2e4ff] hover:border-[#bc9df9] hover:bg-[#2a1b45]'

function Eyebrow({ children }: { children: string }) {
  return <p className="mb-5 flex items-center gap-3 font-mono text-sm tracking-[.13em] text-[#ccafff] uppercase">
    <span aria-hidden="true" className="size-1.5 rounded-full bg-[#c2a1ff] shadow-[0_0_10px_#a880ff]" />{children}
  </p>
}

function ArrowIcon({ direction = 'right' }: { direction?: 'left' | 'right' | 'up' }) {
  return <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" className={direction === 'left' ? 'rotate-180' : direction === 'up' ? '-rotate-90' : ''}>
    <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

function Photo({ name, alt, className, fallbackClassName = '' }: { name: string; alt: string; className: string; fallbackClassName?: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <span className={`grid place-items-center bg-[#1c1531] p-3 text-center text-sm text-[#e0d4f3] ${className} ${fallbackClassName}`}>{alt || 'Image unavailable'}</span>
  return <img src={`/deriv8/${name}.webp`} alt={alt} onError={() => setFailed(true)} loading="lazy" decoding="async" className={className} />
}

function GridTexture({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle,#b8a0e977_1px,transparent_1.3px)] [background-size:24px_24px] ${className}`} />
}

function GovernanceGallery() {
  const [index, setIndex] = useState(0)
  const shift = (amount: number) => setIndex((i) => (i + amount + governanceScreens.length) % governanceScreens.length)
  return <figure aria-label="Governance dashboard previews" className="min-w-0 self-start overflow-hidden rounded-xl border border-[#645084] bg-[#110c21] shadow-[0_18px_60px_#06040d80]">
    <GovernancePreview index={index} />
    <figcaption className="flex items-center justify-between gap-2 border-t border-[#403059] px-3 py-2 sm:px-4">
      <span aria-live="polite" aria-atomic="true" className="text-sm leading-snug text-[#e4d3f5]">
        <span className="mr-2 font-mono text-[#d6c2ed]">0{index + 1} / 0{governanceScreens.length}</span>
        <span className="block sm:inline">Dashboard <span className="sr-only">— {governanceScreens[index].label}</span></span>
      </span>
      <div className="flex gap-2">
        {([-1, 1] as const).map((value) => <button key={value} type="button" aria-label={value < 0 ? 'Previous dashboard screen' : 'Next dashboard screen'} onClick={() => shift(value)}
          className="grid size-11 cursor-pointer place-items-center rounded-full border border-[#645084] text-[#f2e4ff] hover:bg-[#2a1b45]">
          <ArrowIcon direction={value < 0 ? 'left' : 'right'} />
        </button>)}
      </div>
    </figcaption>
  </figure>
}

export default function HomeContent() {
  return <>
    <section id="our-difference" tabIndex={-1} className={`${section} bg-[radial-gradient(ellipse_at_85%_0%,#2b1a49,transparent_61%)]`}>
      <GridTexture className="[mask-image:linear-gradient(to_left,#0008,transparent_68%)]" />
      <div className={wrap}>
        <Eyebrow>Our Difference</Eyebrow>
        <div className="grid gap-6 lg:grid-cols-[1fr_.9fr] lg:items-end lg:gap-20">
          <h2 className={heading}>We’ve cracked the code.</h2>
          <div className={`${body} grid gap-3`}>
            <p>Play-E’s core is a <strong className="font-semibold text-[#eee1ff]">Hierarchical Reasoning Model (HRM)</strong> that drives actionable intelligence from fragmented data.</p>
            <p>Reasoning, the process of devising and executing complex goal-oriented action sequences, remains a critical challenge in AI.</p>
            <p>Play-E AI™ delivers real-time, self-learning AI for Data Transformation at the Enterprise Orchestration level.</p>
          </div>
        </div>
        <div className="mt-10 grid gap-3 sm:mt-14 sm:grid-cols-2 xl:grid-cols-4">
          {features.map(([label, text], i) => <article key={label} className="rounded-xl border border-[#403059] bg-[#140e25] p-5 sm:p-6">
            <div aria-hidden="true" className="mb-7 flex items-center gap-2 font-mono text-sm text-[#d0b2ff]">
              <span className="size-2 rounded-full bg-[#b38dfb] shadow-[0_0_12px_#a777ff]" /><span className="h-px w-7 bg-[#7657a7]" />0{i + 1}
            </div>
            <h3 className="mb-3 text-xl font-semibold tracking-tight">{label}</h3>
            <p className="text-base leading-relaxed text-[#d0c3df]">{text}</p>
          </article>)}
        </div>
      </div>
    </section>

    <section id="governance" className={`${section} bg-[#100c20]`}>
      <GridTexture className="[mask-image:radial-gradient(ellipse_at_75%_50%,#0009,transparent_62%)]" />
      <div className={`${wrap} grid gap-8 lg:grid-cols-[1fr_.95fr] lg:gap-14`}>
        <div>
          <Eyebrow>You are in control.</Eyebrow>
          <h2 className={`${heading} lg:text-[clamp(36px,4.6vw,65px)]`}>Built-in governance and policy management.</h2>
          <p className={`${body} mt-5`}>Play-E AI™ Platform solves critical problems for IT/Data managers, making their lives easier by enhancing trust, control, and efficiency:</p>
          <ol className="my-6 divide-y divide-[#3a2b51] border-y border-[#3a2b51]">
            {governance.map((text, i) => <li key={text} className="grid grid-cols-[2.3rem_1fr] gap-2 py-3.5 text-base leading-relaxed text-[#d0c3df]">
              <span aria-hidden="true" className="font-mono text-sm text-[#d5baff]">0{i + 1}</span>{text}
            </li>)}
          </ol>
          <a href="#why-play-e" className={arrowLink}>Discover More <ArrowIcon /></a>
        </div>
        <GovernanceGallery />
      </div>
    </section>

    <section id="why-play-e" tabIndex={-1} className={`${section} bg-[radial-gradient(ellipse_at_30%_45%,#23143c,transparent_70%)]`}>
      <div className={wrap}>
        <Eyebrow>Why Play-E™</Eyebrow>
        <h2 className={heading}>Why Choose Play-E?</h2>
        <p className={`${body} mt-5 max-w-[68ch]`}>The current generation of LLMs and conventional AIs are fundamentally problematic for core enterprise IT applications due to inherent risks and unreliability. For many business use cases, LLMs are overkill as well as being too expensive &amp; too slow for practical use.</p>
        <a href="#comparison" className={`${arrowLink} mt-5`}>Discover More <ArrowIcon /></a>
        <div id="comparison" tabIndex={-1} className="mt-9 grid gap-3 md:grid-cols-3 md:grid-rows-[auto_repeat(6,auto)] md:gap-y-0">
          {comparison.map(([label, items], i) => <article key={label} className={`rounded-xl border md:row-span-7 md:grid md:grid-rows-subgrid ${i === 0 ? 'border-[#9b74d9] bg-[#25163d]' : 'border-[#403059] bg-[#140e25]'}`}>
            <h3 className="border-b border-[#514067] px-5 py-5 text-xl font-semibold sm:px-6">{label}</h3>
            <ul className="divide-y divide-[#403059] px-5 sm:px-6 md:row-span-6 md:grid md:grid-rows-subgrid">
              {items.map((item) => <li key={item} className="grid grid-cols-[.5rem_1fr] gap-3 py-3.5 text-base leading-relaxed text-[#ddd0e9]">
                <span aria-hidden="true" className={`mt-[.62em] size-1.5 rounded-full ${i === 0 ? 'bg-[#92f5df]' : 'bg-[#a68cbd]'}`} />{item}
              </li>)}
            </ul>
          </article>)}
        </div>
        <p className="mt-6 text-sm leading-relaxed text-[#bdafcf]">{trademarks}</p>
      </div>
    </section>

    <figure className={`${section} overflow-hidden bg-[#110b23] text-center`}>
      <Photo name="quote-network" alt="" className="pointer-events-none absolute inset-0 -z-20 size-full object-cover opacity-35" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,#100b23c7,#0d0919_85%)]" />
      <div className={wrap}>
        <blockquote className="mx-auto max-w-[29ch] text-[clamp(25px,4vw,55px)] leading-[1.13] font-medium tracking-[-.037em] text-balance">“In today's AI-driven world, enterprises are drowning in digital complexity — juggling thousands of applications that create a tangled web holding back innovation and competitiveness.”</blockquote>
        <figcaption className="mx-auto mt-6 max-w-[54ch] text-base leading-relaxed text-[#ddcfea]">
          <a href="https://www.linkedin.com/in/bernardmarr/overlay/about-this-profile/" className="inline-flex min-h-11 items-center font-semibold text-[#e0c5ff] underline underline-offset-4">Bernard Marr</a>
          <p>World-renowned futurist, board advisor and author of <cite>Generative AI in Practice: 100+ Amazing Ways Generative Artificial Intelligence is Changing Business and Society.</cite></p>
        </figcaption>
      </div>
    </figure>

    <section id="about" tabIndex={-1} className={section}>
      <div className={wrap}>
        <Eyebrow>About</Eyebrow>
        <h2 className={heading}>50+ years of deep AI experience.</h2>
        <p className={`${body} mt-5`}>Meet the management team — where AI expertise meets enterprise reality.</p>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {team.map(([name, role, bio, image]) => <article key={name} className="grid content-start rounded-xl border border-[#403059] bg-[#140e25] p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-4">
              <Photo name={image} alt="" className="size-18 shrink-0 rounded-lg border border-[#725499] object-cover" fallbackClassName="text-xs" />
              <div><h3 className="text-xl font-semibold tracking-tight">{name}</h3><p className="mt-1 text-sm leading-snug text-[#d7baff]">{role}</p></div>
            </div>
            <p className="text-base leading-relaxed text-[#d0c3df]">{bio}</p>
          </article>)}
        </div>
      </div>
    </section>

    <section id="contact" tabIndex={-1} className={`${section} overflow-hidden bg-[#130c24]`}>
      <Photo name="contact-network" alt="" className="pointer-events-none absolute inset-0 -z-20 size-full object-cover opacity-40 sm:left-auto sm:w-3/4" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#130c24_12%,#130c24e8_44%,#130c2455)]" />
      <GridTexture className="[mask-image:linear-gradient(to_left,#0007,transparent_60%)]" />
      <div className={wrap}>
        <h2 className={heading}>Connect with us</h2>
        <p className={`${body} mt-5 max-w-[54ch]`}>Schedule a quick call to learn how Deriv8 can turn your fragmented data across hundreds or thousands of disconnected sources, spanning departments, systems, and geographies into a powerful advantage.</p>
        <a href={pageLink('/contact')} className="mt-7 inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-[#b58af0] bg-[#d8baff] px-5 text-sm font-semibold text-[#1c102a] hover:bg-[#ead8ff] focus-visible:outline-[#e9d6ff]">Contact Us <ArrowIcon /></a>
        <p className="mt-5 text-base text-[#d0c3df]">contact email: <Email className="inline-flex min-h-11 items-center text-[#f1dfff] underline underline-offset-4" subject="Inquiry from Deriv8 website" /></p>
      </div>
    </section>

    <footer className="border-t border-[#302242] bg-[#0a0713] py-9">
      <div className={wrap}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <a href="#home" className="inline-flex min-h-11 items-center gap-2" aria-label="Deriv8, back to top"><Deriv8Logo className="h-[17px]" /><ArrowIcon direction="up" /></a>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5">
            {homeLinks.slice(0, 3).map(([label, target]) => <a key={target} href={target} className="inline-flex min-h-11 items-center text-sm text-[#dfceef] hover:underline">{label}</a>)}
          </nav>
        </div>
        <p className="mt-5 border-t border-[#302242] pt-5 text-sm leading-relaxed text-[#bdafcf]">{trademarks} <span className="block">All Rights Reserved</span></p>
      </div>
    </footer>
  </>
}
