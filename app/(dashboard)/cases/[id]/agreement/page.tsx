'use client'

/* eslint-disable @typescript-eslint/no-explicit-any */

import { use, useEffect, useState } from 'react'
import {
  generateCaseAgreement,
  getAgreementDocumentUrl,
  getAgreementLink,
  getAgreementTemplate,
  getAgreementWorkspace,
  resetCaseAgreement,
  saveAgreementTemplate,
  sendAgreementEmail,
} from '@/app/actions/agreements'
import { logAgreementDownload } from '@/app/actions/workflow'
import { Button } from '@/components/ui/Button'
import { type AgreementDiscountInput, type AgreementInstallmentInput } from '@/lib/agreement-template'
import { Check, Clock, Download, ExternalLink, Eye, FilePenLine, Link2, PenLine, Plus, Printer, Send, Trash2 } from 'lucide-react'

interface AgreementPageProps {
  params: Promise<{ id: string }>
}

type Workspace = Exclude<Awaited<ReturnType<typeof getAgreementWorkspace>>, { error: string }>

function asInstallments(value: unknown): AgreementInstallmentInput[] {
  if (!Array.isArray(value)) return []
  return value
    .map((v: any) => ({
      amount: Number(v.amount),
      due_date: v.due_date || '',
      discount_amount: v.discount_amount != null ? Number(v.discount_amount) : null,
      discount_reason: v.discount_reason != null ? String(v.discount_reason) : null,
      gross_amount: v.gross_amount != null ? Number(v.gross_amount) : null,
    }))
    .filter(v => Number.isFinite(v.amount) && v.amount > 0)
}

function asDiscounts(value: unknown): AgreementDiscountInput[] {
  if (!Array.isArray(value)) return []
  return value
    .map((v: any) => ({ amount: Number(v.amount), reason: String(v.reason || '') }))
    .filter(v => Number.isFinite(v.amount) && v.amount > 0)
}

