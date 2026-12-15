'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { notifyUsers, getCaseNotifyContext } from './notifications'
import { logActivityForUsers } from './dashboard'

// ============================================================
// Types
// ============================================================
export interface CaseStep {
  id: string
  case_id: string
  name: string
  position: number
  is_required: boolean
  step_type: 'presale' | 'consultation' | 'service' | 'custom' | 'eligibility' | 'closure'
  service_id: string | null
  completed_at: string | null
  completed_by: string | null
  created_at: string
}

export interface CaseEntry {
  id: string
  case_id: string
  step_id: string | null
  kind: 'note' | 'action' | 'query' | 'system'
  body: string | null
  created_by: string | null
  created_at: string
  due_date: string | null
  due_time?: string | null
  waiting_on: string | null
  completed_at: string | null
  completed_by: string | null
  query_id: string | null
  /** 'question' | 'answer' — highlighted context of a step request */
  request_part?: string | null
  author?: { display_name: string | null; email: string } | null
}

// ============================================================
// Step generation — called on case creation and when a service
// is attached to a case. Safe to call repeatedly (no dupes).
// ============================================================

/** Creates the Eligibility + Pre-sale + Consultation system steps if missing. */
export async function ensureSystemSteps(caseId: string) {
  const supabase = await createClient()
  const { data: existing } = await supabase
    .from('case_steps')
    .select('id, step_type')
    .eq('case_id', caseId)
    .in('step_type', ['eligibility', 'presale', 'consultation'])

  const types = new Set((existing || []).map(s => s.step_type))
  const toInsert = []
  if (!types.has('eligibility')) {
    toInsert.push({ case_id: caseId, name: 'Eligibility check', position: -3, is_required: true, step_type: 'eligibility' })
  }
  if (!types.has('presale')) {
    toInsert.push({ case_id: caseId, name: 'Pre-sale', position: -2, is_required: true, step_type: 'presale' })
  }
  if (!types.has('consultation')) {
    toInsert.push({ case_id: caseId, name: 'Consultation', position: -1, is_required: false, step_type: 'consultation' })
  }
  if (!types.has('closure')) {
    toInsert.push({ case_id: caseId, name: 'Service closure', position: 1000000, is_required: true, step_type: 'closure' })
  }
  if (toInsert.length > 0) {
    await supabase.from('case_steps').insert(toInsert)
  }
}

/** Ensures the two eligibility tracking rows exist for a case+service. */
export async function ensureCaseEligibility(caseId: string, serviceId: string) {
  const supabase = await createClient()
  const { data: existing } = await supabase
    .from('case_eligibility')
    .select('type')
    .eq('case_id', caseId)

  const types = new Set((existing || []).map(e => e.type))
  const toInsert = []
  if (!types.has('status')) {
    toInsert.push({ case_id: caseId, service_id: serviceId, type: 'status' })
  }
  if (!types.has('documents')) {
    toInsert.push({ case_id: caseId, service_id: serviceId, type: 'documents' })
  }
  if (toInsert.length > 0) {
    await supabase.from('case_eligibility').insert(toInsert)
  }
}

/** Copies a service's template steps onto the case (once per service). */
export async function generateStepsForService(caseId: string, serviceId: string) {
  const supabase = await createClient()

  // Skip if steps for this service already exist on the case
  const { data: existing } = await supabase
    .from('case_steps')
    .select('id')
    .eq('case_id', caseId)
    .eq('service_id', serviceId)
    .limit(1)
  if (existing && existing.length > 0) return

  const { data: template } = await supabase
    .from('service_steps')
    .select('name, position, is_required')
    .eq('service_id', serviceId)
    .order('position')

  if (!template || template.length === 0) return

  // Slot this service's steps after existing service steps (100-slot blocks)
  const { data: svcSteps } = await supabase
    .from('case_steps')
    .select('service_id')
    .eq('case_id', caseId)
    .eq('step_type', 'service')
  const blockIdx = new Set((svcSteps || []).map(s => s.service_id)).size

  await supabase.from('case_steps').insert(
    template.map(t => ({
      case_id: caseId,
      name: t.name,
      position: t.position + blockIdx * 100,
      is_required: t.is_required,
      step_type: 'service',
      service_id: serviceId,
    }))
  )
}

/** Sets current_step_id on a brand-new case (first step = Eligibility check). */
export async function setInitialStep(caseId: string) {
  const supabase = await createClient()
  const { data: eligibility } = await supabase
    .from('case_steps')
    .select('id')
    .eq('case_id', caseId)
    .eq('step_type', 'eligibility')
    .single()
  if (eligibility) {
    await supabase.from('cases').update({ current_step_id: eligibility.id }).eq('id', caseId)
    return
  }
  const { data: presale } = await supabase
    .from('case_steps')
    .select('id')
    .eq('case_id', caseId)
    .eq('step_type', 'presale')
    .single()
  if (presale) {
    await supabase.from('cases').update({ current_step_id: presale.id }).eq('id', caseId)
  }
}

// ============================================================
// Reads
// ============================================================

export interface ServiceEligibilityItem {
  id: string
  service_id: string
  type: 'status' | 'documents'
  title: string
  description: string | null
  position: number
}

export interface CaseEligibilityState {
  statusCompleted: boolean
  documentsCompleted: boolean
  statusAt: string | null
  documentsAt: string | null
}

