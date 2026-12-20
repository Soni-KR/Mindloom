import { useSyncExternalStore } from 'react'
const query = '(prefers-reduced-motion: reduce)'
function subscribe(callback: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {}

  const media = window.matchMedia(query)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}
function snapshot() {
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function'
    ? window.matchMedia(query).matches
    : false
}
/** Device preference stays reactive when changed while the application is open. */
export function useSystemReducedMotion() {
  return useSyncExternalStore(subscribe, snapshot, () => false)
}
