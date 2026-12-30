import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import HeroLab from './HeroLab'
import './index.css'

const path = window.location.pathname.replace(/\/$/, '')
const isHeroLab = path === `${import.meta.env.BASE_URL}hero-lab`
// The internal CRM lives at /internal. It is not linked from the site and loads its own code only there.
const Crm = path === `${import.meta.env.BASE_URL}internal` ? React.lazy(() => import('./internal/CrmPage')) : null

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {Crm ? <React.Suspense fallback={null}><Crm /></React.Suspense> : isHeroLab ? <HeroLab /> : <App />}
  </React.StrictMode>,
)