export async function getCaseWorkflow(caseId: string): Promise<{
  steps: CaseStep[]
  entries: CaseEntry[]
  queries: Record<string, CaseQuery>
  currentStepId: string | null
  caseStatus: string | null
  openAction: CaseEntry | null
  meId: string | null
  serviceId: string | null
  eligibility: CaseEligibilityState
  eligibilityItems: ServiceEligibilityItem[]
  error?: string
}> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { steps: [], entries: [], queries: {}, currentStepId: null, caseStatus: null, openAction: null, meId: null, serviceId: null, eligibility: { statusCompleted: false, documentsCompleted: false, statusAt: null, documentsAt: null }, eligibilityItems: [], error: 'Not authenticated' }

  const [caseRes, stepsRes, entriesRes, queriesRes, servicesRes, eligibilityRes] = await Promise.all([
    supabase.from('cases').select('current_step_id, status:status_id(name)').eq('id', caseId).single(),
    supabase.from('case_steps').select('*').eq('case_id', caseId).order('position'),
    supabase
      .from('case_entries')
      .select('*, author:users!created_by(display_name, email)')
      .eq('case_id', caseId)
      .order('created_at', { ascending: false }),
    supabase.from('case_queries').select('*').eq('case_id', caseId),
    supabase.from('case_services').select('service_id').eq('case_id', caseId).order('created_at').limit(1),
    supabase.from('case_eligibility').select('*').eq('case_id', caseId),
  ])

  const entries = (entriesRes.data || []) as CaseEntry[]
  const openAction = entries.find(e => e.kind === 'action' && !e.completed_at) || null
  const queries: Record<string, CaseQuery> = {}
  for (const q of queriesRes.data || []) queries[q.id] = q as CaseQuery

  const serviceId = (servicesRes.data?.[0] as any)?.service_id ?? null
  const eligibilityRows = (eligibilityRes.data || []) as any[]
  const statusRow = eligibilityRows.find(e => e.type === 'status')
  const documentsRow = eligibilityRows.find(e => e.type === 'documents')

  let eligibilityItems: ServiceEligibilityItem[] = []
  if (serviceId) {
    const { data: items } = await supabase
      .from('service_eligibility')
      .select('*')
      .eq('service_id', serviceId)
      .order('position')
    eligibilityItems = (items || []) as ServiceEligibilityItem[]
  }

  return {
    steps: (stepsRes.data || []) as CaseStep[],
    entries,
    queries,
    currentStepId: caseRes.data?.current_step_id ?? null,
    caseStatus: ((caseRes.data as any)?.status?.name ?? null) as string | null,
    openAction,
    meId: user.id,
    serviceId,
    eligibility: {
      statusCompleted: !!statusRow?.completed_at,
      documentsCompleted: !!documentsRow?.completed_at,
      statusAt: statusRow?.completed_at ?? null,
      documentsAt: documentsRow?.completed_at ?? null,
    },
    eligibilityItems,
  }
}

/** Single board entry + its step/query/case context — feeds the entry detail page. */
export async function getCaseEntry(entryId: string): Promise<{
  entry: CaseEntry | null
  stepName: string | null
  query: CaseQuery | null
  caseTitle: string | null
  caseSubtitle: string | null
  caseCode: string | null
  clientName: string | null
  serviceName: string | null
  phone: string | null
  clientId: string | null
  openerName: string | null
  assigneeName: string | null
  completedByName: string | null
  meId: string | null
}> {
  const empty = { entry: null, stepName: null, query: null, caseTitle: null, caseSubtitle: null, caseCode: null, clientName: null, serviceName: null, phone: null, clientId: null, openerName: null, assigneeName: null, completedByName: null, meId: null }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return empty

  const { data: entry } = await supabase
    .from('case_entries')
    .select('*, author:users!created_by(display_name, email)')
    .eq('id', entryId)
    .single()
  if (!entry) return { ...empty, meId: user.id }

  const [stepRes, queryRes, completerRes, caseRes] = await Promise.all([
    entry.step_id
      ? supabase.from('case_steps').select('name').eq('id', entry.step_id).maybeSingle()
      : Promise.resolve({ data: null }),
    entry.query_id
      ? supabase.from('case_queries').select('*').eq('id', entry.query_id).maybeSingle()
      : Promise.resolve({ data: null }),
    entry.completed_by
      ? supabase.from('users').select('display_name, email').eq('id', entry.completed_by).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from('cases')
      .select('case_code, client_id, clients(first_name, last_name, contact_email), case_services!fk_case_services_case(services(name))')
      .eq('id', entry.case_id)
      .maybeSingle(),
  ])

  // Case header context: case code as title, client · service · phone as subtitle
  const caseRow = caseRes.data as any
  let caseTitle: string | null = null
  let caseSubtitle: string | null = null
  let caseCode: string | null = null
  let clientName: string | null = null
  let serviceName: string | null = null
  let phone: string | null = null
  if (caseRow) {
    const svc = caseRow.case_services?.[0]?.services?.name ?? null
    serviceName = svc
    const cl = caseRow.clients
    clientName = cl ? ([cl.first_name, cl.last_name].filter(Boolean).join(' ') || cl.contact_email) : null
    caseCode = caseRow.case_code || null
    if (caseRow.client_id) {
      const { data: p } = await supabase
        .from('contact_numbers')
        .select('country_code, number')
        .eq('client_id', caseRow.client_id)
        .limit(1)
        .maybeSingle()
      if (p) phone = `${p.country_code || ''} ${p.number}`.trim()
    }
    caseTitle = clientName || caseRow.case_code || null
    caseSubtitle = [svc, phone].filter(Boolean).join(' · ') || null
  }

  const query = (queryRes.data || null) as CaseQuery | null
  let openerName: string | null = null
  let assigneeName: string | null = null
  const partyIds = [query?.opened_by, query?.assigned_to].filter(Boolean) as string[]
  if (partyIds.length) {
    const { data: partyUsers } = await supabase
      .from('users').select('id, display_name, email').in('id', partyIds)
    const nameOf = (id?: string | null) => {
      const u = (partyUsers || []).find((p: any) => p.id === id)
      return u ? u.display_name || u.email.split('@')[0] : null
    }
    openerName = nameOf(query?.opened_by)
    assigneeName = nameOf(query?.assigned_to)
  }

  const completer = completerRes.data as { display_name: string | null; email: string } | null
  return {
    entry: entry as CaseEntry,
    stepName: (stepRes.data as { name: string } | null)?.name ?? null,
    query,
    caseTitle,
    caseSubtitle,
    caseCode,
    clientName,
    serviceName,
    phone,
    clientId: (caseRow?.client_id as string | undefined) ?? null,
    openerName,
    assigneeName,
    completedByName: completer ? completer.display_name || completer.email.split('@')[0] : null,
    meId: user.id,
  }
}

// ============================================================
// Workflow editor
// ============================================================

