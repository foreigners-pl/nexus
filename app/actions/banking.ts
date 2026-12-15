'use server'

import { getAccess } from '@/lib/access'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  startBankAuth, createBankSession, fetchTransactions, type EbTransaction,
} from '@/lib/banking'
import { extractInvoiceRefs, nameScore, invoiceGross, centsEq, normalize as normalizeStr } from '@/lib/banking-match'
import { generateMatchSuggestions } from '@/lib/banking-suggestions'

async function requireAdmin() {
  const access = await getAccess()
  if (!access?.canAdmin) throw new Error('Admin access required')
}

const REDIRECT_URL = 'https://nexus.foreigners.pl/admin/banking/callback'

/** Start the bank consent flow — the admin is redirected to the bank. */
export async function startBankConnection(): Promise<{ url: string } | { error: string }> {
  await requireAdmin()
  try {
    const r = await startBankAuth(REDIRECT_URL)
    return { url: r.url }
  } catch (e: any) {
    return { error: e.message }
  }
}

/** Exchange the callback code for a session and store the connection. */
export async function handleBankCallback(code: string): Promise<{ success?: boolean; error?: string }> {
  await requireAdmin()
  try {
    const session = await createBankSession(code)
    const supabase = createAdminClient()
    const { error } = await supabase.from('bank_connections').upsert({
      session_id: session.session_id,
      aspsp_name: session.aspsp?.name || 'Erste Bank Polska',
      accounts: session.accounts.map(a => ({ uid: a.uid, iban: a.iban || a.account_id?.iban || null, currency: a.currency || 'PLN', name: a.name || null })),
      valid_until: session.access?.valid_until || null,
    }, { onConflict: 'session_id' })
    if (error) return { error: error.message }
    return { success: true }
  } catch (e: any) {
    return { error: e.message }
  }
}

export async function getBankingStatus() {
  await requireAdmin()
  const supabase = createAdminClient()
  const { data: connections } = await supabase
    .from('bank_connections')
    .select('*')
    .order('created_at', { ascending: false })
  const { count: reviewCount } = await supabase
    .from('bank_transactions')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'unmatched')
  return { connections: connections || [], reviewCount: reviewCount || 0 }
}

export interface BankTxnRow {
  id: string
  booking_date: string
  amount: number
  currency: string
  debtor_name: string | null
  remittance: string | null
  status: string
  match_detail: string | null
  matched_invoice_id: string | null
}

export async function listBankTransactions(limit = 100): Promise<BankTxnRow[]> {
  await requireAdmin()
  const supabase = createAdminClient()
  const { data } = await supabase
    .from('bank_transactions')
    .select('id, booking_date, amount, currency, debtor_name, remittance, status, match_detail, matched_invoice_id')
    .order('booking_date', { ascending: false })
    .limit(limit)
  return (data || []) as BankTxnRow[]
}

/** Candidate unpaid invoices for manual confirmation of a transaction. */
export async function matchCandidatesFor(amount: number) {
  await requireAdmin()
  const supabase = createAdminClient()
  const { data } = await supabase
    .from('invoices')
    .select('id, invoice_number, invoice_name, amount, discount_amount, status, installment_id, case_id, bill_to, cases(case_code)')
    .in('status', ['issued', 'sent', 'overdue'])
    .order('created_at', { ascending: false })
    .limit(200)
  return (data || []).map(inv => ({
    ...inv,
    gross: invoiceGross(inv),
    amountMatches: centsEq(invoiceGross(inv), amount),
  }))
}

/** Mark an invoice paid from a bank transaction — shared by auto-match and manual confirm. */
async function markInvoicePaidFromBank(
  supabase: ReturnType<typeof createAdminClient>,
  invoiceId: string,
  paidAt: string,
  note: string,
) {
  const { data: inv } = await supabase
    .from('invoices')
    .select('id, installment_id, case_id, status')
    .eq('id', invoiceId)
    .single()
  if (!inv || inv.status === 'paid') return false

  await supabase
    .from('invoices')
    .update({ status: 'paid', paid_at: paidAt, payment_method: 'bank_transfer', notes: note })
    .eq('id', invoiceId)
  if (inv.installment_id) {
    await supabase.from('installments').update({ paid: true }).eq('id', inv.installment_id)
  }
  return true
}

