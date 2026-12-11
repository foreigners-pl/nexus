'use client'

import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import CasePage from '@/app/(dashboard)/cases/[id]/page'
import CaseProgressPage from '@/app/(dashboard)/cases/[id]/progress/page'
import CaseEntryPage from '@/app/(dashboard)/cases/[id]/progress/[entryId]/page'
import CaseBillingPage from '@/app/(dashboard)/cases/[id]/billing/page'
import BillingV2Page from '@/app/(dashboard)/cases/[id]/billing/v2/page'
import ChargePage from '@/app/(dashboard)/cases/[id]/billing/v2/[chargeId]/page'
import InstallmentPage from '@/app/(dashboard)/cases/[id]/billing/[installmentId]/page'
import CaseFilesPage from '@/app/(dashboard)/cases/[id]/files/page'
import CaseLegacyPage from '@/app/(dashboard)/cases/[id]/legacy/page'
import CaseAgreementPage from '@/app/(dashboard)/cases/[id]/agreement/page'
import WorkflowEditPage from '@/app/(dashboard)/cases/[id]/progress/edit/page'
import EligibilityDetailPage from '@/app/(dashboard)/cases/[id]/eligibility/[type]/page'
import EligibilityPage from '@/app/(dashboard)/cases/[id]/eligibility/page'
import ClientPage from '@/app/(dashboard)/clients/[id]/page'
import ClientInfoPage from '@/app/(dashboard)/clients/[id]/info/page'
import { MyClientsContent } from '@/components/mobile/MyClientsContent'
import { AssistantContent } from '@/components/mobile/AssistantContent'
import { AssistantSessions, AssistantSessionView } from '@/components/mobile/AssistantSessions'
import { RequestsContent } from '@/components/mobile/RequestsContent'
import { ActionsContent } from '@/components/mobile/ActionsContent'
import { SearchContent } from '@/components/mobile/SearchContent'
import { NotificationsContent } from '@/components/notifications/NotificationsContent'
import { MobileBackHeader } from '@/components/mobile/MobileBackHeader'
import ViewAsPage from '@/app/(dashboard)/admin/view-as/[userId]/page'

/** Routes that render at pane (mobile-like) width on desktop. */
function isPaneRoute(href: string): boolean {
  const path = href.split('?')[0]
  return /^\/cases\/[^/]+(\/progress(\/[^/]+)?|\/billing(\/[^/]+){1,2}|\/files|\/legacy|\/eligibility(\/[^/]+)?|\/agreement)?$/.test(path)
    || /^\/clients\/[^/]+(\/info)?$/.test(path)
    || /^\/home$/.test(path)
    || /^\/(requests|actions|search|notifications|assistant)$/.test(path)
    || /^\/assistant\/sessions(\/[^/]+)?$/.test(path)
    || /^\/admin\/view-as\/[^/]+$/.test(path)
}

