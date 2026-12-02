import { useEffect, useState } from 'react'

// iOS Safari doesn't resize the layout viewport when the on-screen keyboard
// opens — fixed bottom elements end up hidden behind it, and Safari then
// pan/scrolls the page erratically trying to reveal the focused input,
// which is the "jumpy zoomed-out" experience. The fix: measure the overlap
// through visualViewport and lift fixed composers by exactly that much.
//
// Returns keyboard overlap in px — 0 when the keyboard is closed.
export function useKeyboardOffset(): number {
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return

    const measure = () => {
      // overlap = how much of the layout viewport is covered at the bottom
      const overlap = Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
      // ignore tiny deltas from toolbar collapse — only the keyboard
      // shrinks the viewport by a large amount
      setOffset(overlap > 80 ? Math.round(overlap) : 0)
    }

    measure()
    vv.addEventListener('resize', measure)
    vv.addEventListener('scroll', measure)
    window.addEventListener('resize', measure)
    return () => {
      vv.removeEventListener('resize', measure)
      vv.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [])

  return offset
}
