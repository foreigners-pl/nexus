'use client'

import { useState, useEffect, useLayoutEffect, useCallback, useRef, type RefObject } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  getCaseWorkflow,
  moveToStep,
  createTask,
  updateAction,
  completeAction,
  completeCase,
  reopenCase,
  type CaseStep,
  type CaseEntry,
  type CaseQuery,
  type CaseEligibilityState,
  type ServiceEligibilityItem,
} from '@/app/actions/workflow'
import {
  postStepMessage,
  sendStepRequest,
  answerStepRequest,
  editStepRequest,
  cancelStepRequest,
} from '@/app/actions/feed'
import { saveAttachment, getAttachmentUrl } from '@/app/actions/attachments'
import { createClient } from '@/lib/supabase/client'
import { usePaneNavigate } from '@/lib/panes'
import { useKeyboardOffset } from '@/lib/use-keyboard-offset'
import { useQueryClient, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query'
import { fetchCaseWorkflow } from '@/lib/data'
import {
  ChevronRight,
  ChevronLeft,
  Zap,
  ShieldCheck,
  FileSignature,
  Send,
  Paperclip,
  Check,
  CheckCheck,
  MessageSquare,
  CornerDownRight,
  X,
  Paperclip as PaperclipIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface StepsPanelProps {
  caseId: string
  /** Step to land on — passed by the page because pane renders can't read
   *  the base URL's search params via useSearchParams. */
  focusStepId?: string | null
}

export function StepsPanel({ caseId, focusStepId: focusStepIdProp }: StepsPanelProps) {
  const { offset: kbOffset, keyboardOpen } = useKeyboardOffset()
  const [steps, setSteps] = useState<CaseStep[]>([])
  const [entries, setEntries] = useState<CaseEntry[]>([])
  const [currentStepId, setCurrentStepId] = useState<string | null>(null)
  const [, setOpenAction] = useState<CaseEntry | null>(null)
  const [queries, setQueries] = useState<Record<string, CaseQuery>>({})
  const [serviceId, setServiceId] = useState<string | null>(null)
  const [eligibility, setEligibility] = useState<CaseEligibilityState>({ statusCompleted: false, documentsCompleted: false, statusAt: null, documentsAt: null })
  const [eligibilityItems, setEligibilityItems] = useState<ServiceEligibilityItem[]>([])
  const [meId, setMeId] = useState<string | null>(null)
  const [caseStatus, setCaseStatus] = useState<string | null>(null)
  const [completeArmed, setCompleteArmed] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [reopening, setReopening] = useState(false)
  const [csrId, setCsrId] = useState<string | null>(null)
  const [legalId, setLegalId] = useState<string | null>(null)
  const [attachmentsByEntry, setAttachmentsByEntry] = useState<Record<string, FeedAttachment[]>>({})
  const [usersById, setUsersById] = useState<Record<string, { display_name: string | null; email: string }>>({})
  const [viewIdx, setViewIdx] = useState(0)
  const [dragPct, setDragPct] = useState(0)
  const [animating, setAnimating] = useState(false)
  const didInit = useRef(false)
  const touchStartX = useRef<number | null>(null)
  const touchStartY = useRef(0)
  const swipeAxis = useRef<'h' | 'v' | null>(null)
  const slideRef = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()
  const paneNav = usePaneNavigate()
  const router = useRouter()
  const searchParams = useSearchParams()
  const focusStepId = focusStepIdProp ?? searchParams.get('s')

  const { data, isLoading, error: queryError } = useQuery({
    queryKey: queryKeys.workflow(caseId),
    queryFn: () => fetchCaseWorkflow(caseId),
    staleTime: 0,
  })

  const applyData = useCallback((data: Awaited<ReturnType<typeof getCaseWorkflow>>) => {
    setSteps(data.steps)
    setEntries(data.entries)
    setQueries(data.queries)
    setCurrentStepId(data.currentStepId)
    setOpenAction(data.openAction)
    setServiceId(data.serviceId)
    setEligibility(data.eligibility)
    setEligibilityItems(data.eligibilityItems)
    setMeId(data.meId)
    setCaseStatus((data as any).caseStatus ?? null)
    setCsrId((data as any).csrId ?? null)
    setLegalId((data as any).legalId ?? null)
    setAttachmentsByEntry((data as any).attachmentsByEntry || {})
    setUsersById((data as any).usersById || {})
    if (!didInit.current) {
      // Deep-linked step (e.g. ?s=<step_id> from an action row) wins over current step
      const focusIdx = focusStepId ? data.steps.findIndex(s => s.id === focusStepId) : -1
      const idx = focusIdx >= 0 ? focusIdx : data.steps.findIndex(s => s.id === data.currentStepId)
      setViewIdx(idx >= 0 ? idx : 0)
      didInit.current = true
    }
  }, [focusStepId])

  useEffect(() => {
    if (data) applyData(data)
  }, [data, applyData])

  useEffect(() => {
    if (data) {
      queryClient.invalidateQueries({ queryKey: queryKeys.requests })
      queryClient.invalidateQueries({ queryKey: queryKeys.myActions })
    }
  }, [data, queryClient])

  // Live feed — new messages/requests/answers on this case (from teammates
  // or the assistant) refresh the workflow without reopening the page.
  useEffect(() => {
    const supabase = createClient()
    const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.workflow(caseId) })
    const channel = supabase
      .channel(`case-workflow-${caseId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'case_entries', filter: `case_id=eq.${caseId}` }, invalidate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'case_queries', filter: `case_id=eq.${caseId}` }, invalidate)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'cases', filter: `id=eq.${caseId}` }, invalidate)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [caseId, queryClient])

  // Re-navigation to a different ?s= after first mount (mobile keeps the
  // page mounted) — jump the carousel to that step.
  useEffect(() => {
    if (!focusStepId || !didInit.current) return
    const idx = steps.findIndex(s => s.id === focusStepId)
    if (idx >= 0 && idx !== viewIdx) navTo(idx)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusStepId])

  // Swiping to another step drops any in-progress message selection — the
  // select state belongs to the step it was started on.
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.workflow(caseId) })
  }

  // ---- Shared feed composer + request-select state ----
  // Lives here (not inside each step panel) because the mobile composer is a
  // fixed overlay rendered outside the swipe track — the track's transform
  // would hijack position:fixed inside it.
  const [feedText, setFeedText] = useState('')
  const [staged, setStaged] = useState<{ id: string; name: string }[]>([])
  const [feedBusy, setFeedBusy] = useState(false)
  const [feedError, setFeedError] = useState<string | null>(null)
  // Compose-first request flow: the Request button writes the request in
  // a popup; tapping a live request bubble reopens it — 'edit' for the
  // requester (rewrite / cancel), 'answer' for the person it's sent to.
  const [requestDialog, setRequestDialog] = useState<null | { mode: 'compose' | 'edit' | 'answer'; stepId: string; queryId?: string }>(null)
  // Task dialog — compose writes a brand-new task, edit reopens one of
  // mine that's still open (text + deadline editable, completable)
  const [taskDialog, setTaskDialog] = useState<null | { mode: 'compose'; stepId: string } | { mode: 'edit'; entry: CaseEntry }>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const refreshAll = () => {
    refresh()
    queryClient.invalidateQueries({ queryKey: queryKeys.requests })
  }

  const uploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setFeedBusy(true)
    setFeedError(null)
    const supabase = createClient()
    for (const file of Array.from(files)) {
      const ext = file.name.split('.').pop()
      const path = `${caseId}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`
      const { data: up, error: upErr } = await supabase.storage
        .from('case_attachments')
        .upload(path, file, { cacheControl: '3600', upsert: false })
      if (upErr) { setFeedError(`Upload failed: ${file.name}`); continue }
      const res = await saveAttachment(caseId, {
        file_name: file.name,
        file_path: up.path,
        file_size: file.size,
        file_type: file.type,
      })
      const savedId = (res as { data?: { id?: string } }).data?.id
      if (savedId) setStaged(s => [...s, { id: savedId, name: file.name }])
      else setFeedError(`Upload failed: ${file.name}`)
    }
    setFeedBusy(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  const sendFeedMessage = async (stepId: string) => {
    if (feedBusy || (!feedText.trim() && staged.length === 0)) return
    // Optimistic — the message renders immediately; the server action and
    // refetch confirm it in the background. Rolled back on failure.
    const text = feedText
    const files = staged
    // Files sent with no caption get the same "Attached file:" body the
    // bot writes — the feed never shows a contextless attachment bubble.
    const body = text.trim() || (files.length ? `Attached file: ${files.map(f => f.name).join(', ')}` : '')
    const tempId = `temp-${Date.now()}`
    const optimistic: CaseEntry = {
      id: tempId,
      case_id: caseId,
      step_id: stepId,
      kind: 'note',
      body: body || null,
      created_by: meId,
      created_at: new Date().toISOString(),
      due_date: null,
      waiting_on: null,
      completed_at: null,
      completed_by: null,
      query_id: null,
      request_part: null,
      author: meId ? usersById[meId] ?? { display_name: 'Me', email: '' } : null,
    }
    setEntries(prev => [...prev, optimistic])
    if (files.length) {
      setAttachmentsByEntry(prev => ({
        ...prev,
        [tempId]: files.map(f => ({ id: f.id, file_name: f.name, file_path: '', file_type: null, file_size: null })),
      }))
    }
    setFeedText('')
    setStaged([])
    setFeedError(null)
    setFeedBusy(true)
    const r = await postStepMessage(caseId, stepId, body, files.map(f => f.id))
    setFeedBusy(false)
    if (r.error) {
      setEntries(prev => prev.filter(e => e.id !== tempId))
      setAttachmentsByEntry(prev => { const n = { ...prev }; delete n[tempId]; return n })
      setFeedText(text)
      setStaged(files)
      setFeedError(r.error)
      return
    }
    refreshAll()
  }

  // Query/entry mutations apply locally first (the UI flips instantly),
  // then the server action confirms in the background. On failure the
  // snapshots are restored and the error surfaces in the composer.
  const patchEntries = (ids: string[], patch: Partial<CaseEntry>) => {
    const before = new Map(entries.filter(e => ids.includes(e.id)).map(e => [e.id, e]))
    setEntries(entries.map(e => (ids.includes(e.id) ? { ...e, ...patch } : e)))
    return before
  }

  // Compose-first request flow — each mutation creates its own feed
  // message. Optimistic temp entry + query render instantly, then swap
  // to the real ids when the server confirms; rollback on failure.
  const sendRequest = async (stepId: string, body: string) => {
    const now = new Date().toISOString()
    const tempEntryId = `temp-${Date.now()}`
    const tempQueryId = `temp-q-${Date.now()}`
    const isCsr = meId === csrId
    setFeedError(null)
    setEntries(prev => [...prev, {
      id: tempEntryId,
      case_id: caseId,
      step_id: stepId,
      kind: 'note',
      body,
      created_by: meId,
      created_at: now,
      due_date: null,
      waiting_on: null,
      completed_at: null,
      completed_by: null,
      query_id: tempQueryId,
      request_part: 'question',
      author: meId ? usersById[meId] ?? { display_name: 'Me', email: '' } : null,
    }])
    setQueries(q => ({ ...q, [tempQueryId]: {
      id: tempQueryId,
      case_id: caseId,
      step_id: stepId,
      opened_by: meId,
      assigned_to: isCsr ? legalId : csrId,
      direction: isCsr ? 'csr_to_legal' : 'legal_to_csr',
      status: 'open',
      created_at: now,
      closed_at: null,
      answered_at: null,
      answered_by: null,
      seen_at: null,
      seen_by: null,
    } }))
    setRequestDialog(null)

    const r = await sendStepRequest(caseId, stepId, body)
    if (r.error) {
      setEntries(prev => prev.filter(e => e.id !== tempEntryId))
      setQueries(q => { const n = { ...q }; delete n[tempQueryId]; return n })
      setFeedError(r.error)
      return
    }
    if (r.queryId && r.entryId) {
      const realQ = r.queryId as string
      const realE = r.entryId as string
      setQueries(q => {
        const temp = q[tempQueryId]
        if (!temp) return q
        const n = { ...q }
        delete n[tempQueryId]
        n[realQ] = { ...temp, id: realQ }
        return n
      })
      setEntries(prev => prev.map(e => (e.id === tempEntryId ? { ...e, id: realE, query_id: realQ } : e)))
    }
    refreshAll()
  }

  const answerRequest = async (queryId: string, stepId: string, body: string) => {
    const now = new Date().toISOString()
    const tempEntryId = `temp-${Date.now()}`
    const prevQuery = queries[queryId]
    setFeedError(null)
    setEntries(prev => [...prev, {
      id: tempEntryId,
      case_id: caseId,
      step_id: stepId,
      kind: 'note',
      body,
      created_by: meId,
      created_at: now,
      due_date: null,
      waiting_on: null,
      completed_at: null,
      completed_by: null,
      query_id: queryId,
      request_part: 'answer',
      author: meId ? usersById[meId] ?? { display_name: 'Me', email: '' } : null,
    }])
    if (prevQuery) {
      setQueries(q => ({ ...q, [queryId]: { ...prevQuery, status: 'answered', answered_at: now, answered_by: meId } }))
    }
    setRequestDialog(null)

    const r = await answerStepRequest(queryId, body)
    if (r.error) {
      setEntries(prev => prev.filter(e => e.id !== tempEntryId))
      if (prevQuery) setQueries(q => ({ ...q, [queryId]: prevQuery }))
      setFeedError(r.error)
      return
    }
    if (r.entryId) {
      setEntries(prev => prev.map(e => (e.id === tempEntryId ? { ...e, id: r.entryId as string } : e)))
    }
    refreshAll()
  }

  const editRequest = async (queryId: string, body: string) => {
    const target = entries.find(e => e.query_id === queryId && e.request_part === 'question')
    setFeedError(null)
    setRequestDialog(null)
    if (!target) return
    const prevBody = target.body
    setEntries(prev => prev.map(e => (e.id === target.id ? { ...e, body } : e)))
    const r = await editStepRequest(queryId, body)
    if (r.error) {
      setEntries(prev => prev.map(e => (e.id === target.id ? { ...e, body: prevBody } : e)))
      setFeedError(r.error)
      return
    }
    refreshAll()
  }

  const cancelRequest = async (queryId: string) => {
    const prev = queries[queryId]
    if (!prev) return
    setQueries(q => ({ ...q, [queryId]: { ...prev, status: 'cancelled', closed_at: new Date().toISOString() } }))
    const r = await cancelStepRequest(queryId)
    if (r.error) {
      setQueries(q => ({ ...q, [queryId]: prev }))
      setFeedError(r.error)
      return
    }
    refreshAll()
  }

  // Compose-first task flow — mirrors the request flow. Compose creates
  // the task message outright; tapping one of my open tasks reopens it
  // for edits or completion.
  const composeTask = async (stepId: string, body: string, dueDate: string, dueTime: string) => {
    if (!dueDate) { setFeedError('Pick a due date'); return }
    const tempId = `temp-${Date.now()}`
    setFeedError(null)
    setEntries(prev => [...prev, {
      id: tempId,
      case_id: caseId,
      step_id: stepId,
      kind: 'action',
      body,
      created_by: meId,
      created_at: new Date().toISOString(),
      due_date: dueDate,
      due_time: dueTime || null,
      waiting_on: null,
      completed_at: null,
      completed_by: null,
      query_id: null,
      request_part: null,
      author: meId ? usersById[meId] ?? { display_name: 'Me', email: '' } : null,
    }])
    setTaskDialog(null)
    const r = await createTask(caseId, stepId, body, dueDate, dueTime || undefined)
    if (r.error) {
      setEntries(prev => prev.filter(e => e.id !== tempId))
      setFeedError(r.error)
      return
    }
    if (r.entryId) {
      setEntries(prev => prev.map(e => (e.id === tempId ? { ...e, id: r.entryId as string } : e)))
    }
    refreshAll()
  }

  const saveTask = async (entry: CaseEntry, body: string, dueDate: string, dueTime: string) => {
    if (!dueDate) { setFeedError('Pick a due date'); return }
    setFeedError(null)
    setFeedBusy(true)
    const prev = patchEntries([entry.id], {
      body,
      due_date: dueDate,
      due_time: dueTime || null,
    })
    setTaskDialog(null)
    const r = await updateAction(entry.id, caseId, body, dueDate, undefined, dueTime || undefined)
    if (r.error) {
      setEntries(p => p.map(e => prev.get(e.id) ?? e))
      setFeedError(r.error)
      setFeedBusy(false)
      return
    }
    setFeedBusy(false)
    refreshAll()
  }

  const completeTask = async (entry: CaseEntry) => {
    setFeedError(null)
    setFeedBusy(true)
    const prev = patchEntries([entry.id], { completed_at: new Date().toISOString(), completed_by: meId })
    setTaskDialog(null)
    const r = await completeAction(entry.id, caseId)
    if (r.error) {
      setEntries(p => p.map(e => prev.get(e.id) ?? e))
      setFeedError(r.error)
      setFeedBusy(false)
      return
    }
    setFeedBusy(false)
    refreshAll()
  }

  const handleMove = async (stepId: string) => {
    await moveToStep(caseId, stepId)
    refresh()
  }

  // All steps live on one track; the transform is -viewIdx*100 + dragPct.
  // navTo animates the drag delta to the target, then swaps the index —
  // the end position is identical so there's no visual jump.
  const navTo = (i: number) => {
    if (i === viewIdx || i < 0 || i >= steps.length || animating) return
    setAnimating(true)
    setDragPct((viewIdx - i) * 100)
    window.setTimeout(() => {
      setViewIdx(i)
      setDragPct(0)
      setAnimating(false)
    }, 220)
  }

  const snapBack = () => {
    setAnimating(true)
    setDragPct(0)
    window.setTimeout(() => setAnimating(false), 200)
    touchStartX.current = null
    swipeAxis.current = null
  }

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
    touchStartY.current = e.touches[0].clientY
    swipeAxis.current = null
  }

  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null || animating) return
    const dx = e.touches[0].clientX - touchStartX.current
    const dy = e.touches[0].clientY - touchStartY.current
    if (swipeAxis.current === 'v') return // gesture already claimed by vertical scroll
    if (swipeAxis.current === null) {
      // Dead zone — the first 10px of travel decides the axis so tiny
      // horizontal drift during a message scroll never nudges the track.
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
      swipeAxis.current = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v'
      if (swipeAxis.current === 'v') return
    }
    const w = slideRef.current?.offsetWidth || 1
    const atEdge = (viewIdx === 0 && dx > 0) || (viewIdx === steps.length - 1 && dx < 0)
    setDragPct((dx / w) * (atEdge ? 25 : 100)) // rubber-band at the ends
  }

  const onTouchEnd = () => {
    if (touchStartX.current === null) return
    if (dragPct < -30) navTo(viewIdx + 1)
    else if (dragPct > 30) navTo(viewIdx - 1)
    else snapBack()
    touchStartX.current = null
    swipeAxis.current = null
  }

  // Track is exactly the viewed panel's height — sibling panels render
  // for the swipe but can't stretch the column. ResizeObserver keeps it
  // synced as the viewed panel's content changes (region measure, feed
  // growth, request slot toggling). MUST stay above the early returns —
  // a hook below them crashes the whole panel (React #310).
  const [viewedH, setViewedH] = useState<number | null>(null)
  useLayoutEffect(() => {
    const viewed = slideRef.current?.querySelectorAll('[data-step-panel]')[viewIdx] as HTMLElement | undefined
    if (!viewed) { setViewedH(null); return }
    const update = () => setViewedH(viewed.offsetHeight)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(viewed)
    return () => ro.disconnect()
  }, [viewIdx])

  if (isLoading) {
    return (
      <div className="px-4 md:px-6 space-y-3 animate-pulse">
        <div className="h-12 rounded-xl bg-[hsl(var(--color-surface-hover))]" />
        <div className="flex gap-1.5 justify-center py-2">
          {[0, 1, 2, 3, 4].map(i => (
            <div key={i} className="w-2 h-2 rounded-full bg-[hsl(var(--color-surface-hover))]" />
          ))}
        </div>
        <div className="h-24 rounded-xl bg-[hsl(var(--color-surface-hover))]" />
        <div className="h-16 rounded-xl bg-[hsl(var(--color-surface-hover))]" />
        <div className="h-16 rounded-xl bg-[hsl(var(--color-surface-hover))]" />
      </div>
    )
  }

  if (queryError) {
    return (
      <div className="px-4 md:px-6 py-8 text-center text-red-400">
        Failed to load workflow.
        <p className="text-xs text-[hsl(var(--color-text-secondary))] mt-2">{queryError.message}</p>
      </div>
    )
  }

  const nameOf = (id?: string | null) => {
    if (!id) return 'Someone'
    const u = usersById[id]
    return u?.display_name || u?.email?.split('@')[0] || 'Someone'
  }

  // One chronological feed per step: plain messages (old notes, request
  // messages) + thin event lines for request lifecycle and action set/done.
  const feedFor = (stepId: string): FeedItem[] => {
    const items: FeedItem[] = []
    for (const e of entries.filter(e => e.step_id === stepId)) {
      if (e.kind === 'action') {
        items.push({ kind: 'msg', at: e.created_at, key: e.id, entry: e })
        items.push({ kind: 'event', at: e.created_at, key: `a-${e.id}`, icon: 'action', text: `${nameOf(e.created_by)} set a task` })
        if (e.completed_at) {
          items.push({ kind: 'event', at: e.completed_at, key: `ad-${e.id}`, icon: 'done', text: `${nameOf(e.completed_by)} completed a task` })
        }
      } else if (e.kind === 'system') {
        items.push({ kind: 'event', at: e.created_at, key: `s-${e.id}`, icon: 'system', text: `${nameOf(e.created_by)} ${e.body}` })
      } else {
        items.push({ kind: 'msg', at: e.created_at, key: e.id, entry: e })
      }
    }
    for (const q of Object.values(queries).filter(q => q.step_id === stepId)) {
      items.push({ kind: 'event', at: q.created_at, key: `q-${q.id}`, icon: 'request', text: `${nameOf(q.opened_by)} sent a request` })
      if (q.answered_at) items.push({ kind: 'event', at: q.answered_at, key: `qa-${q.id}`, icon: 'answer', text: `${nameOf(q.answered_by)} answered the request` })
      if (q.seen_at) items.push({ kind: 'event', at: q.seen_at, key: `qs-${q.id}`, icon: 'seen', text: `${nameOf(q.seen_by)} marked the request seen` })
      if (q.status === 'cancelled' && q.closed_at) items.push({ kind: 'event', at: q.closed_at, key: `qc-${q.id}`, icon: 'cancel', text: `${nameOf(q.opened_by)} cancelled the request` })
    }
    // Oldest first — chat-style, newest message at the bottom by the input
    return items.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
  }

  const viewedStep = steps[viewIdx]

  const composerProps = {
    text: feedText,
    setText: setFeedText,
    staged,
    onRemoveStaged: (id: string) => setStaged(s => s.filter(x => x.id !== id)),
    busy: feedBusy,
    error: feedError,
    fileRef,
    onUpload: uploadFiles,
  }

  // One full step view (header + dots + board). All steps stay mounted on
  // the track so mid-gesture DOM never changes — that's what kills drags.
  const renderStep = (i: number) => {
    const s = steps[i]
    if (!s) return null
    const isActive = s.id === currentStepId
    const isDone = !!s.completed_at && !isActive
    const feed = feedFor(s.id)

    return (
      <div key={s.id} data-step-panel className="w-full shrink-0 align-top px-4 md:px-6">
        {/* Step header panel — state shown by a left accent strip */}
        <div
          className={`rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] px-3 py-3 flex items-center gap-2 mb-2 border-l-[3px] ${
            isActive
              ? 'border-l-[hsl(var(--color-primary))]'
              : isDone
                ? 'border-l-green-500'
                : 'border-l-transparent'
          }`}
        >
          <button
            onClick={() => navTo(i - 1)}
            disabled={i === 0}
            className="w-9 h-9 rounded-xl bg-[hsl(var(--color-surface-active))] flex items-center justify-center text-[hsl(var(--color-text-secondary))] disabled:opacity-30 shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[hsl(var(--color-text-muted))]">
              Step {i + 1} of {steps.length}
            </p>
            <p className="text-base font-semibold text-[hsl(var(--color-text-primary))] truncate mt-0.5">
              {s.name}
            </p>
            <p className={`text-[11px] font-medium mt-0.5 ${
              isActive
                ? 'text-[hsl(var(--color-primary))]'
                : isDone
                  ? 'text-green-500'
                  : 'text-[hsl(var(--color-text-muted))]'
            }`}>
              {isActive ? 'Active' : isDone ? 'Completed' : 'Upcoming'}
              {!s.is_required ? ' · optional' : ''}
            </p>
          </div>
          <button
            onClick={() => navTo(i + 1)}
            disabled={i === steps.length - 1}
            className="w-9 h-9 rounded-xl bg-[hsl(var(--color-surface-active))] flex items-center justify-center text-[hsl(var(--color-text-secondary))] disabled:opacity-30 shrink-0"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Step position dots */}
        <div className="flex justify-center gap-1.5 mb-3">
          {steps.map((st, di) => (
            <button
              key={st.id}
              onClick={() => navTo(di)}
              className={`h-1.5 rounded-full transition-all ${
                di === i
                  ? 'w-5 bg-[hsl(var(--color-primary))]'
                  : st.completed_at && st.id !== currentStepId
                    ? 'w-1.5 bg-green-500/60'
                    : 'w-1.5 bg-[hsl(var(--color-surface-active))]'
              }`}
            />
          ))}
        </div>

        {/* Step content — sits directly on the page background */}
        <div className="space-y-3">
          {!isActive && !(caseStatus || '').toLowerCase().startsWith('complet') && (
            <Button
              onClick={() => handleMove(s.id)}
              disabled={s.step_type === 'presale' && eligibilityItems.length > 0 && (!eligibility.statusCompleted || !eligibility.documentsCompleted)}
              className="w-full"
            >
              {s.step_type === 'presale' && eligibilityItems.length > 0 && (!eligibility.statusCompleted || !eligibility.documentsCompleted)
                ? 'Complete eligibility first'
                : 'Move to this step'}
            </Button>
          )}

          {s.step_type === 'presale' && (
            <button
              onClick={() => { if (!paneNav(`/cases/${caseId}/agreement`)) router.push(`/cases/${caseId}/agreement`) }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] px-4 py-2.5 text-sm font-medium text-[hsl(var(--color-text-primary))] hover:bg-[hsl(var(--color-surface-hover))] transition-colors"
            >
              <FileSignature className="w-4 h-4" />
              Service agreement
            </button>
          )}

          {s.step_type === 'eligibility' && (
            <EligibilityButton caseId={caseId} eligibility={eligibility} inactive={!isActive} />
          )}

          {s.step_type === 'closure' && (
            (caseStatus || '').toLowerCase().startsWith('complet') ? (
              <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-2.5 text-sm font-semibold text-green-500">
                <Check className="w-4 h-4" />
                Case completed
              </div>
            ) : (
              <Button
                onClick={async () => {
                  if (!completeArmed) {
                    setCompleteArmed(true)
                    setTimeout(() => setCompleteArmed(false), 4000)
                    return
                  }
                  setCompleting(true)
                  const r = await completeCase(caseId)
                  setCompleting(false)
                  setCompleteArmed(false)
                  if (!r.error) {
                    setCaseStatus('Completed')
                    queryClient.invalidateQueries({ queryKey: queryKeys.workflow(caseId) })
                  }
                }}
                disabled={completing}
                className={`w-full ${completeArmed ? 'bg-green-600 hover:bg-green-600' : ''}`}
              >
                {completing ? 'Completing…' : completeArmed ? 'Tap again to confirm completion' : 'Complete case'}
              </Button>
            )
          )}

          <StepFeed
            stepId={s.id}
            canPost={isActive && !(caseStatus || '').toLowerCase().startsWith('complet')}
            feed={feed}
            queries={queries}
            meId={meId}
            csrId={csrId}
            legalId={legalId}
            attachmentsByEntry={attachmentsByEntry}
            busy={feedBusy}
            onOpenRequestDialog={(mode, queryId) => setRequestDialog({ mode, stepId: s.id, queryId })}
            onComposeTask={() => setTaskDialog({ mode: 'compose', stepId: s.id })}
            onTaskTap={(entry) => { if (!(caseStatus || '').toLowerCase().startsWith('complet')) setTaskDialog({ mode: 'edit', entry }) }}
          />
        </div>
      </div>
    )
  }

  return (
    <div
      ref={slideRef}
      className="space-y-3 [touch-action:pan-y]"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={snapBack}
    >
      {(caseStatus || '').toLowerCase().startsWith('complet') && (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 flex items-center gap-3">
          <Check className="w-4 h-4 text-green-500 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-green-500">Case completed</p>
            <p className="text-xs text-[hsl(var(--color-text-secondary))]">View only — reopen to continue working on it.</p>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={reopening}
            onClick={async () => {
              setReopening(true)
              const r = await reopenCase(caseId)
              setReopening(false)
              if (!r.error) {
                setCaseStatus('In Progress')
                queryClient.invalidateQueries({ queryKey: queryKeys.workflow(caseId) })
                queryClient.invalidateQueries({ queryKey: queryKeys.myActions })
              }
            }}
            className="shrink-0"
          >
            {reopening ? 'Reopening…' : 'Reopen case'}
          </Button>
        </div>
      )}

      {steps.length === 0 ? (
        <div className="rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface-secondary))] p-6 text-center">
          <p className="text-sm text-[hsl(var(--color-text-secondary))]">No steps on this case yet</p>
        </div>
      ) : (
        // Bleed to the screen edges; each panel carries the page padding
        // itself so neighbors never touch during the slide.
        <div className="-mx-4 md:-mx-6 overflow-x-clip">
          {/* Track height = the VIEWED panel's height. Siblings render
              in-flow for the swipe, but a tall off-screen step (long
              non-active feed) must not stretch the track — that was the
              phantom page scroll. */}
          <div
            className="flex items-start will-change-transform overflow-y-clip"
            style={{
              height: viewedH ?? undefined,
              transform: `translateX(${-viewIdx * 100 + dragPct}%)`,
              transition: animating ? 'transform 200ms ease-out' : 'none',
            }}
          >
            {steps.map((_, i) => renderStep(i))}
          </div>
        </div>
      )}

      {/* Composer — ONE fixed overlay on both platforms, bound to the
          viewed step. Outside the transform track so it never rides a
          swipe, and outside the scrollport so it can never create
          scrollable space below itself. Mobile: pinned above the tab bar
          by classes; desktop: pinned to the pane column's bottom edge by
          the region measure. */}
      {viewedStep && viewedStep.id === currentStepId && (
        <div
          data-step-composer
          onTouchStart={e => e.stopPropagation()}
          onTouchMove={e => e.stopPropagation()}
          onTouchEnd={e => e.stopPropagation()}
          className="fixed z-40 px-4 py-2.5 bg-[hsl(var(--color-background))] max-md:left-0 max-md:right-0 max-md:bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-0"
          style={kbOffset ? { bottom: kbOffset } : undefined}
        >
          <FeedComposer stepId={viewedStep.id} {...composerProps} onSend={() => sendFeedMessage(viewedStep.id)} />
        </div>
      )}

      {/* Request compose/edit/answer popup */}
      {requestDialog && (
        <RequestDialog
          mode={requestDialog.mode}
          busy={feedBusy}
          anchorRef={slideRef}
          questionText={
            requestDialog.queryId
              ? entries.find(e => e.query_id === requestDialog.queryId && e.request_part === 'question')?.body ?? ''
              : ''
          }
          onSubmit={(text) => {
            if (requestDialog.mode === 'compose') sendRequest(requestDialog.stepId, text)
            else if (requestDialog.mode === 'answer') answerRequest(requestDialog.queryId!, requestDialog.stepId, text)
            else editRequest(requestDialog.queryId!, text)
          }}
          onCancelRequest={requestDialog.mode === 'edit' && requestDialog.queryId ? () => { setRequestDialog(null); cancelRequest(requestDialog.queryId!) } : undefined}
          onClose={() => setRequestDialog(null)}
        />
      )}

      {/* Task compose/edit popup */}
      {taskDialog && (
        <TaskDialog
          mode={taskDialog.mode}
          entry={taskDialog.mode === 'edit' ? taskDialog.entry : null}
          busy={feedBusy}
          anchorRef={slideRef}
          onSave={(body, d, t) => {
            if (taskDialog.mode === 'compose') composeTask(taskDialog.stepId, body, d, t)
            else saveTask((taskDialog as { mode: 'edit'; entry: CaseEntry }).entry, body, d, t)
          }}
          onComplete={taskDialog.mode === 'edit' ? () => completeTask((taskDialog as { mode: 'edit'; entry: CaseEntry }).entry) : undefined}
          onClose={() => setTaskDialog(null)}
        />
      )}
    </div>
  )
}

// ============================================================
// Eligibility — one button into the combined confirm page
// ============================================================
function EligibilityButton({ caseId, eligibility, inactive = false }: {
  caseId: string
  eligibility: CaseEligibilityState
  inactive?: boolean
}) {
  const paneNav = usePaneNavigate()
  const doneCount = (eligibility.statusCompleted ? 1 : 0) + (eligibility.documentsCompleted ? 1 : 0)
  const done = doneCount === 2
  const href = `/cases/${caseId}/eligibility`

  const content = (
    <>
      <ShieldCheck className={`w-5 h-5 shrink-0 ${done ? 'text-green-500' : 'text-red-400'}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[hsl(var(--color-text-primary))]">Confirm eligibility</p>
        <p className="text-xs text-[hsl(var(--color-text-secondary))] truncate mt-0.5">
          {done ? 'Status + documents confirmed' : doneCount === 0 ? 'Status + documents' : '1 of 2 confirmed'}
        </p>
      </div>
      {done ? (
        <span className="text-xs font-medium text-green-400">Done</span>
      ) : (
        <ChevronRight className="w-5 h-5 text-[hsl(var(--color-text-muted))] shrink-0" />
      )}
    </>
  )

  const cls = `flex items-center gap-3 rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] px-4 py-3.5 ${inactive ? 'opacity-70' : ''}`
  return inactive ? (
    <div className={cls}>{content}</div>
  ) : (
    <Link
      href={href}
      onClick={(e) => { if (paneNav(href)) e.preventDefault() }}
      className={`${cls} hover:bg-[hsl(var(--color-surface-hover))] transition-colors`}
    >
      {content}
    </Link>
  )
}

// ============================================================
// Step feed — messages + thin event lines + composer + requests
// ============================================================
interface FeedAttachment {
  id: string
  file_name: string
  file_path: string
  file_type: string | null
  file_size: number | null
}

type FeedItem =
  | { kind: 'msg'; at: string; key: string; entry: CaseEntry }
  | { kind: 'event'; at: string; key: string; icon: 'request' | 'answer' | 'seen' | 'action' | 'done' | 'cancel' | 'system'; text: string }

const EVENT_META = {
  request: { Icon: MessageSquare, cls: 'text-amber-400' },
  answer: { Icon: CornerDownRight, cls: 'text-green-400' },
  seen: { Icon: CheckCheck, cls: 'text-[hsl(var(--color-text-muted))]' },
  action: { Icon: Zap, cls: 'text-[hsl(var(--color-primary))]' },
  done: { Icon: CheckCheck, cls: 'text-green-500' },
  cancel: { Icon: X, cls: 'text-red-400' },
  system: { Icon: Check, cls: 'text-[hsl(var(--color-text-muted))]' },
} as const

function EventLine({ icon, text, at }: { icon: keyof typeof EVENT_META; text: string; at: string }) {
  const { Icon, cls } = EVENT_META[icon]
  return (
    <div className="flex items-center gap-2 py-1">
      <div className="h-px flex-1 bg-[hsl(var(--color-border))]" />
      <Icon className={`w-3 h-3 shrink-0 ${cls}`} />
      <p className="text-[11px] text-[hsl(var(--color-text-muted))] whitespace-nowrap">
        {text} · {new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
      </p>
      <div className="h-px flex-1 bg-[hsl(var(--color-border))]" />
    </div>
  )
}

function formatDue(d: string | null, t?: string | null) {
  if (!d) return 'no date'
  const date = new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  return t ? `${date} ${t.slice(0, 5)}` : date
}

function FeedMessage({ entry, query, attachments, mine, right, onTaskTap, onQuestionTap, lit }: {
  entry: CaseEntry
  query?: CaseQuery
  attachments: FeedAttachment[]
  mine: boolean
  right: boolean
  onTaskTap?: () => void
  onQuestionTap?: () => void
  lit?: boolean
}) {
  const author = entry.author?.display_name || entry.author?.email?.split('@')[0] || 'Someone'
  const isQuestion = entry.request_part === 'question'
  const isAnswer = entry.request_part === 'answer'
  const isAction = entry.kind === 'action'
  const actionDone = !!entry.completed_at
  const overdue = isAction && !actionDone && entry.due_date && new Date(entry.due_date).getTime() < new Date(new Date().toDateString()).getTime()
  const live = !!query && (query.status === 'open' || query.status === 'answered' || lit)
  const handleTap = onQuestionTap ?? onTaskTap

  const openFile = async (a: FeedAttachment) => {
    const url = await getAttachmentUrl(a.file_path)
    if (url) window.open(url, '_blank')
  }

  return (
    <div className={`flex ${right ? 'justify-end' : 'justify-start'}`}>
    <div
      onClick={handleTap}
      className={`rounded-xl border px-3.5 py-2.5 transition-colors max-w-[85%] ${
        isAction && !actionDone
          ? overdue
            ? 'border-red-500/60 bg-red-500/5'
            : 'border-orange-400/60 bg-orange-400/5'
          : isAction
            ? 'border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] opacity-70'
          : isQuestion && live
          ? 'border-amber-400/60 bg-amber-400/5'
          : isAnswer && live
            ? 'border-green-500/50 bg-green-500/5'
            : 'border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))]'
      } ${handleTap ? 'cursor-pointer' : ''}`}
    >
      <div className={`flex items-baseline gap-2 ${right ? 'flex-row-reverse' : ''}`}>
        <p className="text-xs font-semibold text-[hsl(var(--color-text-primary))]">{author}</p>
        <p className="text-[10px] text-[hsl(var(--color-text-muted))]">
          {new Date(entry.created_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
        </p>
        <span className={`${right ? 'mr-auto' : 'ml-auto'} flex items-center gap-1.5 shrink-0`}>
          {isAction && (
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
              actionDone ? 'bg-green-500/15 text-green-400'
              : overdue ? 'bg-red-500/15 text-red-400'
              : 'bg-orange-500/15 text-orange-400'
            }`}>
              {actionDone ? 'Task · done' : `Task · due ${formatDue(entry.due_date, entry.due_time)}`}
            </span>
          )}
          {isQuestion && (
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
              live ? 'bg-amber-400/15 text-amber-400' : 'bg-[hsl(var(--color-surface-active))] text-[hsl(var(--color-text-muted))]'
            }`}>
              Requested
            </span>
          )}
          {isAnswer && (
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
              live ? 'bg-green-500/15 text-green-400' : 'bg-[hsl(var(--color-surface-active))] text-[hsl(var(--color-text-muted))]'
            }`}>
              Answer
            </span>
          )}
        </span>
      </div>
      {entry.body && (
        <p className="text-sm text-[hsl(var(--color-text-primary))] whitespace-pre-wrap mt-1">{entry.body}</p>
      )}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {attachments.map(a => (
            <button
              key={a.id}
              onClick={(e) => { e.stopPropagation(); openFile(a) }}
              className="flex items-center gap-1.5 rounded-lg bg-[hsl(var(--color-surface-active))] px-2.5 py-1.5 text-xs text-[hsl(var(--color-text-secondary))] hover:text-[hsl(var(--color-text-primary))] transition-colors"
            >
              <PaperclipIcon className="w-3 h-3" />
              <span className="max-w-[180px] truncate">{a.file_name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
    </div>
  )
}

function StepFeed({ stepId, canPost, feed, queries, meId, csrId, legalId, attachmentsByEntry, busy, onOpenRequestDialog, onComposeTask, onTaskTap }: {
  stepId: string
  canPost: boolean
  feed: FeedItem[]
  queries: Record<string, CaseQuery>
  meId: string | null
  csrId: string | null
  legalId: string | null
  attachmentsByEntry: Record<string, FeedAttachment[]>
  busy: boolean
  onOpenRequestDialog: (mode: 'compose' | 'edit' | 'answer', queryId?: string) => void
  onComposeTask: () => void
  onTaskTap: (entry: CaseEntry) => void
}) {
  const stepQueries = Object.values(queries).filter(q => q.step_id === stepId)
  // The newest request thread keeps its colors permanently — the feed
  // always shows where the ball is; only older threads fade to grey.
  const latestLitId = stepQueries
    .filter(q => q.status !== 'cancelled')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0]?.id
  const myOpen = stepQueries.find(q => q.opened_by === meId && q.status === 'open')
  const toAnswer = stepQueries.find(q => q.assigned_to === meId && q.status === 'open')

  // Bubble side: participants see their own messages right / others left.
  // An uninvolved viewer (admin etc.) sees CSR left, legal right.
  const viewerIsParty = meId === csrId || meId === legalId
  const alignRight = (authorId: string | null) =>
    authorId === meId || (!viewerIsParty && authorId === legalId)

  // Fill the space down to the pinned composer so the message column can
  // anchor to the bottom of it — last message hugs the input, empty space
  // collects at the top of the chat area. The composer is a fixed overlay
  // on BOTH platforms — outside the scrollport, it can never create
  // scrollable space below itself. Desktop pins it to the pane column's
  // bottom edge; mobile to just above the tab bar. Measured before paint.
  const regionRef = useRef<HTMLDivElement>(null)
  const tailRef = useRef<HTMLDivElement>(null)
  const [regionH, setRegionH] = useState<number | null>(null)
  const [tailH, setTailH] = useState(44)
  useLayoutEffect(() => {
    const measure = () => {
      const el = regionRef.current
      if (!el) { setRegionH(null); return }
      const composer = document.querySelector<HTMLElement>('[data-step-composer]')
      if (!composer) return // overlay mounts in the same commit; next render re-measures
      if (window.innerWidth >= 768) {
        // Find the pane scroll column by computed overflow — the column's
        // class is md:prefixed so a .overflow-y-auto selector misses it.
        let scroller = el.parentElement
        while (scroller && scroller !== document.body) {
          const oy = getComputedStyle(scroller).overflowY
          if (oy === 'auto' || oy === 'scroll') break
          scroller = scroller.parentElement
        }
        if (!scroller || scroller === document.body) { setRegionH(null); return }
        const sRect = scroller.getBoundingClientRect()
        // Pin the overlay flush to the column's bottom edge, full column
        // width — viewport coords, immune to pane padding entirely.
        composer.style.left = `${sRect.left}px`
        composer.style.width = `${sRect.width}px`
        composer.style.bottom = `${window.innerHeight - sRect.bottom}px`
        const docTop = el.getBoundingClientRect().top - sRect.top + scroller.scrollTop
        // Region fills down to the overlay's top edge. Nothing lives below
        // the overlay inside the scroller, so the column can never scroll.
        setRegionH(Math.max(sRect.height - composer.getBoundingClientRect().height - docTop, 160))
        if (observedScroller !== scroller) {
          observedScroller = scroller
          ro.observe(scroller)
        }
        return
      }
      // Mobile: overlay is class-pinned above the tab bar.
      composer.style.left = ''
      composer.style.width = ''
      composer.style.bottom = ''
      const composerTop = composer.getBoundingClientRect().top
      const docTop = el.getBoundingClientRect().top + window.scrollY
      // Fill so the region's bottom edge lands exactly on the composer's
      // top edge (auto-handles composer height + safe-area inset).
      // composerTop is viewport-space, docTop document-space — no scrollY
      // on composerTop or the region overshoots by the scroll position.
      setRegionH(Math.max(composerTop - docTop, 160))
      // Tail below the region = the composer's occluded zone, so the
      // anchored bottom lands flush on it and the last message can scroll
      // clear. Below-space is measured inside THIS step's panel only —
      // document.scrollHeight would be contaminated by sibling panels in
      // the swipe track. 80 = the page-level bottom padding.
      const docBottom = el.getBoundingClientRect().bottom + window.scrollY
      const panel = el.closest('[data-step-panel]')
      const panelBottom = (panel?.getBoundingClientRect().bottom ?? el.getBoundingClientRect().bottom) + window.scrollY
      const belowWithoutTail = panelBottom - docBottom - (tailRef.current?.offsetHeight ?? 0) + 80
      setTailH(Math.max(window.innerHeight - composerTop - belowWithoutTail, 0))
    }
    let observedScroller: Element | null = null
    let raf = 0
    const queued = () => {
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; measure() })
    }
    // ro must exist before the first measure() — the desktop branch calls
    // ro.observe(scroller) inside it, so a later const would be TDZ'd.
    const ro = new ResizeObserver(measure)
    measure()
    window.addEventListener('resize', measure)
    // Capture-phase scroll: any ancestor scrolling (incl. the horizontal
    // pane track sliding columns sideways) needs an overlay re-pin.
    window.addEventListener('scroll', queued, true)
    // Composer height changes (textarea growth, staged files, errors) don't
    // change the deps below — watch it directly so the fill re-measures.
    const overlay = document.querySelector<HTMLElement>('[data-step-composer]')
    if (overlay) ro.observe(overlay)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', queued, true)
      if (raf) cancelAnimationFrame(raf)
      ro.disconnect()
    }
    // Deps, not every-render: a setState here must not be able to retrigger
    // the effect (infinite-loop guard). Re-measure when the feed grows or
    // the composer/request-slot above can change height.
  }, [canPost, feed.length, queries])

  // Open at the bottom instantly — the anchored feed means a short chat
  // sits near the composer, so landing at scrollTop 0 shows empty space.
  // The region is its own scrollport now — snap it directly.
  const snappedRef = useRef(false)
  useLayoutEffect(() => {
    if (snappedRef.current || regionH == null || !feed.length) return
    snappedRef.current = true
    regionRef.current?.scrollTo({ top: regionRef.current.scrollHeight, behavior: 'auto' })
  }, [regionH, feed.length])

  // Auto-scroll on new messages: always when the newest one is mine (I just
  // sent it); otherwise only when already parked at the bottom, so someone
  // reading history isn't yanked down. Near-bottom is tracked live because
  // scrollHeight already includes the new item by the time this runs.
  const nearBottomRef = useRef(true)
  const prevLenRef = useRef(feed.length)
  const onRegionScroll = () => {
    const el = regionRef.current
    if (el) nearBottomRef.current = el.scrollTop + el.clientHeight >= el.scrollHeight - 48
  }
  useLayoutEffect(() => {
    const el = regionRef.current
    if (el && feed.length > prevLenRef.current) {
      const last = feed[feed.length - 1]
      const mine = last?.kind === 'msg' && last.entry.created_by === meId
      if (mine || nearBottomRef.current) {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
        nearBottomRef.current = true
      }
    }
    prevLenRef.current = feed.length
  }, [feed.length, meId])

  const feedList = feed.length === 0 ? (
    <p className="text-xs text-[hsl(var(--color-text-muted))] py-6 text-center">
      No messages in this step yet
    </p>
  ) : (
    <div className="space-y-2">
      {feed.map(item => item.kind === 'event' ? (
        <EventLine key={item.key} icon={item.icon} text={item.text} at={item.at} />
      ) : (() => {
        const q = item.entry.query_id ? queries[item.entry.query_id] : undefined
        // Tapping a live request bubble reopens it: the requester edits
        // or cancels, the person it's sent to writes the answer.
        const isOpenQuestion = item.entry.request_part === 'question' && q?.status === 'open'
        const questionTap = isOpenQuestion && q
          ? q.opened_by === meId
            ? () => onOpenRequestDialog('edit', q.id)
            : q.assigned_to === meId
              ? () => onOpenRequestDialog('answer', q.id)
              : undefined
          : undefined
        // Tapping one of MY open tasks reopens it for edits/completion —
        // only the owner manages a task.
        const isOpenTask = item.entry.kind === 'action' && !item.entry.completed_at
        const taskTap = isOpenTask && item.entry.created_by === meId
          ? () => onTaskTap(item.entry)
          : undefined
        return (
          <FeedMessage
            key={item.key}
            entry={item.entry}
            query={q}
            attachments={attachmentsByEntry[item.entry.id] || []}
            mine={item.entry.created_by === meId}
            right={alignRight(item.entry.created_by)}
            onQuestionTap={questionTap}
            onTaskTap={taskTap}
            lit={!!q && q.id === latestLitId}
          />
        )
      })())}
    </div>
  )

  return (
    <div className="space-y-2.5">
      {/* Request slot — above the feed. The left button reflects request
          state (send → cancel while open → mark seen once answered); Task
          always stays accessible beside it. */}
      {canPost && (
        <div className="space-y-2">
          <div className="flex gap-2">
            {myOpen ? (
              <Button variant="secondary" onClick={() => onOpenRequestDialog('edit', myOpen.id)} className="flex-1 gap-2 bg-amber-400/15 border-amber-400/40 text-amber-400 hover:bg-amber-400/25">
                <MessageSquare className="w-4 h-4" />
                Your request…
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => onOpenRequestDialog('compose')} className="flex-1 gap-2 bg-amber-400/15 border-amber-400/40 text-amber-400 hover:bg-amber-400/25">
                <MessageSquare className="w-4 h-4" />
                Request
              </Button>
            )}
            <Button variant="secondary" onClick={onComposeTask} className="flex-1 gap-2 bg-blue-500/15 border-blue-500/40 text-blue-400 hover:bg-blue-500/25">
              <Zap className="w-4 h-4" />
              Task
            </Button>
          </div>
          {toAnswer && (
            <Button onClick={() => onOpenRequestDialog('answer', toAnswer.id)} className="w-full gap-2">
              <CornerDownRight className="w-4 h-4" />
              Answer request
            </Button>
          )}
        </div>
      )}

      {/* Feed — chat-style: oldest on top, newest hugs the composer. The
          region is its own scrollport sized down to the composer, so only
          messages scroll — steps, request bar and input stay fixed. mt-auto
          anchors a short feed to the bottom. */}
      {canPost ? (
        <div
          ref={regionRef}
          onScroll={onRegionScroll}
          style={regionH ? { height: regionH } : undefined}
          className="overflow-y-auto overscroll-contain flex flex-col"
        >
          <div className="mt-auto">{feedList}</div>
        </div>
      ) : feedList}

      {/* Tail below the feed — sized so everything below the region equals
          the zone the fixed composer covers; the anchored bottom lands
          flush on the input and the last message can scroll clear.
          Mobile only — desktop's region fills to the overlay edge. */}
      {canPost && <div ref={tailRef} className="md:hidden" style={{ height: tailH }} />}
    </div>
  )
}

// Request compose/edit/answer popup — the heart of the compose-first
// request flow. Same rect-pinning as the composer/TaskDialog on desktop
// (scoped to the pane column), fullscreen sheet on mobile.
function RequestDialog({ mode, busy, questionText, anchorRef, onSubmit, onCancelRequest, onClose }: {
  mode: 'compose' | 'edit' | 'answer'
  busy: boolean
  questionText: string
  anchorRef?: RefObject<HTMLDivElement | null>
  onSubmit: (text: string) => void
  onCancelRequest?: () => void
  onClose: () => void
}) {
  const { keyboardOpen, visibleTop, visibleBottom } = useKeyboardOffset()
  const [text, setText] = useState(mode === 'edit' ? questionText : '')
  const [rect, setRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    textRef.current?.focus()
  }, [])

  useEffect(() => {
    const measure = () => {
      if (window.innerWidth < 768) { setRect(null); return }
      let scroller = anchorRef?.current?.parentElement ?? null
      while (scroller && scroller !== document.body) {
        const oy = getComputedStyle(scroller).overflowY
        if (oy === 'auto' || oy === 'scroll') break
        scroller = scroller.parentElement
      }
      if (!scroller || scroller === document.body) { setRect(null); return }
      const r = scroller.getBoundingClientRect()
      setRect({ left: r.left, top: r.top, width: r.width, height: r.height })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [anchorRef])

  const title = mode === 'compose' ? 'New request' : mode === 'edit' ? 'Your request' : 'Answer the request'
  const submitLabel = mode === 'compose' ? 'Send request' : mode === 'edit' ? 'Save changes' : 'Send answer'

  return (
    <div
      className="fixed z-50 flex items-center justify-center p-4 bg-black/60"
      style={{
        ...(rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : { inset: 0 }),
        // Keyboard open: shrink the centering box to the visible region —
        // the dialog centers in the space above the keyboard, not behind it
        ...(keyboardOpen ? { paddingTop: visibleTop + 16, paddingBottom: visibleBottom + 16 } : {}),
      }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-4 space-y-3"
        onClick={e => e.stopPropagation()}
      >
        <p className="text-sm font-semibold text-[hsl(var(--color-text-primary))]">{title}</p>
        {mode === 'answer' && questionText && (
          <p className="text-xs text-[hsl(var(--color-text-secondary))] line-clamp-4 rounded-lg bg-amber-400/10 border border-amber-400/30 px-3 py-2 whitespace-pre-wrap">
            {questionText}
          </p>
        )}
        <textarea
          ref={textRef}
          value={text}
          onChange={e => setText(e.target.value)}
          rows={4}
          placeholder={mode === 'answer' ? 'Write the answer…' : 'What do you need?'}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[hsl(var(--color-input-bg))] border border-[hsl(var(--color-input-border))] text-sm text-[hsl(var(--color-text-primary))] placeholder:text-[hsl(var(--color-text-muted))] outline-none resize-none"
        />
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose} disabled={busy} className="flex-1">
            Close
          </Button>
          <Button onClick={() => onSubmit(text.trim())} disabled={busy || !text.trim()} className="flex-1">
            {submitLabel}
          </Button>
        </div>
        {onCancelRequest && (
          <button
            onClick={onCancelRequest}
            disabled={busy}
            className="w-full text-center text-xs font-medium text-red-400 hover:text-red-300 py-1 disabled:opacity-40"
          >
            Cancel this request
          </button>
        )}
      </div>
    </div>
  )
}

// Task compose/edit popup — write the task text and its deadline in one
// place. Compose creates a new task; edit reopens one of mine (text +
// deadline editable, completable). Same rect-pinning as the composer on
// desktop, fullscreen sheet on mobile.
function TaskDialog({ mode, entry, busy, anchorRef, onSave, onComplete, onClose }: {
  mode: 'compose' | 'edit'
  entry: CaseEntry | null
  busy: boolean
  anchorRef?: RefObject<HTMLDivElement | null>
  onSave: (body: string, dueDate: string, dueTime: string) => void
  onComplete?: () => void
  onClose: () => void
}) {
  const { keyboardOpen, visibleTop, visibleBottom } = useKeyboardOffset()
  const [text, setText] = useState(entry?.body ?? '')
  const [date, setDate] = useState(entry?.due_date || '')
  const [time, setTime] = useState(entry?.due_time?.slice(0, 5) || '')
  const [rect, setRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const inputCls = 'h-10 px-3 rounded-lg bg-[hsl(var(--color-input-bg))] border border-[hsl(var(--color-input-border))] text-sm text-[hsl(var(--color-text-primary))] outline-none'
  // Quarter-hour options — a select gives the scroll wheel on iOS and a
  // plain dropdown on desktop, instead of the native clock-dial picker.
  const timeOptions: string[] = []
  for (let h = 0; h < 24; h++) for (const m of [0, 15, 30, 45]) {
    timeOptions.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
  }
  if (time && !timeOptions.includes(time)) timeOptions.push(time)

  useEffect(() => {
    if (mode === 'compose') textRef.current?.focus()
  }, [mode])

  useEffect(() => {
    const measure = () => {
      if (window.innerWidth < 768) { setRect(null); return }
      // Same scrollport walk the composer uses — the pane/base column's
      // overflow class is md:prefixed, so class matching won't find it.
      let scroller = anchorRef?.current?.parentElement ?? null
      while (scroller && scroller !== document.body) {
        const oy = getComputedStyle(scroller).overflowY
        if (oy === 'auto' || oy === 'scroll') break
        scroller = scroller.parentElement
      }
      if (!scroller || scroller === document.body) { setRect(null); return }
      const r = scroller.getBoundingClientRect()
      setRect({ left: r.left, top: r.top, width: r.width, height: r.height })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [anchorRef])

  return (
    <div
      className="fixed z-50 flex items-center justify-center p-4 bg-black/60"
      style={{
        ...(rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : { inset: 0 }),
        // Keyboard open: shrink the centering box to the visible region —
        // the dialog centers in the space above the keyboard, not behind it
        ...(keyboardOpen ? { paddingTop: visibleTop + 16, paddingBottom: visibleBottom + 16 } : {}),
      }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-4 space-y-3"
        onClick={e => e.stopPropagation()}
      >
        <p className="text-sm font-semibold text-[hsl(var(--color-text-primary))]">
          {mode === 'compose' ? 'New task' : 'Edit task'}
        </p>
        <textarea
          ref={textRef}
          value={text}
          onChange={e => setText(e.target.value)}
          rows={3}
          placeholder="What needs to happen?"
          className="w-full px-3.5 py-2.5 rounded-xl bg-[hsl(var(--color-input-bg))] border border-[hsl(var(--color-input-border))] text-sm text-[hsl(var(--color-text-primary))] placeholder:text-[hsl(var(--color-text-muted))] outline-none resize-none"
        />
        <div className="flex gap-2">
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className={`${inputCls} flex-1`} />
          <select value={time} onChange={e => setTime(e.target.value)} className={`${inputCls} w-24`}>
            <option value="">—:—</option>
            {timeOptions.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose} disabled={busy} className="flex-1">
            Close
          </Button>
          {onComplete && (
            <Button onClick={onComplete} disabled={busy} className="flex-1 bg-green-600 hover:bg-green-700">
              Complete
            </Button>
          )}
          <Button onClick={() => onSave(text.trim(), date, time)} disabled={busy || !date || !text.trim()} className="flex-1">
            {mode === 'compose' ? 'Set task' : 'Save'}
          </Button>
        </div>
      </div>
    </div>
  )
}

// Shared composer body — rendered inside the mobile fixed overlay and in
// the desktop sticky slot. Switches to select-mode controls when the owner
// step is picking request/answer messages.
function FeedComposer({ stepId, text, setText, staged, onRemoveStaged, busy, error, fileRef, onUpload, onSend }: {
  stepId: string
  text: string
  setText: (v: string) => void
  staged: { id: string; name: string }[]
  onRemoveStaged: (id: string) => void
  busy: boolean
  error: string | null
  fileRef: RefObject<HTMLInputElement | null>
  onUpload: (files: FileList | null) => void
  onSend: () => void
}) {
  const textRef = useRef<HTMLTextAreaElement>(null)

  // Grow the field with content up to ~4 lines, then scroll inside it.
  // scrollHeight excludes the border, so add it back — otherwise the box
  // is 2px short and a phantom scrollbar shows even on a single line.
  // Overflow is hidden outright under the cap — a scrollbar can't appear
  // at all until the field actually needs to scroll.
  useEffect(() => {
    const t = textRef.current
    if (!t) return
    t.style.height = 'auto'
    const next = Math.min(t.scrollHeight + (t.offsetHeight - t.clientHeight), 110)
    t.style.height = `${next}px`
    t.style.overflowY = next >= 110 ? 'auto' : 'hidden'
  }, [text])

  return (
    <div className="space-y-2">
      {error && <p className="text-xs text-red-400 px-1">{error}</p>}
      {staged.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {staged.map(f => (
            <span key={f.id} className="flex items-center gap-1.5 rounded-lg bg-[hsl(var(--color-surface-active))] px-2.5 py-1.5 text-xs text-[hsl(var(--color-text-secondary))]">
              <PaperclipIcon className="w-3 h-3" />
              <span className="max-w-[160px] truncate">{f.name}</span>
              <button onClick={() => onRemoveStaged(f.id)} className="text-[hsl(var(--color-text-muted))]">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2 items-end">
        <input type="file" ref={fileRef} multiple className="hidden" onChange={e => onUpload(e.target.files)} />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="w-10 h-10 rounded-xl bg-[hsl(var(--color-surface-active))] flex items-center justify-center text-[hsl(var(--color-text-secondary))] disabled:opacity-40 shrink-0"
        >
          <Paperclip className="w-4 h-4" />
        </button>
        <textarea
          ref={textRef}
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), onSend())}
          placeholder="Message…"
          rows={1}
          className="flex-1 min-h-10 max-h-[110px] px-3.5 py-2.5 rounded-xl bg-[hsl(var(--color-input-bg))] border border-[hsl(var(--color-input-border))] text-sm text-[hsl(var(--color-text-primary))] placeholder:text-[hsl(var(--color-text-muted))] outline-none resize-none overflow-y-auto"
        />
        <button
          onClick={onSend}
          disabled={busy || (!text.trim() && staged.length === 0)}
          className="w-10 h-10 rounded-xl bg-[hsl(var(--color-primary))] text-white flex items-center justify-center disabled:opacity-40 shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