/** Routes that can render as a side pane instead of a full navigation. */
function renderPaneRoute(href: string): React.ReactNode | null {
  const [path, qs] = href.split('?')
  const searchParams = Promise.resolve(Object.fromEntries(new URLSearchParams(qs || '').entries()))
  let m: RegExpMatchArray | null

  if ((m = path.match(/^\/cases\/([^/]+)\/billing\/v2$/)))
    return <BillingV2Page params={Promise.resolve({ id: m[1] })} />
  if ((m = path.match(/^\/cases\/([^/]+)\/billing\/v2\/([^/]+)$/)))
    return <ChargePage params={Promise.resolve({ id: m[1], chargeId: m[2] })} />
  if ((m = path.match(/^\/cases\/([^/]+)\/billing\/([^/]+)$/)))
    return <InstallmentPage params={Promise.resolve({ id: m[1], installmentId: m[2] })} />
  if ((m = path.match(/^\/cases\/([^/]+)\/eligibility\/([^/]+)$/)))
    return <EligibilityDetailPage params={Promise.resolve({ id: m[1], type: m[2] })} />
  if ((m = path.match(/^\/cases\/([^/]+)\/eligibility$/)))
    return <EligibilityPage params={Promise.resolve({ id: m[1] })} />
  if ((m = path.match(/^\/cases\/([^/]+)\/progress\/edit$/)))
    return <WorkflowEditPage params={Promise.resolve({ id: m[1] })} />
  if ((m = path.match(/^\/cases\/([^/]+)\/progress\/([^/]+)$/)))
    return <CaseEntryPage params={Promise.resolve({ id: m[1], entryId: m[2] })} />
  if ((m = path.match(/^\/cases\/([^/]+)\/progress$/)))
    return <CaseProgressPage params={Promise.resolve({ id: m[1] })} searchParams={searchParams} />
  if ((m = path.match(/^\/cases\/([^/]+)\/billing$/)))
    return <CaseBillingPage params={Promise.resolve({ id: m[1] })} />
  if ((m = path.match(/^\/cases\/([^/]+)\/files$/)))
    return <CaseFilesPage params={Promise.resolve({ id: m[1] })} />
  if ((m = path.match(/^\/cases\/([^/]+)\/agreement$/)))
    return <CaseAgreementPage params={Promise.resolve({ id: m[1] })} />
  if ((m = path.match(/^\/cases\/([^/]+)\/legacy$/)))
    return <CaseLegacyPage params={Promise.resolve({ id: m[1] })} />
  if ((m = path.match(/^\/cases\/([^/]+)$/)))
    return <CasePage params={Promise.resolve({ id: m[1] })} />
  if (path === '/clients/mine')
    return (
      <div>
        <MobileBackHeader title="My clients" />
        <MyClientsContent />
      </div>
    )
  if ((m = path.match(/^\/clients\/([^/]+)\/info$/)))
    return <ClientInfoPage params={Promise.resolve({ id: m[1] })} />
  if ((m = path.match(/^\/clients\/([^/]+)$/)))
    return <ClientPage params={Promise.resolve({ id: m[1] })} />
  if (path === '/assistant/sessions')
    return <AssistantSessions />
  if ((m = path.match(/^\/assistant\/sessions\/([^/]+)$/)))
    return <AssistantSessionView date={m[1]} />
  if (path === '/assistant')
    return (
      <div>
        <MobileBackHeader title="Assistant" />
        <AssistantContent />
      </div>
    )
  if ((m = path.match(/^\/admin\/view-as\/([^/]+)$/)))
    return <ViewAsPage params={Promise.resolve({ userId: m[1] })} />
  if (path === '/requests') return <RequestsContent initialFilter={new URLSearchParams(qs || '').get('f') || undefined} />
  if (path === '/actions') return <ActionsContent initialFilter={new URLSearchParams(qs || '').get('f') || undefined} />
  if (path === '/notifications') return <NotificationsContent />
  if (path === '/search') {
    const q = new URLSearchParams(qs || '').get('q') || ''
    return (
      <div>
        <MobileBackHeader title="Search clients" />
        <SearchContent initialQuery={q} />
      </div>
    )
  }
  return null
}

interface PaneApi {
  openPane: (node: React.ReactNode, key: string, atLevel: number) => void
  closeFrom: (index: number) => void
  paneCount: number
}

const PaneContext = createContext<PaneApi | null>(null)

/**
 * Which column level the current component renders at.
 * 0 = the base page, 1 = first pane, 2 = second pane, ...
 */
const PaneLevelContext = createContext(0)

interface Pane { key: string; node: React.ReactNode; closing?: boolean }

