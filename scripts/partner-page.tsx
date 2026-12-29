import { renderToStaticMarkup } from 'react-dom/server'
import EnterpriseHome from '../src/EnterpriseHome'
import { mountEnterpriseReveal } from '../src/enterprise-reveal'

export const revealScript = `(${mountEnterpriseReveal.toString()})(document.getElementById('enterprise-top'));`

export function renderPage() {
  return renderToStaticMarkup(<EnterpriseHome violet versionControl={null} />)
}
