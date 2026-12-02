'use client'

import { useState, useEffect } from 'react'
import { Navbar } from '@/components/layout/Navbar'
import { MobileBottomNav } from '@/components/layout/MobileBottomNav'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import { logout } from '@/app/actions/auth'
import { LogOut } from 'lucide-react'
import { NotificationProvider } from '@/lib/notifications/NotificationContext'
import { NavTracker } from '@/lib/use-smart-back'
import { ChatProvider } from '@/lib/chat/ChatContext'
import { QueryProvider } from '@/lib/query'
import { PaneProvider } from '@/lib/panes'
import MiniChat from '@/app/(dashboard)/chat/components/MiniChat'
import { LastSeenHeartbeat } from '@/components/LastSeenHeartbeat'
import { cn } from '@/lib/utils'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [isNavCollapsed, setIsNavCollapsed] = useState(false)

  useEffect(() => {
    // Load initial state from localStorage
    const saved = localStorage.getItem('navbar-collapsed')
    if (saved !== null) {
      setIsNavCollapsed(saved === 'true')
    }

    // Listen for navbar toggle events
    const handleToggle = (e: CustomEvent<{ collapsed: boolean }>) => {
      setIsNavCollapsed(e.detail.collapsed)
    }

    window.addEventListener('navbar-toggle', handleToggle as EventListener)
    return () => window.removeEventListener('navbar-toggle', handleToggle as EventListener)
  }, [])

  // --app-h = the actually-visible viewport height. Mobile browsers report
  // 100vh/100dvh taller than what's on screen while the toolbar is showing,
  // which pushes the in-flow bottom nav below the fold. innerHeight is exact.
  useEffect(() => {
    // Take the larger: older iOS keeps innerHeight constant while the toolbar
    // collapses (vv.height is truth), but the on-screen keyboard shrinks
    // vv.height — innerHeight keeps the nav put then.
    const set = () => {
      const h = Math.max(window.innerHeight, Math.round(window.visualViewport?.height ?? 0))
      document.documentElement.style.setProperty('--app-h', `${h}px`)
    }
    set()
    window.addEventListener('resize', set)
    window.addEventListener('orientationchange', set)
    // iOS toolbar collapse doesn't fire window resize — visualViewport does.
    const vv = window.visualViewport
    vv?.addEventListener('resize', set)
    vv?.addEventListener('scroll', set)
    return () => {
      window.removeEventListener('resize', set)
      window.removeEventListener('orientationchange', set)
      vv?.removeEventListener('resize', set)
      vv?.removeEventListener('scroll', set)
    }
  }, [])

  return (
    <QueryProvider>
      <NotificationProvider>
        <ChatProvider>
          <div className="app-shell bg-[hsl(var(--color-background))] flex flex-col">
            <Navbar />
            {/* Mobile-only top bar: branding + notification bell */}
            <header className="md:hidden sticky top-0 z-40 bg-[hsl(var(--color-surface))]/90 backdrop-blur border-b border-[hsl(var(--color-border))]">
              <div className="px-4 h-14 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[hsl(var(--color-accent))] flex items-center justify-center text-white font-bold">
                  N
                </div>
                <h1 className="text-lg font-bold text-[hsl(var(--color-text-primary))]">
                  Nexus CRM
                </h1>
                <div className="ml-auto flex items-center gap-1">
                  <NotificationBell />
                  <form action={logout}>
                    <button
                      type="submit"
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-[hsl(var(--color-text-secondary))] active:bg-[hsl(var(--color-surface-active))]"
                      aria-label="Log out"
                    >
                      <LogOut className="w-5 h-5" />
                    </button>
                  </form>
                </div>
              </div>
            </header>
            <main className={cn(
              "px-4 py-4 flex-1 min-h-0 overflow-y-auto overflow-x-hidden transition-all duration-300",
              // No bottom pad needed — the mobile nav is in-flow and reserves its own space
              "md:flex md:flex-col md:overflow-hidden md:p-0", // Desktop: pane columns scroll internally, padding lives on the columns
              "ml-0", // No left margin on mobile
              isNavCollapsed ? "md:ml-16" : "md:ml-56" // Left margin on desktop
            )}>
              <PaneProvider>
      <NavTracker />{children}</PaneProvider>
            </main>
            <MobileBottomNav />
            <LastSeenHeartbeat />
            {/* MiniChat hidden for now */}
            {/* <MiniChat /> */}
          </div>
        </ChatProvider>
      </NotificationProvider>
    </QueryProvider>
  )
}
