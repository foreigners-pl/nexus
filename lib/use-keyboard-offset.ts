import { useEffect, useState } from 'react'

// iOS Safari doesn't resize the layout viewport when the on-screen keyboard
// opens — fixed bottom elements end up hidden behind it, and Safari then
// pan/scrolls the page erratically trying to reveal the focused input.
//
// Returns:
// - offset: how much of the layout viewport bottom is actually covered,
//   pan-aware (iOS panning already does part of the lifting job)
// - keyboardOpen: pan-independent detection — true while the keyboard
//   is up even if Safari panned the page enough to cancel the overlap
export function useKeyboardOffset(): { offset: number; keyboardOpen: boolean } {
  const [state, setState] = useState({ offset: 0, keyboardOpen: false })

  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return

    const measure = () => {
      // overlap = how much of the layout viewport is covered at the bottom
      const overlap = Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
      // keyboard presence ignores the pan: the visual viewport shrink alone
      // tells us the keyboard is up (toolbar collapse is small, keyboard is big)
      const keyboardOpen = window.innerHeight - vv.height > 150
      setState({
        offset: overlap > 80 ? Math.round(overlap) : 0,
        keyboardOpen,
      })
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

  return state
}
