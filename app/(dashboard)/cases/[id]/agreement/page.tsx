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
import { AgreementHtmlDocument } from '@/components/AgreementHtmlDocument'
import { defaultTemplateForService, renderAgreementHtml, type AgreementInstallmentInput } from '@/lib/agreement-template'
import { Check, Clock, Eye, FilePenLine, Link2, PenLine, Plus, Printer, Send, Trash2 } from 'lucide-react'

interface AgreementPageProps {
  params: Promise<{ id: string }>
}

type Workspace = Exclude<Awaited<ReturnType<typeof getAgreementWorkspace>>, { error: string }>

function asInstallments(value: unknown): AgreementInstallmentInput[] {
  if (!Array.isArray(value)) return []
  return value
    .map((v: any) => ({ amount: Number(v.amount), due_date: v.due_date || '' }))
    .filter(v => Number.isFinite(v.amount) && v.amount > 0)
}

function initials(ws: Workspace) {
  const agreement = ws.agreement as any
  const migratedCaseService = (ws.caseServices as any[] || []).find(cs => cs.services?.migrated) || (ws.caseServices as any[] || [])[0]
  const fallbackService = (ws.services as any[] || [])[0]
  const serviceId = agreement?.service_id || migratedCaseService?.service_id || fallbackService?.id || ''
  const service = (ws.services as any[] || []).find(s => s.id === serviceId)
  const totalFee = agreement?.total_fee != null
    ? Number(agreement.total_fee)
    : Number(ws.case?.total_price ?? migratedCaseService?.custom_price ?? migratedCaseService?.services?.gross_price ?? service?.gross_price ?? 0)

  const storedInstallments = asInstallments(agreement?.installments)
  const installments = storedInstallments.length
    ? storedInstallments
    : ((ws.installments as any[]) || [])
        .filter(i => Number(i.amount) > 0 && !i.parent_installment_id)
        .map(i => ({ amount: Number(i.amount), due_date: i.due_date || '' }))

  return {
    serviceId,
    totalFee,
    installments: installments.length ? installments : [{ amount: totalFee || 0, due_date: '' }],
  }
}

