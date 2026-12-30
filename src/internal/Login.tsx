import { useMemo } from 'react'
import Deriv8Logo from '../Deriv8Logo'
import LogoRings from '../LogoRings'
import { field, label, primary } from './ui'

/**
 * The sign-in screen in front of the CRM. It is a mock: nothing typed here is checked,
 * sent or stored, and OK always continues. Real access control needs a server.
 */
export default function Login({ onDone }: { onDone: () => void }) {
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  return <div className="narrative tone-daylight crm crm-login grid place-items-center px-5 py-10 sm:px-8">
    <main className="grid w-full max-w-[60rem] items-center gap-x-20 gap-y-8 md:grid-cols-[minmax(0,24rem)_1fr]">
      <div className="mx-auto w-32 md:order-last md:w-full md:max-w-88" aria-hidden="true"><LogoRings paused={false} still={still} rise /></div>
      <form noValidate autoComplete="off" onSubmit={event => { event.preventDefault(); onDone() }} className="grid gap-4">
        <Deriv8Logo className="h-6" darkInk />
        <div className="mt-4">
          <h1 className="text-[clamp(2rem,4vw,2.75rem)] leading-[1.05] font-medium tracking-[-.03em]">Sign in</h1>
          <p className="mt-2 text-[1.0625rem] text-(color:--e-muted)">Deriv8 CRM, for the team.</p>
        </div>
        <label className="mt-2 grid gap-1.5"><span className={label}>Email</span><input type="email" name="email" autoFocus placeholder="name@deriv8.ai" className={field} /></label>
        <label className="grid gap-1.5"><span className={label}>Password</span><input type="password" name="password" className={field} /></label>
        <button type="submit" className={`${primary} mt-2 !w-full`}>OK</button>
      </form>
    </main>
  </div>
}