/** Manual confirm from the review queue. */
export async function confirmBankMatch(txnId: string, invoiceId: string): Promise<{ success?: boolean; error?: string }> {
  await requireAdmin()
  const supabase = createAdminClient()
  const { data: txn } = await supabase.from('bank_transactions').select('*').eq('id', txnId).single()
  if (!txn) return { error: 'Transaction not found' }
  const ok = await markInvoicePaidFromBank(supabase, invoiceId, txn.booking_date, `Bank transfer confirmed manually`)
  if (!ok) return { error: 'Invoice already paid or missing' }
  const { data: inv } = await supabase.from('invoices').select('installment_id').eq('id', invoiceId).single()
  await supabase.from('bank_transactions').update({
    status: 'confirmed',
    matched_invoice_id: invoiceId,
    matched_installment_id: inv?.installment_id || null,
    match_detail: 'Confirmed manually',
  }).eq('id', txnId)
  return { success: true }
}

export async function ignoreBankTransaction(txnId: string) {
  await requireAdmin()
  const supabase = createAdminClient()
  await supabase.from('bank_transactions').update({ status: 'ignored' }).eq('id', txnId)
  return { success: true }
}

// ---------------------------------------------------------------------------
// Sync — pull transactions for every connected account and run the matcher.
// Used by the admin "sync now" button and the cron route alike.

export async function syncBankTransactions(): Promise<{ synced: number; autoMatched: number; suggested?: number; errors: string[] } | { error: string }> {
  const supabase = createAdminClient()
  const { data: connections } = await supabase.from('bank_connections').select('*')
  if (!connections?.length) return { error: 'No bank connected yet' }

  let synced = 0
  let autoMatched = 0
  const errors: string[] = []

  for (const conn of connections) {
    const accounts = (conn.accounts as any[]) || []
    // look back 14 days on first sync, 4 days otherwise (overlap is cheap —
    // dedupe is by entry_reference)
    const since = conn.last_synced_at
      ? new Date(Date.now() - 4 * 24 * 3600 * 1000)
      : new Date(Date.now() - 14 * 24 * 3600 * 1000)
    const dateFrom = since.toISOString().slice(0, 10)

    for (const acc of accounts) {
      let txns: EbTransaction[]
      try {
        txns = await fetchTransactions(acc.uid, dateFrom)
      } catch (e: any) {
        errors.push(`${acc.iban || acc.uid}: ${e.message}`)
        continue
      }

      // credits only — incoming transfers are what we reconcile
      const credits = txns.filter(t => t.credit_debit_indicator === 'CRDT' && Number(t.transaction_amount?.amount) > 0)
      for (const t of credits) {
        const remittance = (t.remittance_information || []).join(' ')
        const row = {
          account_uid: acc.uid,
          entry_reference: t.entry_reference || null,
          booking_date: t.booking_date || t.value_date || null,
          amount: Number(t.transaction_amount.amount),
          currency: t.transaction_amount.currency || 'PLN',
          debtor_name: t.debtor?.name || null,
          debtor_iban: t.debtor_account?.iban || null,
          remittance: remittance || null,
        }
        if (!row.entry_reference) row.entry_reference = `${row.booking_date}-${row.amount}-${(row.debtor_name || '').slice(0, 20)}`
        const { data: inserted, error } = await supabase
          .from('bank_transactions')
          .upsert(row, { onConflict: 'account_uid,entry_reference', ignoreDuplicates: true })
          .select('id')
        if (error) { errors.push(`store: ${error.message}`); continue }
        if (inserted?.length) synced++
      }
      await supabase.from('bank_connections').update({ last_synced_at: new Date().toISOString() }).eq('id', conn.id)
    }
  }

  autoMatched = await runMatcher(supabase)
  const suggested = await generateMatchSuggestions(supabase)
  return { synced, autoMatched, suggested, errors }
}

