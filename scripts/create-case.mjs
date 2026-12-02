// Creates a properly initialized case (system steps + service template steps),
// mirroring the app's createCase flow. Usage:
//   node scripts/create-case.mjs <clientId> <serviceId> [statusId]
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'

for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = line.match(/^([A-Z_]+)=(.*)$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim()
}

const [, , clientId, serviceId, statusId] = process.argv
if (!clientId || !serviceId) {
  console.error('Usage: node scripts/create-case.mjs <clientId> <serviceId> [statusId]')
  process.exit(1)
}

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

let status = statusId
if (!status) {
  const { data: statuses } = await supabase.from('case_statuses').select('id, name').order('position').limit(1)
  status = statuses?.[0]?.id
  if (!status) { console.error('No status found — pass one explicitly'); process.exit(1) }
}

const { data: csr } = await supabase.from('users').select('id').limit(1).maybeSingle()

const { data: caseRow, error } = await supabase
  .from('cases')
  .insert({ client_id: clientId, status_id: status, csr_id: csr?.id || null })
  .select()
  .single()
if (error) { console.error('Insert failed:', error.message); process.exit(1) }
const caseId = caseRow.id

if (csr?.id) await supabase.from('case_assignees').insert({ case_id: caseId, user_id: csr.id })

// System steps (mirrors ensureSystemSteps)
await supabase.from('case_steps').insert([
  { case_id: caseId, name: 'Eligibility check', position: -3, is_required: true, step_type: 'eligibility' },
  { case_id: caseId, name: 'Pre-sale', position: -2, is_required: true, step_type: 'presale' },
  { case_id: caseId, name: 'Consultation', position: -1, is_required: false, step_type: 'consultation' },
  { case_id: caseId, name: 'Service closure', position: 1000000, is_required: true, step_type: 'closure' },
])

// Initial step = eligibility
const { data: elig } = await supabase.from('case_steps').select('id').eq('case_id', caseId).eq('step_type', 'eligibility').single()
if (elig) await supabase.from('cases').update({ current_step_id: elig.id }).eq('id', caseId)

// Attach service + copy template steps (mirrors generateStepsForService)
await supabase.from('case_services').insert({ case_id: caseId, service_id: serviceId })
const { data: template } = await supabase.from('service_steps').select('name, position, is_required').eq('service_id', serviceId).order('position')
if (template?.length) {
  await supabase.from('case_steps').insert(
    template.map(t => ({ case_id: caseId, name: t.name, position: t.position, is_required: t.is_required, step_type: 'service', service_id: serviceId }))
  )
}

// Eligibility rows
await supabase.from('case_eligibility').insert([
  { case_id: caseId, service_id: serviceId, type: 'status' },
  { case_id: caseId, service_id: serviceId, type: 'documents' },
])

console.log(`Case created: ${caseId}`)
