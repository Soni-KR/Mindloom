let overlayPaused = false
export function questInterrupted() {
  return overlayPaused || document.visibilityState === 'hidden'
}
export function setQuestOverlayPaused(paused: boolean) {
  overlayPaused = paused
  document.dispatchEvent(new Event('ai4brain:quest-interruption'))
}
export function observeQuestInterruption(callback: () => void) {
  document.addEventListener('visibilitychange', callback)
  document.addEventListener('ai4brain:quest-interruption', callback)
  return () => {
    document.removeEventListener('visibilitychange', callback)
    document.removeEventListener('ai4brain:quest-interruption', callback)
  }
}
