'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'

/**
 * In-app navigation history for mobile back buttons.
 *
 * The pane stack only exists on desktop; on mobile every navigation is a
 * real route change, so back buttons need their own memory. We keep a
 * stack of visited paths in sessionStorage: forward navigations push,
 * back navigations pop (detected when the new path matches the entry
 * below the top). A back button may router.back() only while the stack
 * has more than the current page — otherwise it falls back to the
 * logical parent, so deep-linked users never get thrown out of the app.
 */

const KEY = 'nexus_navstack'

function readStack(): string[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

function writeStack(stack: string[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(stack.slice(-50)))
  } catch {}
}

/** Mount once in the dashboard layout — tracks in-app navigations. */
export function NavTracker() {
  const pathname = usePathname()
  useEffect(() => {
    const stack = readStack()
    if (stack[stack.length - 2] === pathname) {
      stack.pop()
    } else if (stack[stack.length - 1] !== pathname) {
      stack.push(pathname)
    }
    writeStack(stack)
  }, [pathname])
  return null
}

/**
 * Back behavior for mobile headers: history-back when the user actually
 * navigated here from inside the app, otherwise the logical parent.
 * `fallbackHref` should be the page's hierarchical parent.
 */
export function useSmartBack(fallbackHref: string) {
  const router = useRouter()
  return () => {
    if (readStack().length > 1) {
      router.back()
    } else {
      router.push(fallbackHref)
    }
  }
}
