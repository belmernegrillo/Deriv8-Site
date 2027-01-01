import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import OptionHome from '../src/site/OptionHome'
import '../src/index.css'

// One design option as a page of its own, with no options menu. The export script
// builds this once and writes one HTML file per option, each naming its option here.
declare global {
  interface Window { __DERIV8_OPTION__?: string }
}

function Page({ option }: { option: string }) {
  const [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setStill(query.matches)
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])
  return <OptionHome option={option} reducedMotion={still} />
}

createRoot(document.getElementById('root')!).render(<StrictMode><Page option={window.__DERIV8_OPTION__ ?? 'path-orbit'} /></StrictMode>)