export default function AgreementPage({ params }: AgreementPageProps) {
  const { id: caseId } = use(params)
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [serviceId, setServiceId] = useState('')
  const [totalFee, setTotalFee] = useState(0)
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
      setServiceId(init.serviceId)
      setTotalFee(init.totalFee)
      setInstallments(init.installments)
      setLoading(false)
      getAgreementDocumentUrl(caseId).then(r => { if ('url' in r) setDocUrl(r.url ?? null) })
    })
  }

  useEffect(load, [caseId])

  const agreement = workspace?.agreement as any
  const selectedService = ((workspace?.services as any[]) || []).find(s => s.id === serviceId)
  const clientEmail = workspace?.client?.contact_email || ''
  const status = agreement?.status || 'not_generated'
  const signed = status === 'signed'
  const generated = !!agreement?.template_html
  const canSend = generated || !!agreement?.custom_document_path

  const previewTemplate = agreement?.template_html || defaultTemplateForService(selectedService?.name)
  const previewHtml = renderAgreementHtml(previewTemplate, {
    serviceName: selectedService?.name || agreement?.service_name,
    totalFee,
    installments,
    clientName: signed ? agreement?.signer_name : null,
    clientBirthDate: signed ? agreement?.client_birth_date : null,
    clientNationality: signed ? agreement?.client_nationality : null,
    clientAddress: signed ? agreement?.client_address : null,
    clientEmail: signed ? agreement?.signer_email : null,
    purposeOfResidence: signed ? agreement?.purpose_of_residence : null,
    caseNumber: signed ? agreement?.case_number : null,
    authority: signed ? agreement?.authority : null,
    selectedPackage: signed ? agreement?.selected_package : null,
    signedAt: signed ? agreement?.signed_at : null,
  })

  const updateInstallment = (idx: number, patch: Partial<AgreementInstallmentInput>) => {
    setInstallments(rows => rows.map((r, i) => i === idx ? { ...r, ...patch } : r))
  }

  const generate = async () => {
    setError(null)
    setNotice(null)
    if (!serviceId) return setError('Choose a service first')
    setGenerating(true)
    const res = await generateCaseAgreement(caseId, { serviceId, totalFee, installments })
    setGenerating(false)
    if (res.error) setError(res.error)
    else {
      setNotice('Agreement generated. Review it below, then send or copy the signing link.')
      load()
    }
  }

  const copyLink = async () => {
    setError(null)
    const res = await getAgreementLink(caseId)
    if ('error' in res && res.error) return setError(res.error)
    if ('url' in res) {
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
    if (!serviceId) return setError('Choose a service first')
    setEditorLoading(true)
    setError(null)
    const res = await getAgreementTemplate(serviceId)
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
    const res = await saveAgreementTemplate(serviceId, editorHtml)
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
    <div className="max-w-6xl mx-auto py-8 px-4 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 print:hidden">
        <div>
          <h1 className="text-lg font-semibold text-[hsl(var(--color-text-primary))]">Service agreement</h1>
          <p className="text-xs text-[hsl(var(--color-text-secondary))] mt-1">
            Generate the bilingual contract, send the acceptance link, and archive the signed PDF.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {docUrl && (
            <a href={docUrl} target="_blank" rel="noopener noreferrer">
              <Button size="sm">Open signed PDF</Button>
            </a>
          )}
          {agreement?.id && (
            <a href={`/print/agreement/${agreement.id}`} target="_blank" rel="noopener noreferrer" onClick={() => logAgreementDownload(caseId)}>
              <Button size="sm" variant="outline">
                <Printer className="w-4 h-4 mr-2" />
                Print / Save as PDF
              </Button>
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-6 items-start">
        <div className="space-y-4 print:hidden">
          <div className="rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-4">
            <h2 className="text-sm font-semibold text-[hsl(var(--color-text-primary))] mb-3">Generation</h2>
            {error && <p className="text-sm text-red-400 mb-3">{error}</p>}
            {notice && <p className="text-sm text-green-400 mb-3">{notice}</p>}

            <label className="block text-xs font-medium text-[hsl(var(--color-text-secondary))] mb-1">Service</label>
            <select
              value={serviceId}
              onChange={e => {
                const next = e.target.value
                setServiceId(next)
                const svc = ((workspace.services as any[]) || []).find(s => s.id === next)
                if (!agreement?.template_html && svc?.gross_price) setTotalFee(Number(svc.gross_price))
              }}
              disabled={signed}
              className="w-full rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-bg))] px-3 py-2 text-sm text-[hsl(var(--color-text-primary))] outline-none mb-3"
            >
              <option value="">Choose service…</option>
              {((workspace.services as any[]) || []).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>

            <label className="block text-xs font-medium text-[hsl(var(--color-text-secondary))] mb-1">Total fee (gross PLN)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={totalFee || ''}
              onChange={e => setTotalFee(Number(e.target.value))}
              disabled={signed}
              className="w-full rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-bg))] px-3 py-2 text-sm text-[hsl(var(--color-text-primary))] outline-none mb-3"
            />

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
                <div key={idx} className="grid grid-cols-[1fr_128px_28px] gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Amount"
                    value={inst.amount || ''}
                    disabled={signed}
                    onChange={e => updateInstallment(idx, { amount: Number(e.target.value) })}
                    className="rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-bg))] px-2.5 py-2 text-sm text-[hsl(var(--color-text-primary))] outline-none"
                  />
                  <input
                    type="date"
                    value={inst.due_date || ''}
                    disabled={signed}
                    onChange={e => updateInstallment(idx, { due_date: e.target.value })}
                    className="rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-bg))] px-2.5 py-2 text-sm text-[hsl(var(--color-text-primary))] outline-none"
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
              ))}
            </div>

            {!signed && (
              <Button onClick={generate} disabled={generating || !serviceId} className="w-full" size="sm">
                {generating ? 'Generating…' : generated ? 'Regenerate agreement' : 'Generate agreement'}
              </Button>
            )}
            <button
              onClick={openTemplateEditor}
              disabled={editorLoading || !serviceId}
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

        <div className="min-w-0">
          {generated || !agreement?.custom_document_path ? (
            <AgreementHtmlDocument
              html={agreement?.signed_rendered_html || previewHtml}
              showAcceptance={signed}
              acceptance={signed ? {
                signerName: agreement?.signer_name,
                signerEmail: agreement?.signer_email,
                birthDate: agreement?.client_birth_date,
                nationality: agreement?.client_nationality,
                address: agreement?.client_address,
                signedAt: agreement?.signed_at,
                ip: agreement?.signer_ip,
                userAgent: agreement?.signer_user_agent,
              } : null}
            />
          ) : (
            <div className="rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-8 text-center">
              <p className="text-sm text-[hsl(var(--color-text-secondary))]">This case uses a legacy custom PDF. Open the document PDF above to review it.</p>
            </div>
          )}
        </div>
      </div>

      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 print:hidden">
          <div className="w-full max-w-5xl max-h-[90vh] rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-4 flex flex-col">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <h2 className="text-base font-semibold text-[hsl(var(--color-text-primary))]">Edit template HTML — {selectedService?.name}</h2>
                <p className="text-xs text-[hsl(var(--color-text-secondary))] mt-1">
                  Placeholders: {'{{client_name}}'}, {'{{total_fee_pl}}'}, {'{{installments_pl}}'}, {'{{purpose_of_residence}}'}, {'{{case_number}}'}, {'{{authority}}'}, {'{{selected_package}}'} and the matching English tokens.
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