function sameName(a?: string | null, b?: string | null) {
  return (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase()
}

function initials(ws: Workspace) {
  const agreement = ws.agreement as any
  const migratedCaseService = (ws.caseServices as any[] || []).find(cs => cs.services?.migrated) || (ws.caseServices as any[] || [])[0]
  const fallbackService = (ws.services as any[] || [])[0]
  const serviceName = agreement?.service_name
    || ws.case?.custom_service_name
    || migratedCaseService?.services?.name
    || fallbackService?.name
    || ''
  const service = (ws.services as any[] || []).find(s => sameName(s.name, serviceName))
  const discounts = asDiscounts(agreement?.discounts)
  const discountTotal = discounts.reduce((sum, d) => sum + Number(d.amount || 0), 0)
  const fallbackFee = Number(ws.case?.total_price ?? migratedCaseService?.custom_price ?? migratedCaseService?.services?.gross_price ?? service?.gross_price ?? 0)
  const baseFee = agreement?.base_fee != null
    ? Number(agreement.base_fee)
    : agreement?.total_fee != null
      ? Number(agreement.total_fee) + discountTotal
      : fallbackFee

  const storedInstallments = asInstallments(agreement?.installments)
  let installments: AgreementInstallmentInput[] = storedInstallments.length
    ? storedInstallments.map(i => ({
        // The form edits gross amounts; stored rows carry the net amount plus discount metadata.
        amount: i.gross_amount ?? (i.discount_amount ? Math.round((i.amount + i.discount_amount) * 100) / 100 : i.amount),
        due_date: i.due_date,
        discount_amount: i.discount_amount || 0,
        discount_reason: i.discount_reason || '',
      }))
    : ((ws.installments as any[]) || [])
        .filter(i => Number(i.amount) > 0 && !i.parent_installment_id)
        .map(i => ({ amount: Number(i.amount), due_date: i.due_date || '', discount_amount: 0, discount_reason: '' }))

  // Legacy agreements stored discounts globally; fold them onto installments in order.
  const hasPerInstallment = installments.some(i => (i.discount_amount || 0) > 0)
  if (storedInstallments.length && !hasPerInstallment && discounts.length) {
    installments = installments.map((inst, idx) => {
      const legacy = discounts[idx]
      return legacy ? { ...inst, discount_amount: legacy.amount, discount_reason: legacy.reason } : inst
    })
    if (discounts.length > installments.length && installments.length) {
      const extra = discounts.slice(installments.length)
      const extraTotal = Math.round(extra.reduce((sum, d) => sum + d.amount, 0) * 100) / 100
      const extraReasons = extra.map(d => d.reason).filter(Boolean).join('; ')
      const last = installments[installments.length - 1]
      installments[installments.length - 1] = {
        ...last,
        discount_amount: Math.round(((last.discount_amount || 0) + extraTotal) * 100) / 100,
        discount_reason: [last.discount_reason, extraReasons].filter(Boolean).join('; '),
      }
    }
  }

  return {
    serviceName,
    baseFee,
    discounts,
    installments: installments.length ? installments : [{ amount: baseFee || 0, due_date: '', discount_amount: 0, discount_reason: '' }],
  }
}

export default function AgreementPage({ params }: AgreementPageProps) {
  const { id: caseId } = use(params)
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [serviceName, setServiceName] = useState('')
  const [baseFee, setBaseFee] = useState(0)
  const [installments, setInstallments] = useState<AgreementInstallmentInput[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [sending, setSending] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [docUrl, setDocUrl] = useState<string | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editorHtml, setEditorHtml] = useState('')
  const [editorLoading, setEditorLoading] = useState(false)
  const [editorSaving, setEditorSaving] = useState(false)

  const load = () => {
    getAgreementWorkspace(caseId).then(ws => {
      if ('error' in ws) {
        setError(ws.error || 'Agreement unavailable')
        setLoading(false)
        return
      }
      setWorkspace(ws)
      const init = initials(ws)
      setServiceName(init.serviceName)
      setBaseFee(init.baseFee)
      setInstallments(init.installments)
      setLoading(false)
      getAgreementDocumentUrl(caseId).then(r => { if ('url' in r) setDocUrl(r.url ?? null) })
    })
  }

  useEffect(load, [caseId])

  const agreement = workspace?.agreement as any
  const clientEmail = workspace?.client?.contact_email || ''
  const status = agreement?.status || 'not_generated'
  const signed = status === 'signed'
  const generated = !!agreement?.template_html
  const canSend = generated || !!agreement?.custom_document_path
  const printPath = agreement?.id ? `/print/agreement/${agreement.id}` : null
  const discountTotal = Math.round(installments.reduce((sum, i) => sum + (Number(i.discount_amount) || 0), 0) * 100) / 100
  const finalFee = Math.max(0, Math.round((baseFee - discountTotal) * 100) / 100)
  const grossTotal = Math.round(installments.reduce((sum, i) => sum + (Number(i.amount) || 0), 0) * 100) / 100
  const installmentsMismatch = installments.length > 0 && baseFee > 0 && Math.abs(grossTotal - baseFee) > 0.005

  const updateInstallment = (idx: number, patch: Partial<AgreementInstallmentInput>) => {
    setInstallments(rows => rows.map((r, i) => i === idx ? { ...r, ...patch } : r))
  }

  const generate = async () => {
    setError(null)
    setNotice(null)
    if (!serviceName.trim()) return setError('Enter a service first')
    if (installmentsMismatch) return setError(`Installments add up to ${grossTotal.toFixed(2)} PLN but the base fee is ${baseFee.toFixed(2)} PLN — adjust the amounts so they match`)
    setGenerating(true)
    const res = await generateCaseAgreement(caseId, { serviceName, baseFee, installments })
    setGenerating(false)
    if (res.error) setError(res.error)
    else {
      setNotice('Agreement generated. Open it in a new tab to review, then send or copy the signing link.')
      load()
    }
  }

  const copyLink = async () => {
    setError(null)
    const res = await getAgreementLink(caseId)
    if ('error' in res && res.error) return setError(res.error)
    if ('url' in res && res.url) {
      await navigator.clipboard.writeText(res.url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const send = async () => {
    setSending(true)
    setError(null)
    const res = await sendAgreementEmail(caseId)
    setSending(false)
    if (res.error) setError(res.error)
    else load()
  }

  const openTemplateEditor = async () => {
    if (!serviceName.trim()) return setError('Enter a service first')
    if (installmentsMismatch) return setError(`Installments add up to ${grossTotal.toFixed(2)} PLN but the base fee is ${baseFee.toFixed(2)} PLN — adjust the amounts so they match`)
    setEditorLoading(true)
    setError(null)
    const res = await getAgreementTemplate(serviceName)
    setEditorLoading(false)
    if ('error' in res && res.error) return setError(res.error)
    if ('template' in res) {
      setEditorHtml(res.template.html)
      setEditorOpen(true)
    }
  }

  const saveTemplate = async () => {
    setEditorSaving(true)
    setError(null)
    const res = await saveAgreementTemplate(serviceName, editorHtml)
    setEditorSaving(false)
    if (res.error) setError(res.error)
    else {
      setEditorOpen(false)
      setNotice('Template saved. It applies to agreements generated after this change.')
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen"><p>Loading…</p></div>
  }
  if (!workspace) {
    return <div className="flex items-center justify-center min-h-screen"><p>Agreement unavailable</p></div>
  }

  return (
    <div className="@container max-w-6xl mx-auto py-6 px-2 md:px-4">
      <div className="mb-6 print:hidden">
        <h1 className="text-lg font-semibold text-[hsl(var(--color-text-primary))]">Service agreement</h1>
        <p className="text-xs text-[hsl(var(--color-text-secondary))] mt-1">
          Generate the bilingual contract, open it in a full tab, send the acceptance link, and archive the signed PDF.
        </p>
      </div>

      <div className="grid grid-cols-1 @[1120px]:grid-cols-2 gap-5 items-start print:hidden">
        <div className="rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-4">
          <h2 className="text-sm font-semibold text-[hsl(var(--color-text-primary))] mb-3">Generation</h2>
          {error && <p className="text-sm text-red-400 mb-3">{error}</p>}
          {notice && <p className="text-sm text-green-400 mb-3">{notice}</p>}

          <label className="block text-xs font-medium text-[hsl(var(--color-text-secondary))] mb-1">Service</label>
          <input
            value={serviceName}
            onChange={e => {
              const next = e.target.value
              setServiceName(next)
              const svc = ((workspace.services as any[]) || []).find(s => sameName(s.name, next))
              if (!agreement?.template_html && svc?.gross_price && !baseFee) setBaseFee(Number(svc.gross_price))
            }}
            disabled={signed}
            placeholder="Type any service name…"
            className="w-full rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-bg))] px-3 py-2 text-sm text-[hsl(var(--color-text-primary))] outline-none mb-3"
          />

          <label className="block text-xs font-medium text-[hsl(var(--color-text-secondary))] mb-1">Base fee (gross PLN)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={baseFee || ''}
            onChange={e => setBaseFee(Number(e.target.value))}
            disabled={signed}
            className="w-full rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-bg))] px-3 py-2 text-sm text-[hsl(var(--color-text-primary))] outline-none mb-3"
          />

          <div className="rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-bg))] px-3 py-2.5 mb-4 flex items-center justify-between">
            <span className="text-xs font-medium text-[hsl(var(--color-text-secondary))]">Final fee after discounts</span>
            <span className="text-sm font-semibold text-[hsl(var(--color-text-primary))]">{finalFee.toFixed(2)} PLN</span>
          </div>
          {installmentsMismatch && (
            <p className="text-[11px] leading-snug text-red-500 -mt-2 mb-4">
              Installments add up to {grossTotal.toFixed(2)} PLN but the base fee is {baseFee.toFixed(2)} PLN ({grossTotal > baseFee ? 'too much' : 'missing'} {Math.abs(grossTotal - baseFee).toFixed(2)} PLN) — adjust the amounts so they match.
            </p>
          )}

          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-[hsl(var(--color-text-secondary))]">Installments</label>
            {!signed && (
              <button
                className="text-xs text-[hsl(var(--color-primary))] inline-flex items-center gap-1"
                onClick={() => setInstallments(rows => [...rows, { amount: 0, due_date: '' }])}
              >
                <Plus className="w-3 h-3" /> Add
              </button>
            )}
          </div>
          <div className="space-y-2 mb-4">
            {installments.map((inst, idx) => (
              <div key={idx} className="rounded-lg border border-[hsl(var(--color-border))] p-1.5 space-y-1.5">
              <div className="grid grid-cols-[minmax(0,1fr)_136px_32px] gap-2">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Amount"
                  value={inst.amount || ''}
                  disabled={signed}
                  onChange={e => updateInstallment(idx, { amount: Number(e.target.value) })}
                  className="min-w-0 w-full rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-bg))] px-2.5 py-2 text-sm text-[hsl(var(--color-text-primary))] outline-none"
                />
                <input
                  type="date"
                  value={inst.due_date || ''}
                  disabled={signed}
                  onChange={e => updateInstallment(idx, { due_date: e.target.value })}
                  className="min-w-0 w-full rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-bg))] px-2.5 py-2 text-sm text-[hsl(var(--color-text-primary))] outline-none"
                />
                {!signed ? (
                  <button
                    className="text-[hsl(var(--color-text-muted))] hover:text-red-400"
                    onClick={() => setInstallments(rows => rows.filter((_, i) => i !== idx))}
                    title="Remove installment"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                ) : <span />}
              </div>
              <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-2">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Discount (opt.)"
                  value={inst.discount_amount || ''}
                  disabled={signed}
                  onChange={e => updateInstallment(idx, { discount_amount: Number(e.target.value) })}
                  className="min-w-0 w-full rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-bg))] px-2.5 py-1.5 text-xs text-[hsl(var(--color-text-primary))] outline-none"
                />
                <input
                  placeholder="Discount reason"
                  value={inst.discount_reason || ''}
                  disabled={signed || !(inst.discount_amount || 0)}
                  onChange={e => updateInstallment(idx, { discount_reason: e.target.value })}
                  className="min-w-0 w-full rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-bg))] px-2.5 py-1.5 text-xs text-[hsl(var(--color-text-primary))] outline-none disabled:opacity-50"
                />
              </div>
              </div>
            ))}
          </div>

          {!signed && (
            <Button onClick={generate} disabled={generating || !serviceName.trim() || installmentsMismatch} className="w-full" size="sm">
              {generating ? 'Generating…' : generated ? 'Regenerate agreement' : 'Generate agreement'}
            </Button>
          )}
          <button
            onClick={openTemplateEditor}
            disabled={editorLoading || !serviceName.trim()}
            className="mt-3 text-xs text-[hsl(var(--color-text-secondary))] underline inline-flex items-center gap-1.5"
          >
            <FilePenLine className="w-3.5 h-3.5" />
            {editorLoading ? 'Loading template…' : 'Edit service template HTML'}
          </button>
        </div>

        <div className="rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-4">
          <h2 className="text-sm font-semibold text-[hsl(var(--color-text-primary))] mb-3">Delivery status</h2>
          {agreement?.custom_document_path && !generated && (
            <p className="text-xs text-amber-400 mb-3">This case uses a legacy custom agreement document.</p>
          )}

          {!canSend && (
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[hsl(var(--color-text-muted))] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-[hsl(var(--color-text-primary))]">Not generated yet</p>
                <p className="text-xs text-[hsl(var(--color-text-secondary))] mt-0.5">Generate the agreement before sending the client link.</p>
              </div>
            </div>
          )}

          {canSend && status === 'created' && (
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[hsl(var(--color-text-muted))] shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-[hsl(var(--color-text-primary))]">Ready to send</p>
                <p className="text-xs text-[hsl(var(--color-text-secondary))] mt-0.5">
                  Send the client a link where they can fill the blanks and accept this agreement{clientEmail ? ` (${clientEmail})` : ''}.
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <Button size="sm" onClick={send} disabled={sending || !clientEmail}>
                    <Send className="w-3.5 h-3.5 mr-1.5" />
                    {sending ? 'Sending…' : 'Send by email'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={copyLink}>
                    {copied ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Link2 className="w-3.5 h-3.5 mr-1.5" />}
                    {copied ? 'Copied' : 'Copy link'}
                  </Button>
                </div>
                {!clientEmail && <p className="text-[11px] text-[hsl(var(--color-text-muted))] mt-2">Client has no email — use Copy link and send it yourself.</p>}
              </div>
            </div>
          )}

          {(status === 'sent' || status === 'opened') && (
            <div className="flex items-start gap-3">
              <Eye className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-[hsl(var(--color-text-primary))]">{status === 'opened' ? 'Opened by client' : 'Sent — waiting for client'}</p>
                <div className="text-xs text-[hsl(var(--color-text-secondary))] mt-0.5 space-y-0.5">
                  {agreement?.sent_at && <p>Sent {new Date(agreement.sent_at).toLocaleString()}</p>}
                  {(agreement?.open_count ?? 0) > 0 && <p>Opened {agreement.open_count} {agreement.open_count === 1 ? 'time' : 'times'}{agreement?.last_opened_at ? ` — last ${new Date(agreement.last_opened_at).toLocaleString()}` : ''}</p>}
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <Button size="sm" variant="outline" onClick={send} disabled={sending}>
                    <Send className="w-3.5 h-3.5 mr-1.5" />
                    {sending ? 'Sending…' : 'Resend email'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={copyLink}>
                    {copied ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Link2 className="w-3.5 h-3.5 mr-1.5" />}
                    {copied ? 'Copied' : 'Copy link'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {signed && (
            <div className="flex items-start gap-3">
              <PenLine className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-[hsl(var(--color-text-primary))]">Accepted electronically</p>
                <div className="text-xs text-[hsl(var(--color-text-secondary))] mt-0.5 space-y-0.5">
                  <p>Accepted by {agreement?.signer_name} on {agreement?.signed_at ? new Date(agreement.signed_at).toLocaleString() : ''}</p>
                  {(agreement?.open_count ?? 0) > 0 && <p>Link was opened {agreement.open_count} {agreement.open_count === 1 ? 'time' : 'times'} before acceptance</p>}
                </div>
                <button
                  className="text-xs text-red-400 underline mt-3"
                  onClick={async () => {
                    if (!confirm('Reset the acceptance? The client will be able to accept again. This is logged.')) return
                    const res = await resetCaseAgreement(caseId)
                    if (res.error) setError(res.error)
                    else load()
                  }}
                >
                  Reset acceptance — allow re-signing
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {generated && printPath && (
        <div className="mt-6 rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-5 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[hsl(var(--color-text-primary))]">Generated agreement</h2>
              <p className="text-xs text-[hsl(var(--color-text-secondary))] mt-1">
                {signed ? 'Signed snapshot' : 'Current generated draft'} for <strong>{agreement.service_name}</strong> — open it full-width in a separate tab.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={`${printPath}?view=1`} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="outline">
                  <ExternalLink className="w-4 h-4 mr-2" />
                  View in new tab
                </Button>
              </a>
              <a href={printPath} target="_blank" rel="noopener noreferrer" onClick={() => logAgreementDownload(caseId)}>
                <Button size="sm" variant="outline">
                  <Printer className="w-4 h-4 mr-2" />
                  Print / save as PDF
                </Button>
              </a>
              {docUrl && signed && (
                <a href={docUrl} target="_blank" rel="noopener noreferrer">
                  <Button size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Open signed PDF
                  </Button>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {!generated && agreement?.custom_document_path && (
        <div className="mt-6 rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-5 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[hsl(var(--color-text-primary))]">Legacy agreement document</h2>
              <p className="text-xs text-[hsl(var(--color-text-secondary))] mt-1">This case still uses the uploaded custom PDF.</p>
            </div>
            {docUrl && (
              <a href={docUrl} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="outline">
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Open PDF
                </Button>
              </a>
            )}
          </div>
        </div>
      )}

      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 print:hidden">
          <div className="w-full max-w-5xl max-h-[90vh] rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-4 flex flex-col">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <h2 className="text-base font-semibold text-[hsl(var(--color-text-primary))]">Edit template HTML — {serviceName}</h2>
                <p className="text-xs text-[hsl(var(--color-text-secondary))] mt-1">
                  Placeholders: {'{{client_name}}'}, {'{{fee_breakdown_pl}}'}, {'{{installments_pl}}'}, {'{{purpose_of_residence}}'}, {'{{case_number}}'}, {'{{authority}}'}, {'{{selected_package}}'} and the matching English tokens.
                </p>
              </div>
              <button className="text-sm text-[hsl(var(--color-text-secondary))]" onClick={() => setEditorOpen(false)}>Close</button>
            </div>
            <textarea
              value={editorHtml}
              onChange={e => setEditorHtml(e.target.value)}
              className="flex-1 min-h-[55vh] rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-bg))] p-3 font-mono text-xs text-[hsl(var(--color-text-primary))] outline-none"
            />
            <div className="flex justify-end gap-2 mt-3">
              <Button variant="outline" size="sm" onClick={() => setEditorOpen(false)}>Cancel</Button>
              <Button size="sm" onClick={saveTemplate} disabled={editorSaving}>{editorSaving ? 'Saving…' : 'Save template'}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