/** The matcher — processes unmatched stored transactions. */
async function runMatcher(supabase: ReturnType<typeof createAdminClient>): Promise<number> {
  const { data: pending } = await supabase
    .from('bank_transactions')
    .select('*')
    .eq('status', 'unmatched')
    .order('booking_date', { ascending: false })
    .limit(200)
  if (!pending?.length) return 0

  // open invoices once — candidates for everything
  const { data: openInvoices } = await supabase
    .from('invoices')
    .select('id, invoice_number, invoice_name, amount, discount_amount, status, installment_id, case_id, bill_to, due_date, issued_at, created_at')
    .in('status', ['issued', 'sent', 'overdue'])

  let autoCount = 0

  for (const txn of pending) {
    // Stripe payouts are the settlement of online payments already captured
    // by the webhook — same money, days later, minus the fee. Never a new
    // payment: auto-ignore, don't even queue them.
    const blob = (String(txn.debtor_name || "") + " " + String(txn.remittance || "")).toUpperCase()
    if (blob.includes("STRIPE")) {
      await supabase.from("bank_transactions").update({
        status: "ignored",
        match_detail: "Stripe payout — already reconciled via webhook",
      }).eq("id", txn.id)
      continue
    }

    const remittance = txn.remittance || ''
    const refs = extractInvoiceRefs(remittance)
    let matched: any = null
    let how = ''

    // Transfer-date validity: the payment cannot predate the invoice.
    // On/before the due date means on time, after means late — both match.
    const dayMs = 86400000
    const booking = new Date(txn.booking_date).getTime()
    const dateValid = (inv: any) => {
      const issued = new Date(inv.issued_at || inv.created_at).getTime()
      return booking >= issued - dayMs // 1-day slack for timezone edges
    }
    const validInvoices = (openInvoices || []).filter(dateValid)

    // 0. legacy: invoice number in the transfer title — certain (old invoices
    //    still tell clients to use it)
    for (const ref of refs) {
      const inv = validInvoices.find(i => i.invoice_number && i.invoice_number.replace(/\s/g, '') === ref.replace(/\s/g, ''))
      if (inv) { matched = inv; how = `invoice number ${ref}`; break }
    }

    // 1. the user's model: sender name matches the client + transfer date in
    //    window + exact amount. Installment name in the title breaks ties.
    if (!matched && txn.debtor_name) {
      const named = validInvoices
        .map(i => ({ inv: i, score: nameScore(txn.debtor_name!, (i.bill_to as any)?.name || '') }))
        .filter(x => x.score >= 0.5)
      const exact = named.filter(x => centsEq(invoiceGross(x.inv), Number(txn.amount)))
      if (exact.length === 1) {
        matched = exact[0].inv
        how = `sender name + amount + date (${txn.debtor_name})`
      } else if (exact.length > 1) {
        const byTitle = exact.filter(x => x.inv.invoice_name && normalizeStr(remittance).includes(normalizeStr(x.inv.invoice_name)))
        if (byTitle.length === 1) {
          matched = byTitle[0].inv
          how = `sender name + amount + installment title (${txn.debtor_name})`
        }
      }
    }

    if (matched) {
      const ok = await markInvoicePaidFromBank(
        supabase, matched.id, txn.booking_date,
        `Auto-matched bank transfer (${how})`,
      )
      if (ok) {
        autoCount++
        await supabase.from('bank_transactions').update({
          status: 'auto_matched',
          matched_invoice_id: matched.id,
          matched_installment_id: matched.installment_id || null,
          match_detail: `Auto: ${how}`,
        }).eq('id', txn.id)
        continue
      }
    }

    // no auto-match — annotate the review queue with why it nearly matched
    const amountOnly = (openInvoices || []).filter(i => centsEq(invoiceGross(i), Number(txn.amount)))
    let note = ''
    if (txn.debtor_name) {
      const nameHit = (openInvoices || []).filter(i => nameScore(txn.debtor_name!, (i.bill_to as any)?.name || '') >= 0.5)
      const wrongAmount = nameHit.filter(i => !centsEq(invoiceGross(i), Number(txn.amount)))
      if (wrongAmount.length > 0) {
        note = `Sender matches ${(wrongAmount[0].bill_to as any)?.name || 'client'} but amount differs (invoice ${invoiceGross(wrongAmount[0]).toFixed(2)})`
      }
    }
    if (!note && amountOnly.length > 0) {
      note = `Possible: ${amountOnly.map(i => i.invoice_number || i.invoice_name).slice(0, 3).join(', ')}`
    }
    if (note) {
      await supabase.from('bank_transactions').update({ match_detail: note }).eq('id', txn.id)
    }
  }

  return autoCount
}

/** Admin-triggered sync from the banking page. */
export async function syncNow() {
  await requireAdmin()
  return syncBankTransactions()
}
