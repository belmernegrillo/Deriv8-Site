// Keep this function self-contained: the standalone page embeds the same implementation.
export function mountEnterpriseReveal(root: HTMLElement | null) {
  if (!root || typeof IntersectionObserver === 'undefined' || typeof Element.prototype.animate !== 'function') return
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (preference.matches) return
  const active = new Map<Element, Animation>()
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue
      observer.unobserve(target)
      if (preference.matches || target.closest(':target') || target.contains(document.activeElement)) continue

      const dots = target.getAttribute('data-scroll-reveal') === 'dots'
      const animation = target.animate(
        dots
          ? [{ backgroundPositionY: '9px', opacity: 0.74 }, { backgroundPositionY: '0px', opacity: 1 }]
          : [{ transform: 'translateY(14px)', opacity: 0.64 }, { transform: 'translateY(0)', opacity: 1 }],
        { duration: dots ? 480 : 400, easing: 'cubic-bezier(0.22, 0.55, 0.35, 1)' },
      )
      active.set(target, animation)
      animation.onfinish = () => { active.delete(target) }
    }
  }, { rootMargin: '0px 0px -24px 0px' })

  for (const target of root.querySelectorAll('[data-scroll-reveal]')) {
    if (target.getBoundingClientRect().top >= window.innerHeight) observer.observe(target)
  }

  const onFocus = () => {
    for (const [target, animation] of active) {
      if (target.contains(document.activeElement)) {
        animation.cancel()
        active.delete(target)
      }
    }
  }
  const stop = () => {
    observer.disconnect()
    for (const animation of active.values()) animation.cancel()
    active.clear()
  }
  const onPreferenceChange = () => { if (preference.matches) stop() }
  preference.addEventListener('change', onPreferenceChange)
  root.addEventListener('focusin', onFocus)
  return () => {
    stop()
    preference.removeEventListener('change', onPreferenceChange)
    root.removeEventListener('focusin', onFocus)
  }
}
