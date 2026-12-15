'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query'
import type { MyAction, MissingActionCase } from '@/app/actions/workflow'
import { fetchMyOpenActions, fetchCasesMissingActions } from '@/lib/data'
import { getViewAsActionsData } from '@/app/actions/viewas'
import { MobileBackHeader } from '@/components/mobile/MobileBackHeader'
import { usePaneLink } from '@/lib/panes'
import { usePrefetchWorkflow } from '@/lib/query'
import { ChevronRight, AlertTriangle, Loader2 } from 'lucide-react'

// Every row carries its own deadline: smart date on top, exact time
// below when one is set. Color follows urgency — red once late, orange
// today, neutral beyond.
function deadlineParts(dateStr: string, timeStr?: string | null) {
  const date = new Date(dateStr)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(date)
  target.setHours(0, 0, 0, 0)
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000)

  let label: string
  if (diffDays === 0) label = 'Today'
  else if (diffDays === 1) label = 'Tomorrow'
  else if (diffDays === -1) label = 'Yesterday'
  else label = date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

  const style = diffDays < 0 ? 'text-red-400' : diffDays === 0 ? 'text-orange-400' : 'text-[hsl(var(--color-text-secondary))]'
  return { label, time: timeStr ? timeStr.slice(0, 5) : null, style, diffDays }
}

// Compact neglect duration: hours under a day, days under two weeks,
// weeks under two months, months beyond.
function neglectedFor(since: string | null) {
  if (!since) return '—'
  const hours = (Date.now() - new Date(since).getTime()) / 3600000
  if (hours < 1) return '<1h'
  if (hours < 24) return `${Math.floor(hours)}h`
  const days = hours / 24
  if (days < 14) return `${Math.floor(days)}d`
  const weeks = days / 7
  if (weeks < 8) return `${Math.floor(weeks)}w`
  return `${Math.floor(days / 30)}mo`
}

function MissingActionRow({ item }: { item: MissingActionCase }) {
  const prefetchWorkflow = usePrefetchWorkflow()
  const paneLink = usePaneLink(`/cases/${item.case_id}/progress`)
  return (
    <li>
      <Link
        {...paneLink}
        onMouseEnter={() => prefetchWorkflow(item.case_id)}
        onTouchStart={() => prefetchWorkflow(item.case_id)}
        className="flex items-center gap-3 px-4 py-3.5 active:bg-[hsl(var(--color-surface-hover))]"
      >
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-medium text-[hsl(var(--color-text-primary))] truncate">
            {item.client_name || item.case_code || 'Case'}
          </p>
          <p className="text-xs text-[hsl(var(--color-text-secondary))] mt-0.5 truncate">
            <span className={item.neglect_reason === 'no_lawyer' ? 'text-red-400 font-medium' : 'text-amber-400/90 font-medium'}>
              {item.neglect_reason === 'no_lawyer' ? 'No lawyer assigned' : 'No active task'}
            </span>
            {' · '}{item.step_name || 'In service'}
            {item.case_code && item.client_name && ` · ${item.case_code}`}
          </p>
        </div>
        <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium shrink-0 bg-amber-400/10 text-amber-400">
          {neglectedFor(item.neglected_since)}
        </span>
        <ChevronRight className="w-4 h-4 text-[hsl(var(--color-text-muted))] shrink-0" />
      </Link>
    </li>
  )
}

function ActionRow({ action }: { action: MyAction }) {
  const prefetchWorkflow = usePrefetchWorkflow()
  const paneLink = usePaneLink(`/cases/${action.case_id}/progress${action.step_id ? `?s=${action.step_id}` : ''}`)
  const dl = deadlineParts(action.due_date!, action.due_time)
  return (
    <li>
      <Link
        {...paneLink}
        onMouseEnter={() => prefetchWorkflow(action.case_id)}
        onTouchStart={() => prefetchWorkflow(action.case_id)}
        className="flex items-center gap-3 px-4 py-3.5 active:bg-[hsl(var(--color-surface-hover))]"
      >
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-medium text-[hsl(var(--color-text-primary))] truncate">
            {action.body || 'Task'}
          </p>
          <p className="text-xs text-[hsl(var(--color-text-secondary))] mt-0.5 truncate">
            {action.client_name || action.case_code || 'Case'}
            {action.case_code && action.client_name && ` · ${action.case_code}`}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className={`text-xs font-medium ${dl.style}`}>{dl.label}</p>
          <p className="text-[10px] text-[hsl(var(--color-text-muted))]">
            {dl.time ?? 'any time'}
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-[hsl(var(--color-text-muted))] shrink-0" />
      </Link>
    </li>
  )
}

const TASK_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'late', label: 'Late' },
  { id: 'neglected', label: 'Neglected' },
  { id: 'upcoming', label: 'Upcoming' },
] as const

