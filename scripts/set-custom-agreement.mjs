// Wires a custom agreement PDF to a case's signing flow.
// Usage: node scripts/set-custom-agreement.mjs <caseId> <pdfPath>
//        node scripts/set-custom-agreement.mjs <caseId> --clear
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { basename } from 'path'

// Load .env.local
for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = line.match(/^([A-Z_]+)=(.*)$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim()
}

const [, , caseId, target] = process.argv
if (!caseId || !target) {
  console.error('Usage: node scripts/set-custom-agreement.mjs <caseId> <pdfPath|--clear>')
  process.exit(1)
}

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

// Get-or-create the agreement row (mirrors ensureAgreement)
let { data: agreement } = await supabase.from('case_agreements').select('*').eq('case_id', caseId).maybeSingle()
if (!agreement) {
  const { data, error } = await supabase.from('case_agreements').insert({ case_id: caseId }).select().single()
  if (error) { console.error('Failed to create agreement row:', error.message); process.exit(1) }
  agreement = data
}

if (agreement.status === 'signed') {
  console.error('Agreement is already signed — refusing to change the document.')
  process.exit(1)
}

if (target === '--clear') {
  await supabase.from('case_agreements').update({ custom_document_path: null }).eq('id', agreement.id)
  console.log('Custom document cleared — generated template will be used.')
  process.exit(0)
}

const storagePath = `agreements/${caseId}/${basename(target)}`
const file = readFileSync(target)
const { error: upErr } = await supabase.storage
  .from('case_attachments')
  .upload(storagePath, file, { contentType: 'application/pdf', upsert: true })
if (upErr) { console.error('Upload failed:', upErr.message); process.exit(1) }

const { error: updErr } = await supabase
  .from('case_agreements')
  .update({ custom_document_path: storagePath, updated_at: new Date().toISOString() })
  .eq('id', agreement.id)
if (updErr) { console.error('Update failed:', updErr.message); process.exit(1) }

console.log(`Done — signing page for case ${caseId} now shows ${basename(target)}`)
console.log(`Signing link: https://foreigners.pl/sign/${agreement.token}`)
