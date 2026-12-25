/** One requestAnimationFrame loop shared by every animation on the page. */
type Listener = (elapsedSeconds: number) => void

const listeners = new Set<Listener>()
let frame = 0
let last = 0

function tick(now: number) {
  // A long gap (hidden tab, slow frame) must not make the figure jump.
  const elapsed = Math.min((now - last) / 1000, 0.1)
  last = now
  for (const listener of [...listeners]) listener(elapsed)
  frame = listeners.size > 0 ? requestAnimationFrame(tick) : 0
}

function start() {
  if (frame || listeners.size === 0 || document.hidden) return
  last = performance.now()
  frame = requestAnimationFrame(tick)
}

function onVisibility() {
  if (document.hidden) {
    cancelAnimationFrame(frame)
    frame = 0
  } else {
    start()
  }
}

export function onTick(listener: Listener) {
  if (listeners.size === 0) document.addEventListener('visibilitychange', onVisibility)
  listeners.add(listener)
  start()
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      document.removeEventListener('visibilitychange', onVisibility)
      cancelAnimationFrame(frame)
      frame = 0
    }
  }
}
