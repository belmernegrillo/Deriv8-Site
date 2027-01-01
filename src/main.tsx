import React from 'react'
import ReactDOM from 'react-dom/client'
import { applyHead } from './site/head'
import { basePath, metaOf, routeOf } from './site/site'
import './index.css'

// Each page loads only its own code. The published site already holds every public page's
// content as HTML, which stays on screen until that code is ready to take over.
const path = window.location.pathname.slice(basePath.length).replace(/\/$/, '')
const route = routeOf(path)
const hidden = path === 'internal' || path === 'hero-lab'
const page = path === 'internal' ? import('./internal/CrmPage')   // The internal CRM. It is not linked from the site.
  : path === 'hero-lab' ? import('./HeroLab')
  : route.page === 'home' || route.page === 'missing' ? import('./App')
  : import('./site/Pages').then(({ default: Pages }) => ({ default: () => <Pages route={route} /> }))

if (hidden) document.head.insertAdjacentHTML('beforeend', '<meta name="robots" content="noindex, nofollow">')
else applyHead(metaOf(route))

page.then(({ default: Page }) => {
  const root = document.getElementById('root')!
  root.removeAttribute('data-prerendered')
  ReactDOM.createRoot(root).render(<React.StrictMode><Page /></React.StrictMode>)
})