export function ActionsContent({ viewAsUserId, initialFilter }: { viewAsUserId?: string; initialFilter?: string }) {
  const [filter, setFilter] = useState(initialFilter || 'all')
  // Deep links (?f=late) re-render the same mounted page — re-sync the tab
  useEffect(() => { if (initialFilter) setFilter(initialFilter) }, [initialFilter])
  const { data } = useQuery({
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

  const actions = data?.actions ?? null
  const missing = data?.missing ?? []

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayMs = today.getTime()
  // Sort key: untimed tasks float to the top of their day ('' < any time),
  // timed ones order themselves chronologically behind them.
  const sortKey = (a: MyAction) => `${a.due_date ?? ''}${a.due_time ?? ''}`
  const byKey = (x: MyAction, y: MyAction) => sortKey(x) < sortKey(y) ? -1 : 1
  const withDates = (actions || []).filter(a => a.due_date)
  const DAY = 86400000
  const diffDays = (a: MyAction) => Math.round((new Date(a.due_date!).getTime() - todayMs) / DAY)
  const late = withDates.filter(a => diffDays(a) < 0).sort(byKey)
  // Upcoming is one flow — today first, then widening ranges as you scroll
  const todayList = withDates.filter(a => diffDays(a) === 0).sort(byKey)
  const in7 = withDates.filter(a => diffDays(a) >= 1 && diffDays(a) < 7).sort(byKey)
  const in30 = withDates.filter(a => diffDays(a) >= 7 && diffDays(a) < 30).sort(byKey)
  const in30plus = withDates.filter(a => diffDays(a) >= 30).sort(byKey)
  const upcomingCount = todayList.length + in7.length + in30.length + in30plus.length
  const empty = withDates.length === 0 && missing.length === 0

  // Filter tabs — deep-linked from the home stat cells via ?f=
  const counts: Record<string, number> = {
    all: withDates.length + missing.length,
    late: late.length,
    upcoming: upcomingCount,
    neglected: missing.length,
  }
  const filteredEmpty =
    (filter === 'upcoming' && counts.upcoming === 0) ||
    (filter === 'late' && counts.late === 0) ||
    (filter === 'neglected' && counts.neglected === 0)

  return (
    <div className="space-y-5">
      {!viewAsUserId && <MobileBackHeader title="Tasks" />}

      {!!actions && (
        <div className="flex gap-1.5">
          {TASK_FILTERS.map(f => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`flex-1 h-9 rounded-xl text-xs font-semibold transition-colors ${
                filter === f.id
                  ? 'bg-[hsl(var(--color-primary))] text-white'
                  : 'bg-[hsl(var(--color-surface))] border border-[hsl(var(--color-border))] text-[hsl(var(--color-text-secondary))]'
              }`}
            >
              {f.label}{counts[f.id] > 0 ? ` · ${counts[f.id]}` : ''}
            </button>
          ))}
        </div>
      )}

      {!actions ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-5 h-5 animate-spin text-[hsl(var(--color-text-muted))]" />
        </div>
      ) : empty || filteredEmpty ? (
        <div className="bg-[hsl(var(--color-surface))] border border-[hsl(var(--color-border))] rounded-2xl p-8 text-center">
          <p className="text-sm text-[hsl(var(--color-text-secondary))]">No tasks on your cases</p>
        </div>
      ) : (
        <>
          {(filter === 'all' || filter === 'late') && late.length > 0 && (
            <section>
              <p className="text-xs font-semibold uppercase tracking-wide mb-2 px-1 text-red-400">
                Late · {late.length}
              </p>
              <ul className="bg-[hsl(var(--color-surface))] border border-[hsl(var(--color-border))] rounded-2xl divide-y divide-[hsl(var(--color-border))] overflow-hidden">
                {late.map(a => <ActionRow key={a.id} action={a} />)}
              </ul>
            </section>
          )}
          {(filter === 'all' || filter === 'neglected') && missing.length > 0 && (
            <section>
              <p className="text-xs font-semibold uppercase tracking-wide mb-2 px-1 text-amber-400">
                Neglected · {missing.length}
              </p>
              <ul className="bg-[hsl(var(--color-surface))] border border-[hsl(var(--color-border))] rounded-2xl divide-y divide-[hsl(var(--color-border))] overflow-hidden">
                {missing.map(c => <MissingActionRow key={c.case_id} item={c} />)}
              </ul>
            </section>
          )}
          {(filter === 'all' || filter === 'upcoming') && [
            { label: 'Today', items: todayList, accent: 'text-orange-400' },
            { label: 'Next 7 days', items: in7, accent: 'text-[hsl(var(--color-text-secondary))]' },
            { label: 'Next 30 days', items: in30, accent: 'text-[hsl(var(--color-text-secondary))]' },
            { label: '30+ days', items: in30plus, accent: 'text-[hsl(var(--color-text-muted))]' },
          ].filter(sec => sec.items.length > 0).map(sec => (
            <section key={sec.label}>
              <p className={`text-xs font-semibold uppercase tracking-wide mb-2 px-1 ${sec.accent}`}>
                {sec.label} · {sec.items.length}
              </p>
              <ul className="bg-[hsl(var(--color-surface))] border border-[hsl(var(--color-border))] rounded-2xl divide-y divide-[hsl(var(--color-border))] overflow-hidden">
                {sec.items.map(a => <ActionRow key={a.id} action={a} />)}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  )
}
