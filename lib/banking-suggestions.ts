import { createAdminClient } from '@/lib/supabase/admin'
import { centsEq, significantTokens, containmentScore } from '@/lib/banking-match'
import { adjudicateMatch, type AiCandidate } from '@/lib/banking-ai'
import { sendPushToUsers } from '@/app/actions/push'

/**
 * Match-suggestion engine — for transfers the strict auto-matcher cannot
 * prove, propose the most plausible unpaid installment to the case CSR,
 * who confirms or rejects.
 *
 * Scope (by design): unpaid installments with the exact same amount, on
 * cases of clients whose name is contained in the sender name. The AI only
 * adjudicates inside that constrained candidate set — it never invents one.
 */

const fmtZl = (n: number) => n.toFixed(2).replace('.', ',')

type AdminClient = ReturnType<typeof createAdminClient>

export async function generateMatchSuggestions(supabase: AdminClient): Promise<number> {
  const { data: txns } = await supabase
    .from('bank_transactions')
    .select('id, booking_date, amount, debtor_name, remittance')
    .eq('status', 'unmatched')
    .order('booking_date', { ascending: false })
    .limit(100)
  if (!txns?.length) return 0

  // never re-suggest a transfer we already proposed (any resolution state)
  const { data: existing } = await supabase
    .from('bank_match_suggestions')
    .select('bank_transaction_id')
    .in('bank_transaction_id', txns.map((t: any) => t.id))
  const alreadySuggested = new Set((existing || []).map((r: any) => r.bank_transaction_id))

  let created = 0
  let aiCalls = 0

  for (const txn of txns as any[]) {
    if (alreadySuggested.has(txn.id)) continue
    if (!txn.debtor_name || !(Number(txn.amount) > 0)) continue
    if (created >= 20 || aiCalls >= 15) break // bound cost per sync run

    // 1. candidate clients: any significant sender token in first/last name
    const tokens = significantTokens(txn.debtor_name).slice(0, 4)
    if (!tokens.length) continue
    const orFilter = tokens
      .flatMap(t => [`first_name.ilike.%${t}%`, `last_name.ilike.%${t}%`])
      .join(',')
    const { data: clients } = await supabase
      .from('clients')
      .select('id, first_name, last_name')
      .or(orFilter)
      .limit(20)
    if (!clients?.length) continue

    const scored = clients
      .map((c: any) => {
        const full = [c.first_name, c.last_name].filter(Boolean).join(' ')
        return { client: c, full, score: containmentScore(full, txn.debtor_name) }
      })
      .filter((x: any) => x.score >= 0.5)
    if (!scored.length) continue

    // 2. their cases + unpaid installments with the exact same amount
    const clientIds = scored.map((x: any) => x.client.id)
    const { data: cases } = await supabase
      .from('cases')
      .select('id, case_code, client_id, csr_id, assigned_to')
      .in('client_id', clientIds)
    if (!cases?.length) continue

    const { data: insts } = await supabase
      .from('installments')
      .select('id, case_id, amount, due_date, name, position')
      .in('case_id', cases.map((c: any) => c.id))
      .or('paid.is.null,paid.eq.false')
      .is('parent_installment_id', null)
      .gt('amount', 0)
    if (!insts?.length) continue

    const txnAmount = Number(txn.amount)
    const candidates: AiCandidate[] = []
    for (const inst of insts as any[]) {
      if (!centsEq(Number(inst.amount), txnAmount)) continue
      const kase = cases.find((c: any) => c.id === inst.case_id)
      const sc = scored.find((x: any) => x.client.id === (kase as any)?.client_id)
      if (!kase || !sc) continue
      candidates.push({
        installment_id: inst.id,
        case_id: inst.case_id,
        client_name: sc.full,
        case_code: (kase as any).case_code || '',
        installment_name: inst.name,
        amount: Number(inst.amount),
        due_date: inst.due_date,
        name_score: sc.score,
      })
    }
    if (!candidates.length) continue

    // 3. adjudicate: AI picks within the constrained set; strict fallback
    //    when AI is unavailable — single candidate + very strong name only.
    aiCalls++
    const verdict = await adjudicateMatch(txn, candidates)
    let pickedId: string | null = null
    let rationale = ''
    if (verdict) {
      pickedId = verdict.installment_id
      rationale = verdict.rationale
    } else if (candidates.length === 1 && candidates[0].name_score >= 0.75) {
      pickedId = candidates[0].installment_id
      rationale = 'Sender name and exact amount match this unpaid installment.'
    }
    if (!pickedId) continue

    const picked = candidates.find(c => c.installment_id === pickedId)!
    const kase: any = cases.find((c: any) => c.id === picked.case_id)
    if (!kase) continue
    const recipient = kase.csr_id || kase.assigned_to || null

    const { data: suggestion, error } = await supabase
      .from('bank_match_suggestions')
      .insert({
        bank_transaction_id: txn.id,
        installment_id: picked.installment_id,
        case_id: kase.id,
        recipient_user_id: recipient,
        rationale: rationale || null,
      })
      .select('id')
      .single()
    if (error || !suggestion) continue
    created++

    // 4. notify the CSR — in-app alert + push, straight to the review page
    if (recipient) {
      const title = 'Possible payment — please confirm'
      const body = `Transfer from "${txn.debtor_name}" for ${fmtZl(txnAmount)} zł was made${txn.booking_date ? ` on ${txn.booking_date}` : ''}. Is this for case ${picked.case_code} of ${picked.client_name}?`
      const link = `/payments/review/${suggestion.id}`
      await supabase.from('user_alerts').insert({
        user_id: recipient,
        kind: 'payment',
        title,
        body,
        link,
        case_id: kase.id,
      })
      await sendPushToUsers([recipient], { title, body, url: link }).catch(() => {})
    }
  }

  return created
}
