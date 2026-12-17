'use server'

/* eslint-disable @typescript-eslint/no-explicit-any */

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import {
  fetchSigningData,
  recordAgreementOpen as recordOpen,
  signAgreement,
  logAgreementToPresale,
} from '@/lib/agreements'
import { defaultTemplateForService, sanitizeAgreementTemplate, type AgreementDiscountInput, type AgreementInstallmentInput } from '@/lib/agreement-template'

const FROM_ADDRESS = 'Foreigners.pl <noreply@foreigners.pl>'

/** Public origin hosting the client-facing signing page. */
async function agreementBaseUrl() {
  return process.env.AGREEMENT_BASE_URL || 'https://foreigners.pl'
}

/** Get-or-create the agreement row for a case (authed staff side). */
async function ensureAgreement(supabase: Awaited<ReturnType<typeof createClient>>, caseId: string) {
  const { data: existing } = await supabase
    .from('case_agreements')
    .select('*')
    .eq('case_id', caseId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (existing) return existing
  const { data, error } = await supabase
    .from('case_agreements')
    .insert({ case_id: caseId })
    .select('*')
    .single()
  if (error) throw new Error('Failed to create agreement')
  return data
}

async function requireUser(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  return user
}

function cleanInstallments(input: AgreementInstallmentInput[]) {
  return (input || [])
    .slice(0, 20)
    .map(i => ({
      amount: Math.round(Number(i.amount) * 100) / 100,
      due_date: i.due_date || null,
      discount_amount: Math.round(Number(i.discount_amount || 0) * 100) / 100 || 0,
      discount_reason: (i.discount_reason || '').trim(),
    }))
    .filter(i => Number.isFinite(i.amount) && i.amount > 0)
}

function cleanDiscounts(input: AgreementDiscountInput[]) {
  return (input || [])
    .slice(0, 10)
    .map(d => ({
      amount: Math.round(Number(d.amount) * 100) / 100,
      reason: (d.reason || '').trim(),
    }))
    .filter(d => d.amount > 0 || d.reason)
}

/** Agreement-linked installments can be regenerated only while untouched by billing activity. */
async function agreementBillingSyncBlocker(
  supabase: Awaited<ReturnType<typeof createClient>>,
  agreementId: string
) {
  const { data: existing } = await supabase
    .from('installments')
    .select('id, paid')
    .eq('agreement_id', agreementId)
    .order('position', { ascending: true })
  const rows = existing || []
  const ids = rows.map((i: any) => i.id).filter(Boolean)
  if (!ids.length) return null
  if (rows.some((i: any) => i.paid)) {
    return 'Agreement installments already include a paid installment. Adjust billing manually before regenerating.'
  }

  const [invoiceRes, childRes] = await Promise.all([
    supabase.from('invoices').select('id, status, installment_id').in('installment_id', ids),
    supabase.from('installments').select('id').in('parent_installment_id', ids).limit(1),
  ])
  if ((invoiceRes.data || []).some((i: any) => i.status !== 'cancelled')) {
    return 'Agreement installments already have invoices. Cancel/remove those invoices or adjust billing manually before regenerating.'
  }
  if ((childRes.data || []).length) {
    return 'Agreement installments already have linked refund/payment rows. Adjust billing manually before regenerating.'
  }
  return null
}

/** Mirrors the generated agreement fee and schedule into the current Billing tab. */
async function syncAgreementBilling(
  supabase: Awaited<ReturnType<typeof createClient>>,
  input: {
    caseId: string
    agreementId: string
    totalFee: number
    installments: AgreementInstallmentInput[]
  }
) {
  const { error: totalError } = await supabase
    .from('cases')
    .update({ total_price: input.totalFee })
    .eq('id', input.caseId)
  if (totalError) throw new Error('Failed to update billing total: ' + totalError.message)

  const { data: existingData } = await supabase
    .from('installments')
    .select('id, position')
    .eq('agreement_id', input.agreementId)
    .order('position', { ascending: true })
  const existing = existingData || []

  // If the agreement form was prefilled from already-created manual billing rows,
  // adopt exact unpaid amount/date matches instead of duplicating them.
  const { data: unlinkedData } = await supabase
    .from('installments')
    .select('id, amount, due_date, paid, parent_installment_id, is_balance, agreement_id')
    .eq('case_id', input.caseId)
    .is('agreement_id', null)
  const adoptedIds = new Set<string>()
  const adoptable = (unlinkedData || []).filter((i: any) =>
    !i.paid && !i.parent_installment_id && !i.is_balance && Number(i.amount || 0) > 0
  )
  const findExactUnlinkedMatch = (inst: AgreementInstallmentInput) => {
    const instDue = inst.due_date || ''
    return adoptable.find((i: any) =>
      !adoptedIds.has(i.id) &&
      Math.abs(Number(i.amount) - Number(inst.amount)) < 0.005 &&
      String(i.due_date || '') === instDue
    )
  }

  // If the billing schedule was manually pre-created with the same number of
  // rows and none are invoiced yet, treat those rows as the draft schedule and
  // update them in-place even when the staff changed amounts/dates in the form.
  const adoptableIds = adoptable.map((i: any) => i.id)
  const { data: adoptableInvoices } = adoptableIds.length
    ? await supabase.from('invoices').select('installment_id, status').in('installment_id', adoptableIds)
    : { data: [] }
  const invoicedIds = new Set((adoptableInvoices || []).filter((i: any) => i.status !== 'cancelled').map((i: any) => i.installment_id))
  const positionalPool = (unlinkedData || [])
    .filter((i: any) => adoptable.some((a: any) => a.id === i.id) && !invoicedIds.has(i.id))
    .sort((a: any, b: any) => (a.position || 0) - (b.position || 0))
  const usePositionalAdoption = existing.length === 0 && positionalPool.length === input.installments.length

  for (let idx = 0; idx < input.installments.length; idx++) {
    const inst = input.installments[idx]
    const row = {
      amount: inst.amount,
      due_date: inst.due_date || null,
      position: idx + 1,
      name: inst.discount_amount ? `Installment ${idx + 1} (discount −${Number(inst.discount_amount).toFixed(2)} PLN: ${inst.discount_reason})` : `Installment ${idx + 1}`,
      agreement_id: input.agreementId,
    }
    const target = existing[idx] || findExactUnlinkedMatch(inst) || (usePositionalAdoption ? positionalPool[idx] : null)
    if (target) {
      adoptedIds.add(target.id)
      const { error } = await supabase
        .from('installments')
        .update(row)
        .eq('id', target.id)
      if (error) throw new Error('Failed to update billing installment: ' + error.message)
    } else {
      const { error } = await supabase
        .from('installments')
        .insert({
          ...row,
          case_id: input.caseId,
          automatic_invoice: false,
          is_down_payment: false,
        })
      if (error) throw new Error('Failed to create billing installment: ' + error.message)
    }
  }

  const extraIds = existing.slice(input.installments.length).map((i: any) => i.id)
  if (extraIds.length) {
    const { error } = await supabase.from('installments').delete().in('id', extraIds)
    if (error) throw new Error('Failed to remove replaced billing installments: ' + error.message)
  }
}

type AgreementTemplateService = { id?: string | null; name: string }

function normalizeServiceName(value: string) {
  return value.trim().replace(/\s+/g, ' ')
}

async function resolveTemplateService(supabase: Awaited<ReturnType<typeof createClient>>, input: string): Promise<AgreementTemplateService> {
  const serviceName = normalizeServiceName(input || '')
  if (serviceName.length < 2) throw new Error('Enter a service name')
  if (serviceName.length > 140) throw new Error('Service name is too long')

  const { data: services } = await supabase.from('services').select('id, name')
  const matched = (services || []).find((s: any) => normalizeServiceName(s.name || '').toLowerCase() === serviceName.toLowerCase())
  return matched ? { id: matched.id, name: matched.name } : { id: null, name: serviceName }
}

async function findTemplateForService(supabase: Awaited<ReturnType<typeof createClient>>, service: AgreementTemplateService) {
  if (service.id) {
    const { data } = await supabase
      .from('agreement_templates')
      .select('*')
      .eq('service_id', service.id)
      .eq('is_active', true)
      .maybeSingle()
    return data
  }

  const { data } = await supabase
    .from('agreement_templates')
    .select('*')
    .is('service_id', null)
    .eq('is_active', true)
    .limit(100)
  return (data || []).find((t: any) => (t.service_name || '').toLowerCase() === service.name.toLowerCase()) || null
}

async function ensureTemplateForService(supabase: Awaited<ReturnType<typeof createClient>>, service: AgreementTemplateService) {
  const existing = await findTemplateForService(supabase, service)
  if (existing) return existing

  const html = defaultTemplateForService(service.name)
  const { data, error } = await supabase
    .from('agreement_templates')
    .insert({
      service_id: service.id || null,
      service_name: service.name,
      name: `${service.name} service agreement`,
      html,
    })
    .select('*')
    .single()

  if (!error && data) return data

  // Concurrent generation can race the one-template-per-service indexes.
  const raced = await findTemplateForService(supabase, service)
  if (raced) return raced
  throw new Error('Failed to create agreement template')
}

/** Everything the staff agreement workspace needs. */
export async function getAgreementWorkspace(caseId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' as const }

  const [agreementRes, caseRes, servicesRes, caseServicesRes, installmentsRes, clientRes] = await Promise.all([
    supabase.from('case_agreements').select('*').eq('case_id', caseId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('cases').select('id, case_code, client_id, created_at, custom_service_name, total_price').eq('id', caseId).single(),
    supabase.from('services').select('id, name, gross_price, migrated').eq('migrated', true).order('name'),
    supabase.from('case_services').select('id, service_id, custom_price, services(id, name, gross_price, migrated)').eq('case_id', caseId),
    supabase.from('installments').select('id, amount, due_date, position, paid, parent_installment_id, is_balance').eq('case_id', caseId).order('position'),
    supabase.from('cases').select('client_id').eq('id', caseId).single(),
  ])

  let client = null
  const clientId = caseRes.data?.client_id || clientRes.data?.client_id
  if (clientId) {
    const { data } = await supabase
      .from('clients')
      .select('first_name, last_name, contact_email, trc_case_number, billing_address')
      .eq('id', clientId)
      .maybeSingle()
    client = data
  }

  return {
    agreement: agreementRes.data,
    case: caseRes.data,
    client,
    services: servicesRes.data || [],
    caseServices: caseServicesRes.data || [],
    installments: installmentsRes.data || [],
  }
}

/** Generates or regenerates the case agreement from the service template. */
export async function generateCaseAgreement(
  caseId: string,
  input: {
    serviceName: string
    baseFee: number
    discounts?: AgreementDiscountInput[]
    installments: AgreementInstallmentInput[]
  }
) {
  const supabase = await createClient()
  let user
  try {
    user = await requireUser(supabase)
  } catch {
    return { error: 'Not authenticated' as const }
  }

  let service: AgreementTemplateService
  try {
    service = await resolveTemplateService(supabase, input.serviceName)
  } catch (e: any) {
    return { error: e.message || 'Enter a service name' }
  }

  const baseFee = Math.round(Number(input.baseFee) * 100) / 100
  if (!Number.isFinite(baseFee) || baseFee <= 0) return { error: 'Enter a valid base fee' }
  const grossInstallments = cleanInstallments(input.installments || [])
  if (grossInstallments.some(i => (i.discount_amount || 0) < 0)) return { error: 'Discounts cannot be negative' }
  if (grossInstallments.some(i => (i.discount_amount || 0) > 0 && !i.discount_reason)) return { error: 'Every discount needs a reason' }
  if (grossInstallments.some(i => (i.discount_amount || 0) >= i.amount)) return { error: 'An installment discount cannot consume the whole installment' }
  if (grossInstallments.length) {
    const grossTotal = Math.round(grossInstallments.reduce((sum, i) => sum + i.amount, 0) * 100) / 100
    if (Math.abs(grossTotal - baseFee) > 0.005) {
      return { error: `Installments add up to ${grossTotal.toFixed(2)} PLN but the base fee is ${baseFee.toFixed(2)} PLN. Adjust the amounts so they match before generating.` }
    }
  }
  // Discounts are installment-specific: the contract breakdown derives from them,
  // and both the agreement schedule and billing rows carry the net amounts.
  const discounts: AgreementDiscountInput[] = grossInstallments
    .filter(i => (i.discount_amount || 0) > 0)
    .map(i => ({ amount: i.discount_amount!, reason: i.discount_reason! }))
  const discountTotal = Math.round(discounts.reduce((sum, d) => sum + d.amount, 0) * 100) / 100
  if (discountTotal > baseFee) return { error: 'Discounts cannot exceed the base fee' }
  const totalFee = Math.round((baseFee - discountTotal) * 100) / 100
  const installments = grossInstallments.map(i => ({
    amount: Math.round((i.amount - (i.discount_amount || 0)) * 100) / 100,
    due_date: i.due_date,
    gross_amount: i.amount,
    discount_amount: i.discount_amount || null,
    discount_reason: i.discount_reason || null,
  }))

  try {
    const template = await ensureTemplateForService(supabase, service)
    const row = await ensureAgreement(supabase, caseId)
    if (row.status === 'signed') return { error: 'Signed agreements cannot be regenerated. Reset the signature first.' }

    const billingBlocker = await agreementBillingSyncBlocker(supabase, row.id)
    if (billingBlocker) return { error: billingBlocker }

    const { error } = await supabase
      .from('case_agreements')
      .update({
        template_id: template.id,
        template_html: template.html,
        service_id: service.id,
        service_name: service.name,
        base_fee: baseFee,
        discounts,
        total_fee: totalFee,
        installments,
        generated_at: new Date().toISOString(),
        generated_by: user.id,
        signed_rendered_html: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', row.id)
    if (error) return { error: error.message }

    try {
      await syncAgreementBilling(supabase, {
        caseId,
        agreementId: row.id,
        totalFee,
        installments,
      })
    } catch (billingError: any) {
      return { error: `Agreement generated, but billing sync failed: ${billingError.message || 'unknown error'}` }
    }

    await logAgreementToPresale(
      supabase,
      caseId,
      `Service agreement generated for ${service.name} — final fee ${totalFee.toFixed(2)} PLN${discounts.length ? ` after ${discounts.length} discount${discounts.length === 1 ? '' : 's'}` : ''}${installments.length ? `, ${installments.length} installment${installments.length === 1 ? '' : 's'}` : ''}; billing total and installment schedule synced`
    )
    revalidatePath(`/cases/${caseId}`)
    revalidatePath(`/cases/${caseId}/agreement`)
    revalidatePath(`/cases/${caseId}/billing`)
    return { success: true }
  } catch (e: any) {
    return { error: e.message || 'Failed to generate agreement' }
  }
}

/** Loads the editable template for a service name, seeding the default when needed. */
export async function getAgreementTemplate(serviceName: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' as const }

  try {
    const service = await resolveTemplateService(supabase, serviceName)
    const template = await ensureTemplateForService(supabase, service)
    return { template }
  } catch (e: any) {
    return { error: e.message || 'Failed to load template' }
  }
}

/** Saves the staff-edited HTML template. Already generated agreements keep their snapshot. */
export async function saveAgreementTemplate(serviceName: string, html: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' as const }
  if (!html || html.trim().length < 100) return { error: 'Template HTML is too short' }

  let service: AgreementTemplateService
  try {
    service = await resolveTemplateService(supabase, serviceName)
  } catch (e: any) {
    return { error: e.message || 'Enter a service name' }
  }
  const clean = sanitizeAgreementTemplate(html)

  try {
    const existing = await ensureTemplateForService(supabase, service)
    const { error } = await supabase
      .from('agreement_templates')
      .update({ html: clean, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
    if (error) return { error: error.message }
    return { success: true }
  } catch (e: any) {
    return { error: e.message || 'Failed to save template' }
  }
}

/** Status of the agreement for the staff panel. */
export async function getCaseAgreementStatus(caseId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' as const }

  const { data: row } = await supabase
    .from('case_agreements')
    .select('*')
    .eq('case_id', caseId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return { agreement: row }
}

/** Returns the public signing link, creating the agreement row if needed. */
export async function getAgreementLink(caseId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' as const }

  const row = await ensureAgreement(supabase, caseId)
  if (!row.template_html && !row.custom_document_path) return { error: 'Generate the agreement before copying the link' }
  return { url: `${await agreementBaseUrl()}/sign/${row.token}` }
}

/** Emails the signing link to the client via Resend. */
export async function sendAgreementEmail(caseId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' as const }

  const row = await ensureAgreement(supabase, caseId)
  if (row.status === 'signed') return { error: 'Agreement already signed' }
  if (!row.template_html && !row.custom_document_path) return { error: 'Generate the agreement before sending it' }

  const { data: caseRow } = await supabase
    .from('cases')
    .select('client_id, custom_service_name, case_services!fk_case_services_case(services(name))')
    .eq('id', caseId)
    .single()
  if (!caseRow?.client_id) return { error: 'Case has no client' }

  const { data: client } = await supabase
    .from('clients')
    .select('first_name, last_name, contact_email')
    .eq('id', caseRow.client_id)
    .single()

  const email = client?.contact_email
  if (!email) return { error: 'Client has no email address' }

  const clientName = [client?.first_name, client?.last_name].filter(Boolean).join(' ') || 'there'
  const serviceName = row.service_name
    || (caseRow.case_services as { services?: { name?: string } }[] | null)?.[0]?.services?.name
    || caseRow.custom_service_name
    || 'your service'

  const url = `${await agreementBaseUrl()}/sign/${row.token}`

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return { error: 'Email is not configured' }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: FROM_ADDRESS,
      to: email,
      subject: 'Your Foreigners.pl service agreement',
      html: `
        <div style="font-family: -apple-system, Segoe UI, Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px;">
          <h2 style="margin: 0 0 16px;">Foreigners.pl</h2>
          <p>Hi ${clientName},</p>
          <p>Please review and accept your service agreement for <strong>${serviceName}</strong>.</p>
          <p style="margin: 24px 0;">
            <a href="${url}" style="background: #4f7cff; color: #fff; padding: 12px 20px; border-radius: 8px; text-decoration: none; display: inline-block;">Review and accept</a>
          </p>
          <p style="color: #666; font-size: 13px;">Or open this link:<br><a href="${url}" style="color: #4f7cff;">${url}</a></p>
          <p style="color: #666; font-size: 13px; margin-top: 32px;">— Foreigners.pl</p>
        </div>
      `,
    }),
  })

  if (!res.ok) {
    const text = await res.text()
    console.error('Resend error:', text)
    return { error: 'Failed to send email' }
  }

  await supabase
    .from('case_agreements')
    .update({ status: 'sent', sent_at: new Date().toISOString(), sent_by: user.id, updated_at: new Date().toISOString() })
    .eq('id', row.id)

  await logAgreementToPresale(supabase, caseId, `Service agreement sent to ${email}`)
  revalidatePath(`/cases/${caseId}`)
  return { success: true, email }
}

// ============================================================
// Public (signing link) side — scoped by the unguessable token.
// ============================================================

export async function getSigningPageData(token: string) {
  return fetchSigningData(token)
}

export async function recordAgreementOpen(token: string) {
  return recordOpen(token)
}

export async function submitAgreementSignature(
  token: string,
  fields: {
    name: string
    email: string
    pesel?: string
    idNumber?: string
    birthDate?: string
    nationality?: string
    address?: string
    purposeOfResidence?: string
    city?: string
    caseNumber?: string
    authority?: string
    selectedPackage?: string
    signatureData?: string
  }
) {
  const h = await headers()
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || null
  const ua = h.get('user-agent') || null
  return signAgreement(token, fields, { ip, userAgent: ua })
}

/** Staff: signed URL for the case's agreement document (signed copy if available, else custom doc). */
export async function getAgreementDocumentUrl(caseId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' as const }

  const { data: row } = await supabase
    .from('case_agreements')
    .select('custom_document_path, signed_document_path, status')
    .eq('case_id', caseId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  const path = row?.signed_document_path || row?.custom_document_path
  if (!path) return { url: null }

  const { data } = await supabase.storage.from('case_attachments').createSignedUrl(path, 3600)
  return { url: data?.signedUrl ?? null }
}

/** Staff: clears acceptance so the agreement can be signed again (wrong signer, updated terms). */
export async function resetCaseAgreement(caseId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' as const }

  const { data: row } = await supabase
    .from('case_agreements')
    .select('id, status, sent_at, signer_name')
    .eq('case_id', caseId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (!row) return { error: 'No agreement on this case' }
  if (row.status !== 'signed') return { error: 'Agreement is not signed' }

  const { error } = await supabase
    .from('case_agreements')
    .update({
      status: row.sent_at ? 'sent' : 'created',
      signed_at: null,
      signer_name: null,
      signer_email: null,
      signer_pesel: null,
      signer_id_number: null,
      signer_ip: null,
      signer_user_agent: null,
      signature_data: null,
      signed_document_path: null,
      signed_rendered_html: null,
      client_birth_date: null,
      client_nationality: null,
      client_address: null,
      purpose_of_residence: null,
      case_number: null,
      authority: null,
      selected_package: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', row.id)
  if (error) return { error: 'Failed to reset agreement' }

  await logAgreementToPresale(supabase, caseId, `Agreement acceptance reset by staff (was signed by ${row.signer_name || 'unknown'})`)
  revalidatePath(`/cases/${caseId}`)
  return { success: true }
}