export function PaneProvider({ children }: { children: React.ReactNode }) {
  const [panes, setPanes] = useState<Pane[]>([])
  const lastPaneRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const prevPathname = useRef(pathname)
  const baseIsPane = isPaneRoute(pathname)

  // A real navigation on the base page dismisses all open panes
  useEffect(() => {
    if (pathname !== prevPathname.current) {
      prevPathname.current = pathname
      setPanes([])
    }
  }, [pathname])

  // Persist the open pane stack per base path so a page reload restores it
  useEffect(() => {
    try {
      sessionStorage.setItem('nexus:panes:' + pathname, JSON.stringify(panes.filter(p => !p.closing).map(p => p.key)))
    } catch {}
  }, [panes, pathname])

  // Restore the pane stack once on mount if the base path matches a saved stack
  const restored = useRef(false)
  useEffect(() => {
    if (restored.current || typeof window === 'undefined' || window.innerWidth < 768) return
    restored.current = true
    try {
      const saved = sessionStorage.getItem('nexus:panes:' + pathname)
      if (!saved) return
      const hrefs: string[] = JSON.parse(saved)
      if (!Array.isArray(hrefs) || !hrefs.length) return
      const nodes: { key: string; node: React.ReactNode }[] = []
      for (const href of hrefs) {
        const node = renderPaneRoute(href)
        if (node) nodes.push({ key: href, node })
      }
      if (nodes.length) setPanes(nodes)
    } catch {}
  }, [])

  const openPane = (node: React.ReactNode, key: string, atLevel: number) => {
    setPanes(prev => {
      // Same pane already open at this level — just truncate anything deeper
      if (prev[atLevel]?.key === key)
        return prev.slice(0, atLevel + 1).map((p, i) => i === atLevel ? { key, node, closing: false } : p)
      return [...prev.slice(0, atLevel).filter(p => !p.closing), { key, node }]
    })
  }

  const closeFrom = (index: number) => {
    let closingKeys: string[] = []
    setPanes(prev => {
      closingKeys = prev.slice(index).map(p => p.key)
      return prev.map((p, i) => i >= index ? { ...p, closing: true } : p)
    })
    // Let the slide-out animation play before unmounting
    setTimeout(() => {
      setPanes(prev => prev.filter(p => !closingKeys.includes(p.key)))
    }, 320)
  }

  // Scroll the newest column into view — on any pane change (a same-depth
  // replacement keeps length identical) and again once the slide-in
  // animation lands so the scroll settles on the final position.
  useEffect(() => {
    lastPaneRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'end', block: 'nearest' })
    const t = setTimeout(() => {
      lastPaneRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'end', block: 'nearest' })
    }, 320)
    return () => clearTimeout(t)
  }, [panes])

  return (
    <PaneContext.Provider value={{ openPane, closeFrom, paneCount: panes.length }}>
      <div className="h-full md:flex md:flex-1 md:min-h-0 md:overflow-x-auto">
        <div className={cn(
          'h-full md:overflow-y-auto md:px-6 md:py-6 md:relative md:bg-[hsl(var(--color-background))] md:border-r md:border-[hsl(var(--color-border))]',
          baseIsPane
            ? 'md:w-[440px] xl:w-[500px] md:shrink-0'
            : 'md:flex-1 md:min-w-[380px]',
        )}
          style={{ zIndex: 10 }}
        >
          <PaneLevelContext.Provider value={0}>
            {children}
          </PaneLevelContext.Provider>
        </div>
        {panes.map((pane, i) => (
          <div
            key={`${i}:${pane.key}`}
            ref={i === panes.length - 1 ? lastPaneRef : undefined}
            style={{ zIndex: 10 - (i + 1) }}
            className={cn(
              'hidden md:block relative w-[440px] xl:w-[500px] shrink-0 h-full overflow-y-auto overflow-x-hidden border-r border-[hsl(var(--color-border))] p-6 bg-[hsl(var(--color-background))]',
              pane.closing
                ? 'transition-all duration-300 ease-in opacity-0 !w-0 !p-0 !border-r-0'
                : 'animate-pane-in',
            )}
          >
            <PaneLevelContext.Provider value={i + 1}>
              {pane.node}
            </PaneLevelContext.Provider>
          </div>
        ))}
      </div>
    </PaneContext.Provider>
  )
}

/**
 * Props to spread on a <Link>. On desktop it opens the href as a pane
 * to the right; on mobile (or for unknown routes) normal navigation runs.
 */
export function usePaneLink(href: string) {
  const level = useContext(PaneLevelContext)
  const ctx = useContext(PaneContext)
  return {
    href,
    onClick: (e: React.MouseEvent) => {
      if (!ctx || typeof window === 'undefined' || window.innerWidth < 768) return
      const node = renderPaneRoute(href)
      if (!node) return
      e.preventDefault()
      ctx.openPane(node, href, level)
    },
  }
}

/**
 * For onClick handlers that call router.push — returns true if it opened a
 * pane (caller should skip the push), false to proceed with navigation.
 */
export function usePaneNavigate() {
  const level = useContext(PaneLevelContext)
  const ctx = useContext(PaneContext)
  return (href: string): boolean => {
    if (!ctx || typeof window === 'undefined' || window.innerWidth < 768) return false
    const node = renderPaneRoute(href)
    if (!node) return false
    ctx.openPane(node, href, level)
    return true
  }
}

/**
 * Open several routes as consecutive panes in one gesture (e.g. case, then
 * its progress on top). Returns false on mobile / outside a pane context —
 * the caller should fall back to normal navigation.
 */
export function usePaneStack() {
  const level = useContext(PaneLevelContext)
  const ctx = useContext(PaneContext)
  return (hrefs: string[]): boolean => {
    if (!ctx || typeof window === 'undefined' || window.innerWidth < 768) return false
    hrefs.forEach((href, i) => {
      const node = renderPaneRoute(href)
      if (node) ctx.openPane(node, href, level + i)
    })
    return true
  }
}

/**
 * Back-button behavior: inside a pane it closes that pane (and any deeper),
 * at the base page it returns null and normal navigation should run.
 */
export function usePaneBack() {
  const level = useContext(PaneLevelContext)
  const ctx = useContext(PaneContext)
  if (!ctx || level === 0) return null
  return () => ctx.closeFrom(level - 1)
}