export interface ServiceStepTemplate {
  id: string
  service_id: string
  name: string
  is_required: boolean
}

export async function getWorkflowEditorData(caseId: string): Promise<{
  steps: CaseStep[]
  available: ServiceStepTemplate[]
  hasLogs: Record<string, boolean>
  currentStepId: string | null
  error?: string
}> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { steps: [], available: [], hasLogs: {}, currentStepId: null, error: 'Not authenticated' }

  const [caseRes, stepsRes, servicesRes, entriesRes] = await Promise.all([
    supabase.from('cases').select('current_step_id, status:status_id(name)').eq('id', caseId).single(),
    supabase.from('case_steps').select('*').eq('case_id', caseId).order('position'),
    supabase.from('case_services').select('service_id').eq('case_id', caseId),
    supabase.from('case_entries').select('step_id').eq('case_id', caseId),
  ])

  const steps = (stepsRes.data || []) as CaseStep[]
  const serviceIds = (servicesRes.data || []).map((s: any) => s.service_id).filter(Boolean) as string[]

  let available: ServiceStepTemplate[] = []
  if (serviceIds.length) {
    const { data: svcSteps } = await supabase
      .from('service_steps')
      .select('id, service_id, name, is_required')
      .in('service_id', serviceIds)
      .order('position')
    const existing = new Set(
      steps.filter(s => s.service_id).map(s => `${s.service_id}:${s.name}`)
    )
    available = ((svcSteps || []) as ServiceStepTemplate[]).filter(
      s => !existing.has(`${s.service_id}:${s.name}`)
    )
  }

  const hasLogs: Record<string, boolean> = {}
  for (const e of entriesRes.data || []) {
    if (e.step_id) hasLogs[e.step_id] = true
  }

  return {
    steps,
    available,
    hasLogs,
    currentStepId: caseRes.data?.current_step_id ?? null,
  }
}

export interface SaveWorkflowItem {
  id?: string
  service_step_id?: string
  custom_name?: string
}

export async function saveWorkflowChanges(
  caseId: string,
  items: SaveWorkflowItem[]
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const trimmed = items.map(i => ({
    ...i,
    custom_name: i.custom_name?.trim(),
  }))

  const existingIds = trimmed.map(i => i.id).filter(Boolean) as string[]

  const [allStepsRes, entriesRes] = await Promise.all([
    supabase.from('case_steps').select('id, is_required, step_type').eq('case_id', caseId),
    supabase.from('case_entries').select('step_id').eq('case_id', caseId),
  ])

  const allSteps = (allStepsRes.data || []) as { id: string; is_required: boolean; step_type: string }[]
  const allStepIds = new Set(allSteps.map(s => s.id))
  const removedIds = allSteps.filter(s => !existingIds.includes(s.id)).map(s => s.id)

  const entriesByStep = new Set(
    (entriesRes.data || []).map((e: any) => e.step_id).filter(Boolean) as string[]
  )

  for (const rid of removedIds) {
    const step = allSteps.find(s => s.id === rid)
    if (!step) continue
    if (step.is_required) return { error: 'Cannot remove required steps' }
    if (entriesByStep.has(rid)) return { error: 'Cannot remove steps that already have logs' }
  }

  const serviceStepIds = trimmed
    .map(i => i.service_step_id)
    .filter(Boolean) as string[]
  const { data: templates } = serviceStepIds.length
    ? await supabase
        .from('service_steps')
        .select('id, name, is_required, service_id')
        .in('id', serviceStepIds)
    : { data: [] }
  const templateMap = new Map(
    (templates || []).map((t: any) => [t.id, t] as [string, any])
  )

  if (removedIds.length) {
    const { error } = await supabase.from('case_steps').delete().in('id', removedIds)
    if (error) return { error: error.message }
  }

  for (const [idx, item] of trimmed.entries()) {
    const position = idx * 1000
    if (item.id) {
      await supabase.from('case_steps').update({ position }).eq('id', item.id).eq('case_id', caseId)
    } else if (item.service_step_id) {
      const t = templateMap.get(item.service_step_id)
      if (!t) continue
      const { error } = await supabase.from('case_steps').insert({
        case_id: caseId,
        name: t.name,
        is_required: t.is_required,
        step_type: 'service',
        service_id: t.service_id,
        position,
      })
      if (error) return { error: error.message }
    } else if (item.custom_name) {
      const { error } = await supabase.from('case_steps').insert({
        case_id: caseId,
        name: item.custom_name,
        is_required: false,
        step_type: 'custom',
        position,
      })
      if (error) return { error: error.message }
    }
  }

  const { data: caseRow } = await supabase.from('cases').select('current_step_id').eq('id', caseId).single()
  if (caseRow?.current_step_id && removedIds.includes(caseRow.current_step_id)) {
    const remainingId = trimmed.find(i => i.id && !removedIds.includes(i.id))?.id || null
    await supabase.from('cases').update({ current_step_id: remainingId }).eq('id', caseId)
  }

  revalidatePath(`/cases/${caseId}/progress`)
  return {}
}

export async function toggleCaseEligibility(
  caseId: string,
  type: 'status' | 'documents'
): Promise<{ completed: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { completed: false, error: 'Not authenticated' }

    const { data: existing } = await supabase
      .from('case_eligibility')
      .select('id, completed_at')
      .eq('case_id', caseId)
      .eq('type', type)
      .single()

    const completed = !existing?.completed_at

    if (existing) {
      if (existing.completed_at) {
        await supabase
          .from('case_eligibility')
          .update({ completed_at: null, completed_by: null })
          .eq('id', existing.id)
      } else {
        await supabase
          .from('case_eligibility')
          .update({ completed_at: new Date().toISOString(), completed_by: user.id })
          .eq('id', existing.id)
      }
    } else {
      await supabase.from('case_eligibility').insert({
        case_id: caseId,
        type,
        completed_at: new Date().toISOString(),
        completed_by: user.id,
      })
    }

    const label = type === 'status' ? 'Status verification' : 'Mandatory documents'
    const step = await supabase
      .from('case_steps')
      .select('id')
      .eq('case_id', caseId)
      .eq('step_type', 'eligibility')
      .single()

    await supabase.from('case_entries').insert({
      case_id: caseId,
      step_id: step.data?.id || null,
      kind: 'system',
      body: `marked ${label.toLowerCase()} as ${completed ? 'done' : 'not done'}`,
      created_by: user.id,
    })

    revalidatePath(`/cases/${caseId}/progress`)
    return { completed }
  } catch (e: any) {
    return { completed: false, error: e?.message || 'Failed to save eligibility state' }
  }
}

