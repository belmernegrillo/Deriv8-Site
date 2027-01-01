import { useState, type FormEvent } from 'react'
import { primary, quiet, shell } from './Frame'
import Email from './Email'
import { emailAddress, site } from './site'

// Where the form delivers messages. FormSubmit forwards each one to the address at the end of
// this link; the first message sent asks that inbox to confirm once, and the confirmation gives a
// private code that can replace the address here. To use another service, change this one line:
// the form posts its fields as JSON and expects a success reply.
const endpoint = () => `https://formsubmit.co/ajax/${emailAddress()}`

const subjects = ['General inquiry', 'Request a demo', 'Partnership', 'Investment', 'Press'] as const
type Sent = { state: 'idle' | 'sending' | 'failed' } | { state: 'sent'; name: string; email: string }

/** The message as an email draft, for when the form cannot deliver it. */
const draft = (data: Record<string, string>) => `mailto:${emailAddress()}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(
  `${data.message}\n\n${data.name}${data.phone ? `\n${data.phone}` : ''}`)}`

export default function ContactPage() {
  // A link such as /contact?subject=demo opens the form with that subject chosen.
  const asked = typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('subject') ?? ''
  const [subject, setSubject] = useState<string>(subjects.find(option => option.toLowerCase().includes(asked.toLowerCase()) && asked) ?? subjects[0])
  const [sent, setSent] = useState<Sent>({ state: 'idle' })
  const [fallback, setFallback] = useState('')

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, String(value).trim()]))
    setFallback(draft(data))
    setSent({ state: 'sending' })
    try {
      const response = await fetch(endpoint(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...data, _subject: `Deriv8 site: ${data.subject} from ${data.name}`, _template: 'table', _captcha: 'false' }),
      })
      const reply = await response.json().catch(() => null)
      if (!response.ok || String(reply?.success) !== 'true') throw new Error('The message was not accepted')
      form.reset()
      setSent({ state: 'sent', name: data.name.split(' ')[0], email: data.email })
    } catch {
      setSent({ state: 'failed' })
    }
  }

  return <div className={`${shell} grid gap-x-16 gap-y-10 py-14 sm:py-20 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:py-24`}>
    <div>
      <h1 className="text-[clamp(2.25rem,6vw,3.75rem)] leading-none font-medium tracking-[-.04em]">Contact us</h1>
      <p className="mt-6 max-w-[42ch] text-lg leading-relaxed text-(color:--e-muted)">Have questions or feedback? We’d love to hear from you. Fill out the form and our team will get back to you as soon as possible.</p>
      <dl className="mt-10 grid max-w-[26rem] gap-6 border-t border-(--e-lineStrong) pt-8 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-(color:--e-muted)">Email</dt>
          <dd className="mt-1"><Email className={`${quiet} min-h-0 text-base`} /></dd>
        </div>
        <div>
          <dt className="text-sm text-(color:--e-muted)">Location</dt>
          <dd className="mt-1 text-base">{site.locations.join(' and ')}</dd>
        </div>
      </dl>
    </div>

    <section aria-labelledby="message-title" className="rounded-2xl border border-(--e-line) bg-(--e-surface) p-6 shadow-[0_30px_90px_var(--e-panelShadow)] sm:p-9">
      {sent.state === 'sent' ? <div role="status" className="flex min-h-[22rem] flex-col items-start justify-center">
        <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-(--e-actionFill) text-(color:--e-actionText)">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m4 9.5 3.5 3.5L14 5.5" /></svg>
        </span>
        <h2 id="message-title" className="mt-6 text-2xl font-medium tracking-[-.02em]">Thanks, {sent.name}. Your message is on its way.</h2>
        <p className="mt-3 max-w-[44ch] text-base leading-relaxed text-(color:--e-muted)">We’ll reply to {sent.email} as soon as possible.</p>
        <button type="button" onClick={() => setSent({ state: 'idle' })} className={`${quiet} mt-6 cursor-pointer`}>Send another message</button>
      </div> : <form onSubmit={send} className="grid gap-5 sm:grid-cols-2">
        <h2 id="message-title" className="text-2xl font-medium tracking-[-.02em] sm:col-span-2">Send us a message</h2>
        <label className="field"><span>Full name</span><input name="name" autoComplete="name" required maxLength={120} /></label>
        <label className="field"><span>Contact phone <i>Optional</i></span><input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
        <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required maxLength={160} /></label>
        <label className="field"><span>Subject</span>
          <select name="subject" value={subject} onChange={event => setSubject(event.target.value)}>
            {subjects.map(option => <option key={option}>{option}</option>)}
          </select>
        </label>
        <label className="field sm:col-span-2"><span>How can we help you?</span><textarea name="message" required rows={6} maxLength={5000} placeholder="Type your message here." /></label>
        {/* Left empty by people. A program that fills every field gives itself away here. */}
        <input name="_honey" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 sm:col-span-2">
          <button type="submit" disabled={sent.state === 'sending'} className={`${primary} disabled:cursor-default disabled:opacity-60`}>{sent.state === 'sending' ? 'Sending…' : 'Send message'}</button>
          {sent.state === 'failed' && <p role="alert" className="text-sm leading-relaxed">
            We couldn’t send your message. <a href={fallback} className="font-medium underline underline-offset-4 hover:text-(color:--e-accent)">Send it by email instead</a>.
          </p>}
        </div>
      </form>}
    </section>
  </div>
}
