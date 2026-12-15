'use server'

import { getAccess } from '@/lib/access'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'

// CSR-facing payment-review flow: the suggestion engine proposes, the CSR
// of the case confirms or rejects. Access is limited to the assigned
// recipient (or an admin).

async function loadSuggestionForUser(
  admin: ReturnType<typeof createAdminClient>,
  suggestionId: string,
  userId: string,
  isAdmin: boolean,
) {
  const { data: s } = await admin
    .from('bank_match_suggestions')
    .select('*')
    .eq('id', suggestionId)
    .single()
  if (!s) return { error: 'not_found' as const }
  if (!isAdmin && s.recipient_user_id !== userId) return { error: 'forbidden' as const }
  return { suggestion: s as any }
}

type ReviewAuthResult =
  | { ok: true; user: { id: string }; admin: ReturnType<typeof createAdminClient>; suggestion: any }
  | { ok: false; error: string }

async function reviewAuth(suggestionId: string): Promise<ReviewAuthResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Not signed in' }
  const access = await getAccess()
  const admin = createAdminClient()
  const r = await loadSuggestionForUser(admin, suggestionId, user.id, !!access?.canAdmin)
  if (!r.suggestion) {
    return { ok: false, error: r.error === 'forbidden' ? 'This review is assigned to someone else' : 'Review not found' }
  }
  return { ok: true, user, admin, suggestion: r.suggestion }
}

export async function getMatchSuggestion(suggestionId: string) {
  const r = await reviewAuth(suggestionId)
  if (!r.ok) return { error: r.error }
  const { admin, suggestion: s } = r

  const [txnRes, instRes, caseRes] = await Promise.all([
    admin.from('bank_transactions').select('id, booking_date, amount, debtor_name, remittance, status').eq('id', s.bank_transaction_id).single(),
    admin.from('installments').select('id, name, amount, due_date, position, paid').eq('id', s.installment_id).single(),
    admin.from('cases').select('id, case_code, clients(first_name, last_name)').eq('id', s.case_id).single(),
  ])
  const cl = (caseRes.data as any)?.clients
  return {
    suggestion: {
      id: s.id,
      status: s.status,
      rationale: s.rationale,
      created_at: s.created_at,
      resolved_at: s.resolved_at,
    },
    txn: txnRes.data,
    installment: instRes.data,
    case: caseRes.data
      ? {
          id: (caseRes.data as any).id,
          case_code: (caseRes.data as any).case_code,
          client_name: [cl?.first_name, cl?.last_name].filter(Boolean).join(' ') || 'Unknown',
        }
      : null,
  }
}

/** CSR confirms: yes, this transfer pays this installment. */
export async function confirmMatchSuggestion(suggestionId: string): Promise<{ success?: boolean; error?: string }> {
  const r = await reviewAuth(suggestionId)
  if (!r.ok) return { error: r.error }
  const { user, admin, suggestion: s } = r
  if (s.status !== 'pending') return { error: 'Already resolved' }

  const { data: txn } = await admin.from('bank_transactions').select('*').eq('id', s.bank_transaction_id).single()
  if (!txn) return { error: 'Transaction not found' }

  // mark the installment paid, plus any open invoice attached to it
  await admin.from('installments').update({ paid: true }).eq('id', s.installment_id)
  const { data: openInvoices } = await admin
    .from('invoices')
    .select('id')
    .eq('installment_id', s.installment_id)
    .in('status', ['issued', 'sent', 'overdue'])
  for (const inv of openInvoices || []) {
    await admin.from('invoices').update({
      status: 'paid',
      paid_at: txn.booking_date,
      payment_method: 'bank_transfer',
      notes: 'Bank transfer confirmed via payment review',
    }).eq('id', inv.id)
  }

  await admin.from('bank_transactions').update({
    status: 'confirmed',
    matched_installment_id: s.installment_id,
    matched_invoice_id: openInvoices?.[0]?.id || null,
    match_detail: 'Confirmed by CSR via payment review',
  }).eq('id', txn.id)

  await admin.from('bank_match_suggestions').update({
    status: 'confirmed',
    resolved_at: new Date().toISOString(),
    resolved_by: user.id,
  }).eq('id', s.id)

  revalidatePath(`/cases/${s.case_id}`)
  revalidatePath(`/cases/${s.case_id}/billing`)
  revalidatePath('/admin/banking')
  return { success: true }
}

/** CSR rejects: not this payment — the transfer stays in the admin review queue. */
export async function rejectMatchSuggestion(suggestionId: string): Promise<{ success?: boolean; error?: string }> {
  const r = await reviewAuth(suggestionId)
  if (!r.ok) return { error: r.error }
  const { user, admin, suggestion: s } = r
  if (s.status !== 'pending') return { error: 'Already resolved' }

  await admin.from('bank_match_suggestions').update({
    status: 'rejected',
    resolved_at: new Date().toISOString(),
    resolved_by: user.id,
  }).eq('id', suggestionId)

  revalidatePath('/admin/banking')
  return { success: true }
}

/** Admin overview: pending suggestions awaiting a CSR decision. */
export async function listPendingSuggestions() {
  const access = await getAccess()
  if (!access?.canAdmin) return []
  const admin = createAdminClient()
  const { data } = await admin
    .from('bank_match_suggestions')
    .select('id, status, created_at, rationale, bank_transactions(booking_date, amount, debtor_name), cases(case_code, clients(first_name, last_name)), recipient:users!recipient_user_id(display_name, email)')
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(50)
  return (data || []).map((r: any) => ({
    id: r.id,
    created_at: r.created_at,
    booking_date: r.bank_transactions?.booking_date,
    amount: r.bank_transactions?.amount,
    debtor_name: r.bank_transactions?.debtor_name,
    case_code: r.cases?.case_code,
    client_name: r.cases?.clients ? [r.cases.clients.first_name, r.cases.clients.last_name].filter(Boolean).join(' ') : null,
    recipient_name: r.recipient?.display_name || r.recipient?.email || null,
  }))
}
