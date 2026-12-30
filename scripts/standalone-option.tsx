import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import EnterpriseHome from '../src/EnterpriseHome'
import NarrativeHome from '../src/NarrativeHome'
import PathHome from '../src/PathHome'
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
  if (option === 'path-home' || option === 'path-orbit') return <PathHome hybrid={option === 'path-orbit'} reducedMotion={still} versionControl={null} />
  if (option.startsWith('narrative-')) {
    const dark = option === 'narrative-rings-dark'
    const rings = option === 'narrative-rings' || dark
    const tone = option === 'narrative-paper' ? 'paper' : option === 'narrative-graphite' ? 'graphite' : 'daylight'
    return <NarrativeHome tone={tone} rings={rings} dark={dark} reducedMotion={still} versionControl={null} />
  }
  const light = option === 'enterprise-daylight'
  return <EnterpriseHome violet light={light} shader orbit reducedMotion={still} versionControl={null} />
}

createRoot(document.getElementById('root')!).render(<StrictMode><Page option={window.__DERIV8_OPTION__ ?? 'path-orbit'} /></StrictMode>)
