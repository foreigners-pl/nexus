'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { searchClientsQuery, type ClientSearchResult } from '@/lib/data'
import { fetchCurrentUser, fetchMyOpenTasks, fetchMyOpenActions, fetchCasesMissingActions } from '@/lib/data'
import { getMyQueries } from '@/app/actions/workflow'
import { getMyAnsweredHistory } from '@/app/actions/feed'
import { getViewAsUser, getViewAsRequests, getViewAsActionsData, getViewAsRecentClients } from '@/app/actions/viewas'
import { getRecentClients, writeRecentClients, type RecentClient } from '@/lib/recent-clients'
import { getRecentlyActiveClients } from '@/app/actions/clients'
import { RefreshButton } from '@/components/ui/RefreshButton'
import { createClient } from '@/lib/supabase/client'
import { usePaneNavigate } from '@/lib/panes'
import { usePrefetchClientPage, queryKeys } from '@/lib/query'
import { useQuery } from '@tanstack/react-query'
import {
  Search,
  ListChecks,
  CalendarClock,
  ChevronLeft,
  Phone,
  Clock,
  ChevronRight,
  Plus,
  Users,
  Sparkles,
} from 'lucide-react'

const DAY_MS = 86400000
const DEADLINE_RANGES = ['today', '7', '30'] as const
type DeadlineRange = typeof DEADLINE_RANGES[number]
const RANGE_LABELS: Record<DeadlineRange, string> = { today: 'Today', '7': '7 days', '30': '30 days' }

