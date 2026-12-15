'use client'

import { useEffect, useState } from 'react'
import {
  getBankingStatus, startBankConnection, syncNow, listBankTransactions,
  confirmBankMatch, ignoreBankTransaction, matchCandidatesFor,
  type BankTxnRow,
} from '@/app/actions/banking'
import { listPendingSuggestions } from '@/app/actions/banking-review'
import { Select } from '@/components/ui/Select'
import { Landmark, Loader2, RefreshCw, Link2, CircleCheck, X } from 'lucide-react'

const fmt = (n: number) => n.toLocaleString('pl-PL', { minimumFractionDigits: 2 })

export default function BankingPage() {
  const [status, setStatus] = useState<any>(null)
  const [txns, setTxns] = useState<BankTxnRow[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const [candidates, setCandidates] = useState<any[]>([])
  const [pending, setPending] = useState<any[]>([])

  const load = async () => {
    const [st, tx, ps] = await Promise.all([getBankingStatus(), listBankTransactions(), listPendingSuggestions()])
    setStatus(st)
    setTxns(tx)
    setPending(ps)
    return st
  }
  useEffect(() => {
    load().then(st => {
      // Hobby cron only runs daily — top up by syncing when an admin actually
      // looks at the page and the data is more than 3h old.
      const conn = st?.connections?.[0]
      if (!conn) return
      const stale = !conn.last_synced_at || Date.now() - new Date(conn.last_synced_at).getTime() > 3 * 3600e3
      if (stale) sync()
    })
  }, [])

  const connect = async () => {
    setBusy('connect'); setError(null)
    const r = await startBankConnection()
    if ('error' in r) { setError(r.error || 'Failed'); setBusy(null) }
    else window.location.href = r.url
  }

  const sync = async () => {
    setBusy('sync'); setError(null); setFlash(null)
    const r = await syncNow()
    if ('error' in r && typeof r.error === 'string') setError(r.error)
    else if ('synced' in r) {
      setFlash(`${r.synced} new transaction${r.synced === 1 ? '' : 's'} · ${r.autoMatched} auto-matched${r.suggested ? ` · ${r.suggested} sent for CSR confirmation` : ''}${r.errors.length ? ` · ${r.errors.length} errors` : ''}`)
      if (r.errors.length) setError(r.errors.join('\n'))
    }
    await load()
    setBusy(null)
  }

  const openConfirm = async (txn: BankTxnRow) => {
    setConfirming(txn.id)
    const c = await matchCandidatesFor(Number(txn.amount))
    setCandidates(c)
  }

  const confirm = async (txnId: string, invoiceId: string) => {
    setBusy(txnId)
    const r = await confirmBankMatch(txnId, invoiceId)
    if (r.error) setError(r.error)
    else setFlash('Invoice marked as paid')
    setConfirming(null)
    await load()
    setBusy(null)
  }

  const ignore = async (txnId: string) => {
    setBusy(txnId)
    await ignoreBankTransaction(txnId)
    await load()
    setBusy(null)
  }

  const conn = status?.connections?.[0]
  const review = txns.filter(t => t.status === 'unmatched')
  const done = txns.filter(t => t.status !== 'unmatched')
  const section = 'text-xs font-semibold uppercase tracking-wide text-[hsl(var(--color-text-secondary))] mb-2'

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-6 pb-24">
      <h1 className="text-xl font-bold text-[hsl(var(--color-text-primary))] mb-1">Banking</h1>
      <p className="text-sm text-[hsl(var(--color-text-secondary))] mb-6">
        Incoming transfers sync automatically and match against open invoices.
      </p>

      {error && (
        <div className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-400 mb-4 whitespace-pre-wrap">{error}</div>
      )}
      {flash && (
        <div className="rounded-lg border border-green-400/30 bg-green-400/10 px-4 py-3 text-sm text-green-400 mb-4">{flash}</div>
      )}

      {/* connection */}
      <div className="rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] px-4 py-4 mb-6 flex items-center gap-3">
        <Landmark className="w-5 h-5 text-[hsl(var(--color-text-secondary))] shrink-0" />
        {conn ? (
          <>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[hsl(var(--color-text-primary))]">{conn.aspsp_name}</p>
              <p className="text-xs text-[hsl(var(--color-text-secondary))]">
                {(conn.accounts || []).map((a: any) => a.iban).filter(Boolean).join(' · ') || 'accounts linked'}
                {conn.valid_until && ` · consent valid until ${new Date(conn.valid_until).toLocaleDateString('pl-PL')}`}
              </p>
            </div>
            <button
              onClick={sync} disabled={!!busy}
              className="flex items-center gap-2 rounded-lg bg-[hsl(var(--color-primary))] px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50"
            >
              {busy === 'sync' ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              Sync now
            </button>
          </>
        ) : (
          <>
            <p className="flex-1 text-sm text-[hsl(var(--color-text-secondary))]">No bank connected</p>
            <button
              onClick={connect} disabled={!!busy}
              className="flex items-center gap-2 rounded-lg bg-[hsl(var(--color-primary))] px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50"
            >
              {busy === 'connect' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
              Connect Erste
            </button>
          </>
        )}
      </div>

      {/* pending CSR confirmations */}
      {pending.length > 0 && (
        <>
          <p className={section}>Awaiting CSR confirmation ({pending.length})</p>
          <div className="rounded-xl border border-blue-400/30 bg-blue-400/5 divide-y divide-blue-400/20 mb-6">
            {pending.map((r: any) => (
              <a key={r.id} href={`/payments/review/${r.id}`} className="px-4 py-3 flex items-center gap-3 hover:bg-blue-400/10 transition-colors">
                <span className="text-xs text-[hsl(var(--color-text-secondary))] w-20 shrink-0">{r.booking_date}</span>
                <span className="text-sm font-semibold text-[hsl(var(--color-text-primary))] w-24 shrink-0">{fmt(Number(r.amount))} zł</span>
                <span className="flex-1 min-w-0 truncate text-sm text-[hsl(var(--color-text-primary))]">{r.debtor_name || 'Unknown'}</span>
                <span className="text-[11px] text-[hsl(var(--color-text-secondary))] truncate max-w-[35%]">
                  → {r.case_code}{r.client_name ? ` · ${r.client_name}` : ''}{r.recipient_name ? ` · waiting on ${r.recipient_name}` : ' · no CSR assigned'}
                </span>
              </a>
            ))}
          </div>
        </>
      )}

      {/* review queue */}
      {review.length > 0 && (
        <>
          <p className={section}>Needs review ({review.length})</p>
          <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 divide-y divide-amber-400/20 mb-6">
            {review.map(t => (
              <div key={t.id} className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[hsl(var(--color-text-secondary))] w-20 shrink-0">{t.booking_date}</span>
                  <span className="text-sm font-semibold text-[hsl(var(--color-text-primary))] w-24 shrink-0">{fmt(Number(t.amount))} zł</span>
                  <span className="flex-1 min-w-0 truncate text-sm text-[hsl(var(--color-text-primary))]">{t.debtor_name || 'Unknown'}</span>
                  <button
                    onClick={() => openConfirm(t)} disabled={!!busy}
                    className="rounded-lg bg-green-600 px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    Match
                  </button>
                  <button onClick={() => ignore(t.id)} disabled={!!busy} className="p-1.5 text-[hsl(var(--color-text-secondary))] hover:text-red-400">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {t.remittance && (
                  <p className="mt-1 text-[11px] text-[hsl(var(--color-text-secondary))] truncate" title={t.remittance}>{t.remittance}</p>
                )}
                {t.match_detail && (
                  <p className="mt-0.5 text-[11px] text-amber-400/90">{t.match_detail}</p>
                )}
                {confirming === t.id && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1">
                      <Select
                        options={candidates.map(c => ({
                          id: c.id,
                          label: `${(c.bill_to as any)?.name || 'Unknown'} · ${(c.cases as any)?.case_code || c.invoice_number || '?'} · ${c.invoice_name || 'invoice'} — ${fmt(c.gross)} zł${c.amountMatches ? '' : ' (amount differs!)'}`,
                        }))}
                        value=""
                        onChange={v => confirm(t.id, v)}
                        placeholder="Choose the invoice this pays…"
                      />
                    </div>
                    <button onClick={() => setConfirming(null)} className="text-xs text-[hsl(var(--color-text-secondary))]">Cancel</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {/* matched history */}
      {done.length > 0 && (
        <>
          <p className={section}>Reconciled ({done.length})</p>
          <ul className="rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] divide-y divide-[hsl(var(--color-border))]">
            {done.map(t => (
              <li key={t.id} className="px-4 py-2.5 flex items-center gap-3">
                <CircleCheck className={`w-4 h-4 shrink-0 ${t.status === 'ignored' ? 'text-[hsl(var(--color-text-muted))]' : 'text-green-400'}`} />
                <span className="text-xs text-[hsl(var(--color-text-secondary))] w-20 shrink-0">{t.booking_date}</span>
                <span className="text-sm font-medium text-[hsl(var(--color-text-primary))] w-24 shrink-0">{fmt(Number(t.amount))} zł</span>
                <span className="flex-1 min-w-0 truncate text-sm text-[hsl(var(--color-text-primary))]">{t.debtor_name || 'Unknown'}</span>
                <span className="text-[11px] text-[hsl(var(--color-text-secondary))] truncate max-w-[40%]">{t.match_detail || t.status}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {!review.length && !done.length && conn && (
        <p className="text-sm text-[hsl(var(--color-text-secondary))] text-center py-8">
          No transactions yet — hit Sync now to pull the first batch.
        </p>
      )}
    </div>
  )
}