/** Single toggle for the whole eligibility step — flips status + documents together. */
export async function toggleAllCaseEligibility(
  caseId: string
): Promise<{ completed: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { completed: false, error: 'Not authenticated' }

    const { data: rows } = await supabase
      .from('case_eligibility')
      .select('id, type, completed_at')
      .eq('case_id', caseId)

    const types = ['status', 'documents'] as const
    const allDone = types.every(t => rows?.some(r => r.type === t && r.completed_at))
    const completed = !allDone
    const now = new Date().toISOString()

    for (const t of types) {
      const existing = rows?.find(r => r.type === t)
      if (existing) {
        await supabase
          .from('case_eligibility')
          .update({ completed_at: completed ? now : null, completed_by: completed ? user.id : null })
          .eq('id', existing.id)
      } else if (completed) {
        await supabase.from('case_eligibility').insert({
          case_id: caseId,
          type: t,
          completed_at: now,
          completed_by: user.id,
        })
      }
    }

    const step = await supabase
      .from('case_steps')
      .select('id')
      .eq('case_id', caseId)
      .eq('step_type', 'eligibility')
      .single()

    await supabase.from('case_entries').insert({
      case_id: caseId,
      step_id: step.data?.id || null,
      kind: 'system',
      body: `${completed ? 'confirmed' : 'unconfirmed'} eligibility`,
      created_by: user.id,
    })

    revalidatePath(`/cases/${caseId}/progress`)
    return { completed }
  } catch (e: any) {
    return { completed: false, error: e?.message || 'Failed to save eligibility state' }
  }
}

export async function logAgreementDownload(caseId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const step = await supabase
    .from('case_steps')
    .select('id')
    .eq('case_id', caseId)
    .eq('step_type', 'presale')
    .single()

  const { error } = await supabase.from('case_entries').insert({
    case_id: caseId,
    step_id: step.data?.id || null,
    kind: 'system',
    body: 'downloaded the service agreement',
    created_by: user.id,
  })

  if (error) return { error: error.message }
  revalidatePath(`/cases/${caseId}/progress`)
  return { success: true }
}

export async function getCaseEligibilityDetail(caseId: string, type: 'status' | 'documents'): Promise<{
  items: ServiceEligibilityItem[]
  completed: boolean
  completedAt: string | null
  error?: string
}> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { items: [], completed: false, completedAt: null, error: 'Not authenticated' }

  const { data: serviceRow } = await supabase
    .from('case_services')
    .select('service_id')
    .eq('case_id', caseId)
    .limit(1)
    .maybeSingle()

  const serviceId = (serviceRow as any)?.service_id ?? null
  let items: ServiceEligibilityItem[] = []
  if (serviceId) {
    const { data } = await supabase
      .from('service_eligibility')
      .select('*')
      .eq('service_id', serviceId)
      .eq('type', type)
      .order('position')
    items = (data || []) as ServiceEligibilityItem[]
  }

  const { data: row } = await supabase
    .from('case_eligibility')
    .select('completed_at')
    .eq('case_id', caseId)
    .eq('type', type)
    .maybeSingle()

  return {
    items,
    completed: !!row?.completed_at,
    completedAt: row?.completed_at ?? null,
  }
}

/** The board entry that carries a given query (for deep links). */
export async function getEntryIdForQuery(queryId: string): Promise<string | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('case_entries')
    .select('id')
    .eq('query_id', queryId)
    .limit(1)
    .maybeSingle()
  return data?.id ?? null
}

// ============================================================
// Step actions
// ============================================================

export async function moveToStep(caseId: string, stepId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: caseRow } = await supabase
    .from('cases')
    .select('current_step_id')
    .eq('id', caseId)
    .single()

  if (!caseRow || caseRow.current_step_id === stepId) {
    return { success: true }
  }

  // Mark the step we're leaving as completed (once)
  if (caseRow.current_step_id) {
    await supabase
      .from('case_steps')
      .update({ completed_at: new Date().toISOString(), completed_by: user.id })
      .eq('id', caseRow.current_step_id)
      .is('completed_at', null)
  }

  // Activate the target step (revisiting re-opens it)
  await supabase
    .from('case_steps')
    .update({ completed_at: null, completed_by: null })
    .eq('id', stepId)

  await supabase.from('cases').update({ current_step_id: stepId }).eq('id', caseId)

  revalidatePath(`/cases/${caseId}`)

  const { data: targetStep } = await supabase.from('case_steps').select('name').eq('id', stepId).single()
  const ctx = await getCaseNotifyContext(caseId)
  await notifyUsers(ctx.recipients, {
    kind: 'task',
    title: `Step changed on ${ctx.caseLabel}`,
    body: `${ctx.actorName} moved the case to ${targetStep?.name || 'another step'}`,
    link: `/cases/${caseId}/progress`,
    caseId,
  })
  return { success: true }
}

export async function addCustomStep(caseId: string, name: string, afterStepId?: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const trimmed = name.trim()
  if (!trimmed) return { error: 'Step name is required' }

  const { data: steps } = await supabase
    .from('case_steps')
    .select('id, position')
    .eq('case_id', caseId)
    .order('position')

  let position = ((steps || []).at(-1)?.position ?? 0) + 1
  if (afterStepId && steps) {
    const idx = steps.findIndex(s => s.id === afterStepId)
    if (idx >= 0) {
      position = steps[idx].position + 1
      // Shift later steps down to make room
      for (const s of steps.slice(idx + 1)) {
        await supabase.from('case_steps').update({ position: s.position + 1 }).eq('id', s.id)
      }
    }
  }

  const { error } = await supabase.from('case_steps').insert({
    case_id: caseId,
    name: trimmed,
    position,
    is_required: false,
    step_type: 'custom',
  })

  if (error) return { error: 'Failed to add step' }
  revalidatePath(`/cases/${caseId}`)
  return { success: true }
}

