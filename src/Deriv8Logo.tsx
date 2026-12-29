import { useState } from 'react'

export default function Deriv8Logo({ className = '', darkInk = false }: { className?: string; darkInk?: boolean }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <span className={`shrink-0 font-semibold tracking-tight ${darkInk ? 'text-[#241734]' : 'text-white'}`}>Deriv8</span>
  return <img src={darkInk ? '/deriv8/deriv8-logo-light.png' : '/deriv8/deriv8-logo.png'} alt="Deriv8" width="480" height="106" onError={() => setFailed(true)}
    className={`block w-auto shrink-0 object-contain ${className}`} />
}
