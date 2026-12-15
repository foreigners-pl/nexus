'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  getMatchSuggestion,
  confirmMatchSuggestion,
  rejectMatchSuggestion,
} from '@/app/actions/banking-review'
import { Landmark, Loader2, CircleCheck, CircleX, ArrowLeft } from 'lucide-react'

const fmt = (n: number) => n.toLocaleString('pl-PL', { minimumFractionDigits: 2 })

export function ReviewClient({ suggestionId }: { suggestionId: string }) {
  const router = useRouter()
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'confirm' | 'reject' | null>(null)
  const [doneMessage, setDoneMessage] = useState<string | null>(null)

  useEffect(() => {
    getMatchSuggestion(suggestionId).then((r: any) => {
      if (r.error) setError(r.error)
      else setData(r)
    })
  }, [suggestionId])

  const act = async (kind: 'confirm' | 'reject') => {
    setBusy(kind)
    const fn = kind === 'confirm' ? confirmMatchSuggestion : rejectMatchSuggestion
    const r = await fn(suggestionId)
    if (r.error) {
      setError(r.error)
    } else {
      setDoneMessage(kind === 'confirm'
        ? 'Payment confirmed — the installment is marked as paid.'
        : 'Rejected — the transfer goes back to the admin review queue.')
    }
    setBusy(null)
  }

  const card = 'rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] px-4 py-4'
  const label = 'text-xs font-semibold uppercase tracking-wide text-[hsl(var(--color-text-secondary))]'
  const value = 'text-sm text-[hsl(var(--color-text-primary))]'

  return (
    <div className="max-w-xl mx-auto px-4 md:px-6 py-6 pb-24">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 text-sm text-[hsl(var(--color-text-secondary))] hover:text-[hsl(var(--color-text-primary))] mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <h1 className="text-xl font-bold text-[hsl(var(--color-text-primary))] mb-1">Payment review</h1>
      <p className="text-sm text-[hsl(var(--color-text-secondary))] mb-6">
        Confirm whether this bank transfer pays the proposed installment.
      </p>

      {error && (
        <div className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-400 mb-4">{error}</div>
      )}
      {doneMessage && (
        <div className="rounded-lg border border-green-400/30 bg-green-400/10 px-4 py-3 text-sm text-green-400 mb-4">{doneMessage}</div>
      )}

      {!data && !error && (
        <div className="flex items-center gap-2 text-sm text-[hsl(var(--color-text-secondary))]">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </div>
      )}

      {data && (
        <>
          {/* the question */}
          <div className={`${card} mb-4 border-l-4 border-l-[hsl(var(--color-primary))]`}>
            <p className="text-base font-medium text-[hsl(var(--color-text-primary))] leading-relaxed">
              Transfer from <span className="font-semibold">&quot;{data.txn?.debtor_name || 'unknown'}&quot;</span> for{' '}
              <span className="font-semibold">{fmt(Number(data.txn?.amount || 0))} zł</span> was made
              {data.txn?.booking_date ? <> on <span className="font-semibold">{data.txn.booking_date}</span></> : ''}.
            </p>
            <p className="text-base text-[hsl(var(--color-text-primary))] mt-2">
              Is this for case <span className="font-semibold">{data.case?.case_code}</span> of{' '}
              <span className="font-semibold">{data.case?.client_name}</span>?
            </p>
          </div>

          {/* transfer details */}
          <p className={`${label} mb-2`}>Transfer</p>
          <div className={`${card} mb-4 space-y-1.5`}>
            <div className="flex justify-between gap-3">
              <span className={value + ' text-[hsl(var(--color-text-secondary))]'}>Sender</span>
              <span className={value + ' text-right'}>{data.txn?.debtor_name || '—'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className={value + ' text-[hsl(var(--color-text-secondary))]'}>Amount</span>
              <span className={value + ' font-semibold'}>{fmt(Number(data.txn?.amount || 0))} zł</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className={value + ' text-[hsl(var(--color-text-secondary))]'}>Date</span>
              <span className={value}>{data.txn?.booking_date || '—'}</span>
            </div>
            {data.txn?.remittance && (
              <div className="flex justify-between gap-3">
                <span className={value + ' text-[hsl(var(--color-text-secondary))]'}>Title</span>
                <span className={value + ' text-right'}>{data.txn.remittance}</span>
              </div>
            )}
          </div>

          {/* proposed installment */}
          <p className={`${label} mb-2`}>Proposed installment</p>
          <div className={`${card} mb-6 space-y-1.5`}>
            <div className="flex justify-between gap-3">
              <span className={value + ' text-[hsl(var(--color-text-secondary))]'}>Installment</span>
              <span className={value}>{data.installment?.name || `Installment ${data.installment?.position || ''}`}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className={value + ' text-[hsl(var(--color-text-secondary))]'}>Amount</span>
              <span className={value + ' font-semibold'}>{fmt(Number(data.installment?.amount || 0))} zł</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className={value + ' text-[hsl(var(--color-text-secondary))]'}>Due date</span>
              <span className={value}>{data.installment?.due_date || '—'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className={value + ' text-[hsl(var(--color-text-secondary))]'}>Case</span>
              <span className={value}>{data.case?.case_code} — {data.case?.client_name}</span>
            </div>
          </div>

          {data.suggestion?.rationale && (
            <div className="rounded-lg border border-blue-400/20 bg-blue-400/5 px-4 py-3 text-xs text-[hsl(var(--color-text-secondary))] mb-6 flex gap-2">
              <Landmark className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{data.suggestion.rationale}</span>
            </div>
          )}

          {data.suggestion?.status === 'pending' && !doneMessage ? (
            <div className="flex gap-3">
              <button
                onClick={() => act('confirm')}
                disabled={!!busy}
                className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy === 'confirm' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CircleCheck className="w-4 h-4" />}
                Confirm — mark as paid
              </button>
              <button
                onClick={() => act('reject')}
                disabled={!!busy}
                className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-semibold text-red-400 disabled:opacity-50"
              >
                {busy === 'reject' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CircleX className="w-4 h-4" />}
                Reject
              </button>
            </div>
          ) : data.suggestion?.status !== 'pending' && !doneMessage ? (
            <div className="rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] px-4 py-3 text-sm text-[hsl(var(--color-text-secondary))] text-center">
              This review was already {data.suggestion?.status}
              {data.suggestion?.resolved_at ? ` on ${new Date(data.suggestion.resolved_at).toLocaleString('pl-PL')}` : ''}.
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}