// ============================================================
// Board entries
// ============================================================

async function getActiveStepId(supabase: Awaited<ReturnType<typeof createClient>>, caseId: string) {
  const { data } = await supabase
    .from('cases')
    .select('current_step_id')
    .eq('id', caseId)
    .single()
  return data?.current_step_id ?? null
}

export async function addNote(caseId: string, body: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const trimmed = body.trim()
  if (!trimmed) return { error: 'Note cannot be empty' }

  const { data: entry, error } = await supabase.from('case_entries').insert({
    case_id: caseId,
    step_id: await getActiveStepId(supabase, caseId),
    kind: 'note',
    body: trimmed,
    created_by: user.id,
  }).select('id').single()

  if (error) return { error: 'Failed to add note' }
  revalidatePath(`/cases/${caseId}`)

  const ctx = await getCaseNotifyContext(caseId)
  await notifyUsers(ctx.recipients, {
    kind: 'note',
    title: `New note on ${ctx.caseLabel}`,
    body: `${ctx.actorName}: ${trimmed.length > 140 ? trimmed.slice(0, 140) + '…' : trimmed}`,
    link: `/cases/${caseId}/progress/${entry.id}`,
    caseId,
  })
  return { success: true }
}

export async function createAction(caseId: string, body: string, dueDate: string, waitingOn?: string, dueTime?: string, stepId?: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const trimmed = body.trim()
  if (!trimmed) return { error: 'Task description is required' }
  if (!dueDate) return { error: 'Due date is required' }

  const { data: entry, error } = await supabase.from('case_entries').insert({
    case_id: caseId,
    step_id: stepId ?? await getActiveStepId(supabase, caseId),
    kind: 'action',
    body: trimmed,
    due_date: dueDate,
    due_time: dueTime || null,
    waiting_on: waitingOn || null,
    created_by: user.id,
  }).select('id').single()

  if (error) return { error: 'Failed to create task' }

  const ctx = await getCaseNotifyContext(caseId)
  await notifyUsers(ctx.recipients, {
    kind: 'deadline',
    title: `New task on ${ctx.caseLabel}`,
    body: `${trimmed} — due ${new Date(dueDate).toLocaleDateString()}`,
    link: `/cases/${caseId}/progress/${entry.id}`,
    caseId,
  })
  return { success: true }
}

/** Turn an existing feed message into a task — same entry, gains a deadline. */
export async function createTask(caseId: string, stepId: string, body: string, dueDate: string, dueTime?: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }
  const trimmed = body.trim()
  if (!trimmed) return { error: 'Write the task first' }
  if (!dueDate) return { error: 'Due date is required' }

  const { data: entry, error } = await supabase.from('case_entries').insert({
    case_id: caseId,
    step_id: stepId,
    kind: 'action',
    body: trimmed,
    created_by: user.id,
    due_date: dueDate,
    due_time: dueTime || null,
  }).select('id').single()
  if (error || !entry) return { error: 'Failed to create task' }

  const ctx = await getCaseNotifyContext(caseId)
  await notifyUsers(ctx.recipients.filter(id => id !== user.id), {
    kind: 'deadline',
    title: `New task on ${ctx.caseLabel}`,
    body: `${trimmed} — due ${new Date(dueDate).toLocaleDateString()}`,
    link: `/cases/${caseId}/progress/${entry.id}`,
    caseId,
  })
  return { success: true, entryId: entry.id }
}

export async function promoteToAction(entryId: string, dueDate: string, dueTime?: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }
  if (!dueDate) return { error: 'Due date is required' }

  const { data: entry } = await supabase
    .from('case_entries')
    .select('case_id, body, kind, completed_at')
    .eq('id', entryId)
    .single()
  if (!entry) return { error: 'Message not found' }
  if (entry.kind === 'action') return { error: 'Already a task' }

  const { error } = await supabase
    .from('case_entries')
    .update({ kind: 'action', due_date: dueDate, due_time: dueTime || null })
    .eq('id', entryId)
    .is('completed_at', null)

  if (error) return { error: 'Failed to set task' }

  const ctx = await getCaseNotifyContext(entry.case_id)
  await notifyUsers(ctx.recipients, {
    kind: 'deadline',
    title: `New task on ${ctx.caseLabel}`,
    body: `${(entry.body || 'Message').trim()} — due ${new Date(dueDate).toLocaleDateString()}`,
    link: `/cases/${entry.case_id}/progress/${entryId}`,
    caseId: entry.case_id,
  })
  return { success: true }
}

export async function completeAction(entryId: string, caseId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: task } = await supabase
    .from('case_entries')
    .select('created_by')
    .eq('id', entryId)
    .eq('kind', 'action')
    .is('completed_at', null)
    .single()
  if (!task) return { error: 'Task not found or already completed' }
  if (task.created_by !== user.id) return { error: 'Only the person who set the task can complete it' }

  const { error } = await supabase
    .from('case_entries')
    .update({ completed_at: new Date().toISOString(), completed_by: user.id })
    .eq('id', entryId)

  if (error) return { error: 'Failed to complete task' }

  const { data: action } = await supabase.from('case_entries').select('body').eq('id', entryId).single()
  const ctx = await getCaseNotifyContext(caseId)
  await notifyUsers(ctx.recipients, {
    kind: 'task',
    title: `Task completed on ${ctx.caseLabel}`,
    body: action?.body || `${ctx.actorName} completed a task`,
    link: `/cases/${caseId}/progress/${entryId}`,
    caseId,
  })
  return { success: true }
}

