import { useEffect, useState } from 'react'
import { emailAddress, pageLink, site } from './site'

/** True once someone moves a pointer, touches the screen or presses a key: things a program collecting addresses does not do. */
function useVisitor() {
  const [present, setPresent] = useState(false)
  useEffect(() => {
    const signs = ['pointermove', 'pointerdown', 'touchstart', 'keydown'] as const
    const arrive = () => setPresent(true)
    signs.forEach(sign => window.addEventListener(sign, arrive, { once: true, passive: true }))
    return () => signs.forEach(sign => window.removeEventListener(sign, arrive))
  }, [])
  return present
}

/**
 * Deriv8's email address, shown to people and kept from programs that collect addresses for spam.
 * The page's HTML never holds the address: its two halves sit in separate attributes and the
 * stylesheet draws them together on screen, with the link leading to the contact form. Once a
 * person is clearly present, it becomes ordinary text and an email link, so it can be copied and clicked.
 */
export default function Email({ className = '', subject = '' }: { className?: string; subject?: string }) {
  const present = useVisitor()
  const [user, domain] = site.mailbox
  if (!present) return <a href={pageLink('/contact')} aria-label="Email Deriv8" data-user={user} data-domain={domain} className={`email ${className}`} />
  return <a href={`mailto:${emailAddress()}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`} className={className}>{emailAddress()}</a>
}