export default function MobileHomePage({ viewAsUserId, onOpenTab, onBack }: {
  viewAsUserId?: string
  /** Mirror mode: Requests/Actions/Assistant destinations resolve to the
   *  view-as page's tabs instead of the viewer's own pages. */
  onOpenTab?: (tab: 'requests' | 'actions' | 'assistant') => void
  /** Mirror mode: back button rendered left of the greeting. */
  onBack?: () => void
}) {
  const router = useRouter()
  const paneNav = usePaneNavigate()
  const prefetchClient = usePrefetchClientPage()

  /** On desktop opens href as a pane; otherwise navigates normally. */
  const go = (href: string) => {
    if (viewAsUserId && onOpenTab) {
      if (href.startsWith('/requests')) return onOpenTab('requests')
      if (href.startsWith('/actions')) return onOpenTab('actions')
      if (href.startsWith('/assistant')) return onOpenTab('assistant')
    }
    if (!paneNav(href)) router.push(href)
  }

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ClientSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [userName, setUserName] = useState<string | null>(null)
  const [deadlineRange, setDeadlineRange] = useState<DeadlineRange>('today')
  const [recentClients, setRecentClients] = useState<RecentClient[]>([])

  // Same query keys as the /requests and /actions pages — counts share their
  // cache, so navigating between them is instant and only fetches once.
  const { data: requestsData } = useQuery({
    queryKey: viewAsUserId ? ['viewas-requests', viewAsUserId] : queryKeys.requests,
    queryFn: async () => {
      if (viewAsUserId) {
        const r = await getViewAsRequests(viewAsUserId)
        return { tasks: r?.tasks ?? [], queries: r?.queries ?? [], history: r?.history ?? [] }
      }
      const [tasksRes, queriesRes, historyRes] = await Promise.all([fetchMyOpenTasks(), getMyQueries(), getMyAnsweredHistory(10)])
      return { tasks: tasksRes.tasks, queries: queriesRes.queries, history: historyRes.queries }
    },
    staleTime: 60 * 1000,
    refetchInterval: 15 * 1000,
    refetchIntervalInBackground: false,
  })
  const { data: actionsData } = useQuery({
    queryKey: viewAsUserId ? ['viewas-actions', viewAsUserId] : queryKeys.myActions,
    queryFn: async () => {
      if (viewAsUserId) {
        const r = await getViewAsActionsData(viewAsUserId)
        return { actions: r?.actions ?? [], missing: r?.missing ?? [] }
      }
      const [actionsRes, missingRes] = await Promise.all([fetchMyOpenActions(), fetchCasesMissingActions()])
      return { actions: actionsRes.actions, missing: missingRes.cases }
    },
    staleTime: 60 * 1000,
    refetchInterval: 15 * 1000,
    refetchIntervalInBackground: false,
  })

  const newTasks = requestsData == null ? null : (() => {
    const cutoff = Date.now() - DAY_MS
    const all = [...requestsData.tasks.map(t => t.created_at), ...requestsData.queries.filter(q => q.needs_me === 'respond').map(q => q.pending_since ?? q.created_at)]
    return all.filter(d => new Date(d).getTime() >= cutoff).length
  })()
  const lateTasks = requestsData == null ? null : (() => {
    const cutoff = Date.now() - DAY_MS
    const all = [...requestsData.tasks.map(t => t.created_at), ...requestsData.queries.filter(q => q.needs_me === 'respond').map(q => q.pending_since ?? q.created_at)]
    return all.filter(d => new Date(d).getTime() < cutoff).length
  })()
  const answeredCount = requestsData == null ? null : requestsData.queries.filter(q => q.needs_me === 'seen').length
  const neglectedCount = actionsData == null ? null : actionsData.missing.length
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayMs = today.getTime()
  const withDates = (actionsData?.actions || []).filter(a => a.due_date)
  const overdueCount = withDates.filter(a => new Date(a.due_date!).getTime() < todayMs).length
  const deadlineCounts: Record<DeadlineRange, number> | null = actionsData == null ? null : {
    today: withDates.filter(a => new Date(a.due_date!).getTime() === todayMs).length,
    '7': withDates.filter(a => { const d = new Date(a.due_date!).getTime(); return d >= todayMs && d <= todayMs + 7 * DAY_MS }).length,
    '30': withDates.filter(a => { const d = new Date(a.due_date!).getTime(); return d >= todayMs && d <= todayMs + 30 * DAY_MS }).length,
  }

  // Load user name + recents once. Mirror mode approximates recents from
  // the member's recently active cases (the real list is device-local).
  useEffect(() => {
    if (viewAsUserId) {
      getViewAsUser(viewAsUserId).then(u => setUserName(u?.name ?? null))
      getViewAsRecentClients(viewAsUserId).then(({ clients }) => setRecentClients(clients))
      return
    }
    const stored = getRecentClients()
    setRecentClients(stored)
    // Prune entries whose client was deleted — the stored list is device-
    // local and never learns about deletes, so dead ids would error on tap.
    const fill = (base: typeof stored) => {
      if (base.length >= 10) return
      // Recents are device-local — a fresh phone or browser starts nearly
      // empty. Top up from server-side case activity so the row is useful
      // everywhere; entries stay display-only, never written back.
      getRecentlyActiveClients().then(({ clients }) => {
        const have = new Set(base.map(c => c.id))
        const extra = clients.filter(c => !have.has(c.id))
        if (!extra.length) return
        setRecentClients(cur => {
          const curIds = new Set(cur.map(c => c.id))
          const fillIns = clients.filter(c => !curIds.has(c.id))
          return [...cur, ...fillIns].slice(0, 10)
        })
      })
    }
    if (stored.length) {
      createClient()
        .from('clients')
        .select('id')
        .in('id', stored.map(c => c.id))
        .then(({ data }) => {
          const live = new Set((data || []).map(r => r.id as string))
          const pruned = stored.filter(c => live.has(c.id))
          if (pruned.length !== stored.length) {
            setRecentClients(pruned)
            writeRecentClients(pruned)
          }
          fill(pruned)
        })
    } else {
      fill(stored)
    }

    fetchCurrentUser().then(({ user }) => {
      setUserName(user?.display_name || user?.email || null)
    })
  }, [viewAsUserId])

  // Debounced quick search — top 5 results in a floating dropdown
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    const q = query.trim()
    if (q.length < 2) {
      setResults([])
      setSearching(false)
      return
    }

    setSearching(true)
    setDropdownOpen(true)
    debounceRef.current = setTimeout(async () => {
      const { results } = await searchClientsQuery(q, 5)
      setResults(results)
      setSearching(false)
    }, 300)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])

  const fullName = (c: ClientSearchResult) =>
    [c.first_name, c.last_name].filter(Boolean).join(' ') || 'Unnamed'

  const goToFullSearch = () => {
    setDropdownOpen(false)
    go(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  const clientItem = (c: ClientSearchResult, close: () => void) => (
    <li key={c.id}>
      <Link
        href={`/clients/${c.id}`}
        onClick={close}
        onMouseEnter={() => prefetchClient(c.id)}
        onTouchStart={() => prefetchClient(c.id)}
        className="flex items-center gap-3 px-4 py-3 active:bg-[hsl(var(--color-surface-hover))]"
      >
        <div className="w-9 h-9 rounded-full bg-[hsl(var(--color-surface-active))] flex items-center justify-center text-sm font-semibold text-[hsl(var(--color-text-primary))] shrink-0">
          {(c.first_name?.[0] || c.last_name?.[0] || '?').toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-medium text-[hsl(var(--color-text-primary))] truncate">
            {fullName(c)}
          </p>
          {c.phones[0] && (
            <p className="text-xs text-[hsl(var(--color-text-secondary))] flex items-center gap-1 truncate">
              <Phone className="w-3 h-3 shrink-0" />
              {c.phones[0]}
            </p>
          )}
        </div>
        <ChevronRight className="w-4 h-4 text-[hsl(var(--color-text-muted))] shrink-0" />
      </Link>
    </li>
  )

  return (
    <div className="min-h-full flex flex-col space-y-5">
      {(userName || viewAsUserId) && (
        <div className="sticky -top-4 md:-top-6 z-10 -mx-4 px-4 -mt-4 pt-2 md:-mx-6 md:px-6 md:-mt-6 md:pt-2 pb-1 bg-[hsl(var(--color-background))] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 min-w-0">
            {onBack && (
              <button
                onClick={onBack}
                aria-label="Back"
                className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[hsl(var(--color-text-secondary))] active:bg-[hsl(var(--color-surface-hover))] shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <p className="text-sm text-[hsl(var(--color-text-secondary))] truncate">
              {viewAsUserId ? 'Viewing as ' : 'Hello, '}
              <span className="text-[hsl(var(--color-text-primary))] font-medium">{userName ?? '…'}</span>
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => go('/assistant')}
              aria-label="Open assistant"
              className="flex items-center gap-1.5 px-3 h-8 rounded-lg bg-[hsl(var(--color-primary))]/15 border border-[hsl(var(--color-primary))]/30 text-[hsl(var(--color-primary))] text-xs font-semibold active:bg-[hsl(var(--color-primary))]/25"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Assistant
            </button>
            <RefreshButton className="w-8 h-8" />
          </div>
        </div>
      )}

      {/* Search panel — results float in a dropdown so the panel never grows */}
      <section className="relative bg-[hsl(var(--color-surface))] border border-[hsl(var(--color-border))] rounded-2xl p-3 md:p-4">
        <div className="flex items-center gap-2 mb-3">
          <Search className="w-5 h-5 text-[hsl(var(--color-primary))]" />
          <h2 className="font-semibold text-[hsl(var(--color-text-primary))] flex-1 whitespace-nowrap">Find a client</h2>
          {!viewAsUserId && (
            <>
              <button
                onClick={() => go('/clients/mine')}
                className="flex items-center gap-1 px-3 h-8 rounded-lg bg-[hsl(var(--color-surface-secondary))] border border-[hsl(var(--color-border))] text-[hsl(var(--color-text-secondary))] text-xs font-semibold whitespace-nowrap active:bg-[hsl(var(--color-surface-hover))] shrink-0"
              >
                <Users className="w-3.5 h-3.5" />
                My clients
              </button>
              <Link
                href="/clients?add=1"
                className="flex items-center gap-1 px-3 h-8 rounded-lg bg-[hsl(var(--color-primary))] text-white text-xs font-semibold whitespace-nowrap active:bg-[hsl(var(--color-primary-hover))] shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add client
              </Link>
            </>
          )}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.trim().length >= 2 && setDropdownOpen(true)}
          placeholder="First name, last name, or phone…"
          className="w-full h-10 md:h-11 px-4 rounded-xl bg-[hsl(var(--color-surface-secondary))] border border-[hsl(var(--color-border))] text-[15px] text-[hsl(var(--color-text-primary))] placeholder:text-[hsl(var(--color-text-muted))] outline-none focus:border-[hsl(var(--color-border-hover))]"
        />

        {/* Floating dropdown */}
        {dropdownOpen && query.trim().length >= 2 && (
          <>
            {/* Invisible backdrop to close on tap outside */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setDropdownOpen(false)}
            />
            <div className="absolute left-4 right-4 top-full -mt-1 z-50 bg-[hsl(var(--color-surface))] border border-[hsl(var(--color-border))] rounded-xl shadow-2xl shadow-black/50 overflow-hidden">
              {searching && results.length === 0 ? (
                <p className="text-sm text-[hsl(var(--color-text-secondary))] px-4 py-3">Searching…</p>
              ) : results.length === 0 ? (
                <p className="text-sm text-[hsl(var(--color-text-secondary))] px-4 py-3">No clients found</p>
              ) : (
                <ul className="max-h-72 overflow-y-auto divide-y divide-[hsl(var(--color-border))]">
                  {results.map((c) => clientItem(c, () => setDropdownOpen(false)))}
                </ul>
              )}

              <button
                onClick={goToFullSearch}
                className="w-full h-11 bg-[hsl(var(--color-primary))] text-white text-[15px] font-medium active:bg-[hsl(var(--color-primary-hover))]"
              >
                View all results
              </button>
            </div>
          </>
        )}

      </section>

      {/* Requests + Actions — one row each */}
      <div className="space-y-3">
        {/* Requests — New = created in last 24h, Late = open for over 24h */}
        <div
          role="button"
          onClick={() => go('/requests')}
          className="bg-[hsl(var(--color-surface))] border border-[hsl(var(--color-border))] rounded-2xl p-3 md:p-4 active:bg-[hsl(var(--color-surface-hover))] cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 flex items-center justify-center shrink-0">
              <ListChecks className="w-5 h-5 text-purple-400" />
            </div>
            <p className="text-base font-semibold text-[hsl(var(--color-text-primary))] flex-1">Requests</p>
            <ChevronRight className="w-5 h-5 text-[hsl(var(--color-text-muted))]" />
          </div>
          <div className="grid grid-cols-3 text-center mt-3">
            <div className="border-r border-[hsl(var(--color-border))]" onClick={(e) => { e.stopPropagation(); go('/requests?f=new') }}>
              <p className={`text-3xl md:text-4xl font-bold ${newTasks ? 'text-blue-400' : 'text-[hsl(var(--color-text-primary))]'}`}>
                {newTasks ?? '–'}
              </p>
              <p className="text-xs text-[hsl(var(--color-text-muted))] mt-1.5">New</p>
            </div>
            <div className="border-r border-[hsl(var(--color-border))]" onClick={(e) => { e.stopPropagation(); go('/requests?f=late') }}>
              <p className={`text-3xl md:text-4xl font-bold ${lateTasks ? 'text-red-400' : 'text-[hsl(var(--color-text-primary))]'}`}>
                {lateTasks ?? '–'}
              </p>
              <p className="text-xs text-[hsl(var(--color-text-muted))] mt-1.5">Late</p>
            </div>
            <div onClick={(e) => { e.stopPropagation(); go('/requests?f=answered') }}>
              <p className={`text-3xl md:text-4xl font-bold ${answeredCount ? 'text-green-400' : 'text-[hsl(var(--color-text-primary))]'}`}>
                {answeredCount ?? '–'}
              </p>
              <p className="text-xs text-[hsl(var(--color-text-muted))] mt-1.5">Answered</p>
            </div>
          </div>
        </div>

        {/* Actions — upcoming due dates within the selected range */}
        <div
          role="button"
          onClick={() => go('/actions')}
          className="bg-[hsl(var(--color-surface))] border border-[hsl(var(--color-border))] rounded-2xl p-3 md:p-4 active:bg-[hsl(var(--color-surface-hover))] cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 flex items-center justify-center shrink-0">
              <CalendarClock className="w-5 h-5 text-orange-400" />
            </div>
            <p className="text-base font-semibold text-[hsl(var(--color-text-primary))] flex-1 min-w-0 truncate">Tasks</p>
            <div className="flex rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface-secondary))] p-0.5 shrink-0">
              {DEADLINE_RANGES.map(r => (
                <button
                  key={r}
                  onClick={(e) => { e.stopPropagation(); setDeadlineRange(r) }}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    deadlineRange === r
                      ? 'bg-white text-black'
                      : 'text-[hsl(var(--color-text-muted))]'
                  }`}
                >
                  {RANGE_LABELS[r]}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 text-center mt-3">
            <div className="border-r border-[hsl(var(--color-border))]" onClick={(e) => { e.stopPropagation(); go('/actions?f=late') }}>
              <p className={`text-3xl md:text-4xl font-bold ${overdueCount ? 'text-red-400' : 'text-[hsl(var(--color-text-primary))]'}`}>
                {overdueCount}
              </p>
              <p className="text-xs text-[hsl(var(--color-text-muted))] mt-1.5">Late</p>
            </div>
            <div className="border-r border-[hsl(var(--color-border))]" onClick={(e) => { e.stopPropagation(); go('/actions?f=neglected') }}>
              <p className={`text-3xl md:text-4xl font-bold ${neglectedCount ? 'text-amber-400' : 'text-[hsl(var(--color-text-primary))]'}`}>
                {neglectedCount ?? '–'}
              </p>
              <p className="text-xs text-[hsl(var(--color-text-muted))] mt-1.5">Neglected</p>
            </div>
            <div onClick={(e) => { e.stopPropagation(); go('/actions?f=upcoming') }}>
              <p className={`text-3xl md:text-4xl font-bold ${deadlineCounts?.[deadlineRange] ? 'text-blue-400' : 'text-[hsl(var(--color-text-primary))]'}`}>
                {deadlineCounts?.[deadlineRange] ?? '–'}
              </p>
              <p className="text-xs text-[hsl(var(--color-text-muted))] mt-1.5">Upcoming</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent clients */}
      <section>
        <div className="flex items-center gap-2 mb-2 px-1">
          <Clock className="w-4 h-4 text-[hsl(var(--color-text-muted))]" />
          <h3 className="text-sm font-semibold text-[hsl(var(--color-text-secondary))]">Recent clients</h3>
        </div>

        {recentClients.length === 0 ? (
          <div className="bg-[hsl(var(--color-surface))] border border-[hsl(var(--color-border))] rounded-2xl p-3 md:p-4">
            <p className="text-xs text-[hsl(var(--color-text-muted))]">
              Clients you open will appear here for quick access
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-3">
            {recentClients.map((c) => (
              <Link
                key={c.id}
                href={`/clients/${c.id}`}
                onMouseEnter={() => prefetchClient(c.id)}
                onTouchStart={() => prefetchClient(c.id)}
                className="flex flex-col items-center active:opacity-70"
              >
                <div className="w-11 h-11 rounded-full bg-[hsl(var(--color-surface-active))] border border-[hsl(var(--color-border))] flex items-center justify-center text-base font-semibold text-[hsl(var(--color-text-primary))]">
                  {c.name[0]?.toUpperCase() || '?'}
                </div>
                <p className="text-[11px] text-[hsl(var(--color-text-secondary))] mt-1 truncate w-full text-center">
                  {c.name.split(' ')[0]}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