export async function updateAction(entryId: string, caseId: string, body: string, dueDate: string, waitingOn?: string, dueTime?: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: old } = await supabase
    .from('case_entries')
    .select('due_date, due_time, created_by')
    .eq('id', entryId)
    .single()
  if (old && old.created_by !== user.id) return { error: 'Only the person who set the task can edit it' }

  const { error } = await supabase
    .from('case_entries')
    .update({ body: body.trim(), due_date: dueDate, due_time: dueTime || null, waiting_on: waitingOn || null })
    .eq('id', entryId)
    .eq('kind', 'action')
    .is('completed_at', null)

  if (error) return { error: 'Failed to update task' }

  if (old?.due_date !== dueDate || (old?.due_time ?? null) !== (dueTime || null)) {
    const ctx = await getCaseNotifyContext(caseId)
    await notifyUsers(ctx.recipients, {
      kind: 'deadline',
      title: `Task deadline moved on ${ctx.caseLabel}`,
      body: `${body.trim()} — now due ${new Date(dueDate).toLocaleDateString()}`,
      link: `/cases/${caseId}/progress/${entryId}`,
      caseId,
    })
  }
  return { success: true }
}

export interface MyAction {
  id: string
  body: string | null
  due_date: string | null
  due_time?: string | null
  waiting_on: string | null
  case_id: string
  case_code: string | null
  client_name: string | null
  step_id?: string | null
}

export interface MissingActionCase {
  case_id: string
  case_code: string | null
  client_name: string | null
  step_name: string | null
  /** When the neglect started — the last action's completion, or the
   *  case's creation if it never had one. Approximate: doesn't account
   *  for actions closed before the case entered service steps. */
  neglected_since: string | null
  /** no_tasks = lawyer's case with zero open actions; no_lawyer = CSR's case with no lawyer assigned */
  neglect_reason?: 'no_tasks' | 'no_lawyer'
}

/**
 * My cases sitting on a real service step (past Pre-sale/Consultation)
 * with no open action — the "fell through the cracks" list.
 */
export async function getCasesMissingActions(): Promise<{ cases: MissingActionCase[]; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { cases: [], error: 'Not authenticated' }

  const { data: rows, error } = await supabase
    .from('cases')
    .select('id, case_code, created_at, assigned_to, csr_id, status:status_id(name), step:case_steps!cases_current_step_id_fkey(name, step_type), clients(first_name, last_name)')
    .or(`assigned_to.eq.${user.id},and(csr_id.eq.${user.id},assigned_to.is.null)`)

  if (error) return { cases: [], error: error.message }

  const eligible = (rows || []).filter((c: any) =>
    c.step &&
    // Eligibility and Pre-sale can't hold actions — flagging them as
    // neglected is noise. Consultation onward can, so it counts.
    c.step.step_type !== 'eligibility' &&
    c.step.step_type !== 'presale' &&
    c.step.step_type !== 'closure' &&
    !(c.status?.name || '').toLowerCase().startsWith('complet')
  )
  if (eligible.length === 0) return { cases: [] }

  const { data: openActions } = await supabase
    .from('case_entries')
    .select('case_id')
    .eq('kind', 'action')
    .is('completed_at', null)
    .in('case_id', eligible.map((c: any) => c.id))

  const hasAction = new Set((openActions || []).map(r => r.case_id))
  const neglected = eligible
    .filter((c: any) => (c.assigned_to ? !hasAction.has(c.id) : true))
    .map((c: any) => ({ ...c, neglect_reason: c.assigned_to ? 'no_tasks' : 'no_lawyer' }))

  // Neglect started when the case's last action was closed — or at case
  // creation if it never had one.
  const { data: closedActions } = await supabase
    .from('case_entries')
    .select('case_id, completed_at')
    .eq('kind', 'action')
    .not('completed_at', 'is', null)
    .in('case_id', neglected.map((c: any) => c.id))
    .order('completed_at', { ascending: false })
  const lastClosed = new Map<string, string>()
  for (const r of closedActions || []) {
    if (!lastClosed.has(r.case_id)) lastClosed.set(r.case_id, r.completed_at)
  }

  return {
    cases: neglected.map((c: any) => ({
      case_id: c.id,
      case_code: c.case_code ?? null,
      client_name: c.clients
        ? [c.clients.first_name, c.clients.last_name].filter(Boolean).join(' ')
        : null,
      step_name: c.step?.name ?? null,
      neglect_reason: c.neglect_reason,
      neglected_since: lastClosed.get(c.id) ?? c.created_at ?? null,
    })),
  }
}

/** My open action reminders (personal — actions belong to their creator). */
export async function getMyOpenActions(): Promise<{ actions: MyAction[]; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { actions: [], error: 'Not authenticated' }

  const { data, error } = await supabase
    .from('case_entries')
    .select('id, body, due_date, due_time, waiting_on, case_id, step_id, cases!inner(case_code, assigned_to, csr_id, clients(first_name, last_name))')
    .eq('kind', 'action')
    .eq('created_by', user.id)
    .is('completed_at', null)
    .order('due_date', { ascending: true, nullsFirst: false })

  if (error) return { actions: [], error: error.message }

  return {
    actions: (data || []).map((a: any) => ({
      id: a.id,
      body: a.body,
      due_date: a.due_date,
      due_time: a.due_time ?? null,
      waiting_on: a.waiting_on,
      case_id: a.case_id,
      step_id: a.step_id ?? null,
      case_code: a.cases?.case_code ?? null,
      client_name: a.cases?.clients
        ? [a.cases.clients.first_name, a.cases.clients.last_name].filter(Boolean).join(' ')
        : null,
    })),
  }
}

// ============================================================
// Queries — CSR <-> legal threads living on the step board
// ============================================================

export interface CaseQuery {
  id: string
  case_id: string
  step_id: string | null
  opened_by: string | null
  assigned_to: string | null
  direction: 'csr_to_legal' | 'legal_to_csr'
  status: 'open' | 'answered' | 'closed' | 'cancelled'
  created_at: string
  closed_at: string | null
  answered_at?: string | null
  answered_by?: string | null
  seen_at?: string | null
  seen_by?: string | null
}

export interface QueryMessage {
  id: string
  query_id: string
  author_id: string | null
  body: string
  created_at: string
  author?: { display_name: string | null; email: string } | null
}

/**
 * Opens a query on the case's active step. Routing is automatic:
 * the case CSR's queries go to the assigned lawyer, everyone else's
 * go to the CSR. (Manager fallback for missing lawyer comes later.)
 */
export async function openQuery(caseId: string, body: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const trimmed = body.trim()
  if (!trimmed) return { error: 'Question cannot be empty' }

  const { data: caseRow } = await supabase
    .from('cases')
    .select('assigned_to, csr_id, current_step_id')
    .eq('id', caseId)
    .single()
  if (!caseRow) return { error: 'Case not found' }

  const isCsr = caseRow.csr_id === user.id
  const assignedTo = isCsr ? caseRow.assigned_to : caseRow.csr_id
  if (!assignedTo) {
    return { error: isCsr ? 'No lawyer assigned to this case yet' : 'No CSR assigned to this case' }
  }

  const { data: query, error: qErr } = await supabase
    .from('case_queries')
    .insert({
      case_id: caseId,
      step_id: caseRow.current_step_id,
      opened_by: user.id,
      assigned_to: assignedTo,
      direction: isCsr ? 'csr_to_legal' : 'legal_to_csr',
      status: 'open',
    })
    .select('id')
    .single()
  if (qErr || !query) return { error: 'Failed to open query' }

  const [{ error: mErr }, { data: queryEntry, error: eErr }] = await Promise.all([
    supabase.from('case_query_messages').insert({
      query_id: query.id,
      author_id: user.id,
      body: trimmed,
    }),
    supabase.from('case_entries').insert({
      case_id: caseId,
      step_id: caseRow.current_step_id,
      kind: 'query',
      body: trimmed,
      created_by: user.id,
      query_id: query.id,
    }).select('id').single(),
  ])

  if (mErr || eErr) return { error: 'Failed to open query' }
  revalidatePath(`/cases/${caseId}`)

  const ctx = await getCaseNotifyContext(caseId)
  await notifyUsers([assignedTo], {
    kind: 'query',
    title: `New request on ${ctx.caseLabel}`,
    body: `${ctx.actorName}: ${trimmed.length > 140 ? trimmed.slice(0, 140) + '…' : trimmed}`,
    link: `/cases/${caseId}/progress/${queryEntry.id}`,
    caseId,
  })
  return { success: true, queryId: query.id }
}

export async function replyToQuery(queryId: string, caseId: string, body: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const trimmed = body.trim()
  if (!trimmed) return { error: 'Reply cannot be empty' }

  const { data: query } = await supabase
    .from('case_queries')
    .select('opened_by, assigned_to, status')
    .eq('id', queryId)
    .single()
  if (!query) return { error: 'Query not found' }
  if (query.status === 'closed') return { error: 'Query is closed' }

  const { error } = await supabase.from('case_query_messages').insert({
    query_id: queryId,
    author_id: user.id,
    body: trimmed,
  })
  if (error) return { error: 'Failed to send reply' }

  // Assignee answering -> 'answered' (awaiting opener review).
  // Opener following up -> back to 'open' (ball returns to assignee).
  if (user.id === query.assigned_to && query.status === 'open') {
    await supabase.from('case_queries').update({ status: 'answered' }).eq('id', queryId)
  } else if (user.id === query.opened_by && query.status === 'answered') {
    await supabase.from('case_queries').update({ status: 'open' }).eq('id', queryId)
  }

  revalidatePath(`/cases/${caseId}`)

  const otherParty = user.id === query.assigned_to ? query.opened_by : query.assigned_to
  const entryId = await getEntryIdForQuery(queryId)
  const ctx = await getCaseNotifyContext(caseId)
  await notifyUsers([otherParty], {
    kind: 'query',
    title: `Request reply on ${ctx.caseLabel}`,
    body: `${ctx.actorName}: ${trimmed.length > 140 ? trimmed.slice(0, 140) + '…' : trimmed}`,
    link: entryId ? `/cases/${caseId}/progress/${entryId}` : `/cases/${caseId}/progress`,
    caseId,
  })
  return { success: true }
}

/** Only the person who opened the query can close it. */
export async function closeQuery(queryId: string, caseId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('case_queries')
    .update({ status: 'closed', closed_at: new Date().toISOString() })
    .eq('id', queryId)
    .eq('opened_by', user.id)
    .neq('status', 'closed')

  if (error) return { error: 'Failed to close query' }
  revalidatePath(`/cases/${caseId}`)
  return { success: true }
}

export async function getQueryThread(queryId: string): Promise<{
  query: CaseQuery | null
  messages: QueryMessage[]
  meId: string | null
}> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [qRes, mRes] = await Promise.all([
    supabase.from('case_queries').select('*').eq('id', queryId).single(),
    supabase
      .from('case_query_messages')
      .select('*, author:users!author_id(display_name, email)')
      .eq('query_id', queryId)
      .order('created_at'),
  ])

  return {
    query: (qRes.data || null) as CaseQuery | null,
    messages: (mRes.data || []) as QueryMessage[],
    meId: user?.id ?? null,
  }
}

export interface MyQuery {
  id: string
  case_id: string
  entry_id: string | null
  step_id: string | null
  status: 'open' | 'answered' | 'closed'
  direction: 'csr_to_legal' | 'legal_to_csr'
  created_at: string
  answered_at: string | null
  /** When the ball entered my court — query creation for open ones I must
   *  answer, the answer's arrival for ones awaiting my 'mark as seen'. */
  pending_since: string
  needs_me: 'respond' | 'seen'
  preview: string | null
  case_code: string | null
  client_name: string | null
  step_name: string | null
}

/**
 * Requests that currently need ME: ones assigned to me still 'open'
 * (I must answer), plus ones I opened that are 'answered' and unseen
 * (I must mark as seen after reading the answer).
 */
export async function getMyQueries(): Promise<{ queries: MyQuery[]; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { queries: [], error: 'Not authenticated' }

  const { data, error } = await supabase
    .from('case_queries')
    .select(`
      id, case_id, step_id, status, direction, created_at, answered_at, seen_at, opened_by, assigned_to,
      case_steps(name),
      cases(case_code, clients(first_name, last_name))
    `)
    .or(`and(assigned_to.eq.${user.id},status.eq.open),and(opened_by.eq.${user.id},status.eq.answered,seen_at.is.null)`)
    .order('created_at', { ascending: false })

  if (error) return { queries: [], error: error.message }

  const queryIds = (data || []).map((q: any) => q.id)
  const { data: entries } = queryIds.length
    ? await supabase
        .from('case_entries')
        .select('id, query_id, body')
        .in('query_id', queryIds)
        .eq('request_part', 'question')
    : { data: [] }
  const entryByQuery = new Map((entries || []).map((e: any) => [e.query_id, e]))

  return {
    queries: (data || []).map((q: any) => {
      const question = entryByQuery.get(q.id)
      return {
        id: q.id,
        case_id: q.case_id,
        entry_id: question?.id ?? null,
        step_id: q.step_id ?? null,
        status: q.status,
        direction: q.direction,
        created_at: q.created_at,
        answered_at: q.answered_at ?? null,
        pending_since: q.status === 'answered' ? (q.answered_at ?? q.created_at) : q.created_at,
        needs_me: q.assigned_to === user.id && q.status === 'open' ? 'respond' : 'seen',
        preview: question?.body ?? null,
        case_code: q.cases?.case_code ?? null,
        client_name: q.cases?.clients
          ? [q.cases.clients.first_name, q.cases.clients.last_name].filter(Boolean).join(' ')
          : null,
        step_name: q.case_steps?.name ?? null,
      } as MyQuery
    }),
  }
}

/** Query metadata for board rows — statuses keyed by query_id. */
export async function getCaseQueries(caseId: string): Promise<Record<string, CaseQuery>> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('case_queries')
    .select('*')
    .eq('case_id', caseId)
  const map: Record<string, CaseQuery> = {}
  for (const q of data || []) map[q.id] = q as CaseQuery
  return map
}

// ============================================================
// Service step templates (Settings)
// ============================================================

export async function getServiceSteps(serviceId: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('service_steps')
    .select('id, name, position, is_required')
    .eq('service_id', serviceId)
    .order('position')
  if (error) return { steps: [], error: error.message }
  return { steps: data || [] }
}

export async function saveServiceSteps(
  serviceId: string,
  steps: { name: string; is_required: boolean }[]
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Replace all template steps for this service
  await supabase.from('service_steps').delete().eq('service_id', serviceId)

  const rows = steps
    .filter(s => s.name.trim())
    .map((s, i) => ({
      service_id: serviceId,
      name: s.name.trim(),
      position: i,
      is_required: s.is_required,
    }))

  if (rows.length > 0) {
    const { error } = await supabase.from('service_steps').insert(rows)
    if (error) return { error: error.message }
  }

  return { success: true }
}

/** Mark the case Completed and close out the closure step — the "Complete
 *  case" button on the Service closure step. */
export async function completeCase(caseId: string): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: completed } = await supabase
    .from('status')
    .select('id, name')
    .ilike('name', 'complet%')
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (!completed) return { error: 'No "Completed" status exists — create one in settings first' }

  const { error } = await supabase
    .from('cases')
    .update({ status_id: completed.id })
    .eq('id', caseId)
  if (error) return { error: error.message }

  // Close the closure step itself so the timeline shows who finished it
  await supabase
    .from('case_steps')
    .update({ completed_at: new Date().toISOString(), completed_by: user.id })
    .eq('case_id', caseId)
    .eq('step_type', 'closure')
    .is('completed_at', null)

  // Activity log for assignees, same shape as manual status changes
  const { data: caseData } = await supabase
    .from('cases')
    .select('case_code, clients(first_name, last_name)')
    .eq('id', caseId)
    .single()
  const { data: assignees } = await supabase
    .from('case_assignees')
    .select('user_id')
    .eq('case_id', caseId)
  const client = caseData?.clients as any
  const clientName = client
    ? `${client.first_name || ''} ${client.last_name || ''}`.trim() || 'Unknown'
    : 'Unknown'
  await logActivityForUsers({
    userIds: (assignees || []).map(a => a.user_id),
    actorId: user.id,
    actionType: 'case_status_changed',
    entityType: 'case',
    entityId: caseId,
    message: `Case ${caseData?.case_code || ''} completed`,
    metadata: { case_code: caseData?.case_code, client_name: clientName, new_status: completed.name },
  })

  revalidatePath(`/cases/${caseId}`)
  revalidatePath('/cases')
  return { success: true }
}

/** Reopen a completed case — flips the status back to In Progress without
 *  touching the workflow: the case stays on the Service closure step, which
 *  is where completion happens from anyway. */
export async function reopenCase(caseId: string): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Prefer the literal "In Progress" status; fall back to the highest-position
  // non-completed status if it was renamed.
  const { data: statuses } = await supabase
    .from('status')
    .select('id, name, position')
    .order('position', { ascending: false })
  const target =
    (statuses || []).find((st: any) => (st.name || '').toLowerCase().startsWith('in progress')) ||
    (statuses || []).filter((st: any) => !(st.name || '').toLowerCase().startsWith('complet'))[0]
  if (!target) return { error: 'No active status exists to reopen into' }

  const { error } = await supabase
    .from('cases')
    .update({ status_id: target.id })
    .eq('id', caseId)
  if (error) return { error: error.message }

  const { data: caseData } = await supabase
    .from('cases')
    .select('case_code, clients(first_name, last_name)')
    .eq('id', caseId)
    .single()
  const { data: assignees } = await supabase
    .from('case_assignees')
    .select('user_id')
    .eq('case_id', caseId)
  const client = caseData?.clients as any
  const clientName = client
    ? `${client.first_name || ''} ${client.last_name || ''}`.trim() || 'Unknown'
    : 'Unknown'
  await logActivityForUsers({
    userIds: (assignees || []).map(a => a.user_id),
    actorId: user.id,
    actionType: 'case_status_changed',
    entityType: 'case',
    entityId: caseId,
    message: `Case ${caseData?.case_code || ''} reopened`,
    metadata: { case_code: caseData?.case_code, client_name: clientName, new_status: target.name },
  })

  revalidatePath(`/cases/${caseId}`)
  revalidatePath('/cases')
  return { success: true }
}
