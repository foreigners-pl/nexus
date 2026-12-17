/* eslint-disable @typescript-eslint/no-explicit-any */
import { createAdminClient } from '@/lib/supabase/admin'
import { PDFDocument, rgb } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import { DEJAVU_SANS_BASE64 } from '@/lib/pdf-font'
import { renderAgreementHtml, type AgreementDiscountInput, type AgreementInstallmentInput } from '@/lib/agreement-template'
import { buildAgreementPdf } from '@/lib/agreement-pdf'

type AdminClient = ReturnType<typeof createAdminClient>

export interface AgreementClientFields {
  name: string
  email?: string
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

export async function logAgreementToPresale(supabase: AdminClient | any, caseId: string, body: string) {
  const { data: step } = await supabase
    .from('case_steps')
    .select('id')
    .eq('case_id', caseId)
    .eq('step_type', 'presale')
    .maybeSingle()
  await supabase.from('case_entries').insert({
    case_id: caseId,
    step_id: step?.id ?? null,
    kind: 'note',
    body,
  })
}

function parseInstallments(value: unknown): AgreementInstallmentInput[] {
  if (!Array.isArray(value)) return []
  return value
    .map((v: any) => ({ amount: Number(v.amount), due_date: v.due_date || null }))
    .filter(v => Number.isFinite(v.amount) && v.amount > 0)
}

function parseDiscounts(value: unknown): AgreementDiscountInput[] {
  if (!Array.isArray(value)) return []
  return value
    .map((v: any) => ({ amount: Number(v.amount), reason: String(v.reason || '').trim() }))
    .filter(v => Number.isFinite(v.amount) && v.amount > 0 && v.reason)
}

export function renderStoredAgreement(agreement: any, overrides: Partial<AgreementClientFields> = {}) {
  if (!agreement?.template_html) return null
  return renderAgreementHtml(agreement.template_html, {
    serviceName: agreement.service_name,
    totalFee: agreement.total_fee == null ? null : Number(agreement.total_fee),
    baseFee: agreement.base_fee == null ? null : Number(agreement.base_fee),
    discounts: parseDiscounts(agreement.discounts),
    installments: parseInstallments(agreement.installments),
    clientName: overrides.name ?? agreement.signer_name,
    clientBirthDate: overrides.birthDate ?? agreement.client_birth_date,
    clientNationality: overrides.nationality ?? agreement.client_nationality,
    clientAddress: overrides.address ?? agreement.client_address,
    clientEmail: overrides.email ?? agreement.signer_email,
    purposeOfResidence: overrides.purposeOfResidence ?? agreement.purpose_of_residence,
    city: overrides.city ?? agreement.city,
    caseNumber: overrides.caseNumber ?? agreement.case_number,
    authority: overrides.authority ?? agreement.authority,
    selectedPackage: overrides.selectedPackage ?? agreement.selected_package,
    signedAt: agreement.signed_at,
  })
}

/** Data for the public signing page. */
export async function fetchSigningData(token: string) {
  const admin = createAdminClient()

  const { data: agreement } = await admin
    .from('case_agreements')
    .select('*')
    .eq('token', token)
    .maybeSingle()
  if (!agreement) return null

  const { data: caseRow } = await admin
    .from('cases')
    .select('id, client_id, created_at, custom_service_name, total_price')
    .eq('id', agreement.case_id)
    .single()
  if (!caseRow) return null

  const [clientRes, serviceRes, companyRes] = await Promise.all([
    caseRow.client_id
      ? admin.from('clients').select('first_name, last_name, contact_email, trc_case_number, billing_address, country_of_origin').eq('id', caseRow.client_id).single()
      : Promise.resolve({ data: null }),
    admin.from('case_services').select('service_id').eq('case_id', caseRow.id).limit(1).maybeSingle(),
    admin.from('company_settings').select('*').limit(1).maybeSingle(),
  ])

  const client = clientRes.data as any
  const clientName = client
    ? ([client.first_name, client.last_name].filter(Boolean).join(' ') || client.contact_email || '')
    : ''

  let nationality = ''
  if (client?.country_of_origin) {
    const { data: country } = await admin.from('countries').select('country').eq('id', client.country_of_origin).maybeSingle()
    nationality = country?.country || ''
  }

  let serviceName = agreement.service_name || caseRow.custom_service_name as string | null
  let totalPrice = agreement.total_fee == null ? caseRow.total_price as number | null : Number(agreement.total_fee)
  let steps: string[] = []

  const serviceId = agreement.service_id || serviceRes.data?.service_id
  if (serviceId) {
    const [{ data: service }, { data: serviceSteps }] = await Promise.all([
      admin.from('services').select('name, gross_price').eq('id', serviceId).single(),
      admin.from('service_steps').select('name').eq('service_id', serviceId).order('position'),
    ])
    if (service) {
      serviceName = agreement.service_name || service.name
      totalPrice = agreement.total_fee == null ? (service.gross_price ?? totalPrice) : totalPrice
    }
    steps = (serviceSteps || []).map(s => s.name)
  }

  const docPath =
    agreement.status === 'signed' && agreement.signed_document_path
      ? agreement.signed_document_path
      : agreement.custom_document_path
  let customDocumentUrl: string | null = null
  if (docPath) {
    const { data: signedUrl } = await admin.storage
      .from('case_attachments')
      .createSignedUrl(docPath, 3600)
    customDocumentUrl = signedUrl?.signedUrl ?? null
  }

  const prefill = {
    birthDate: agreement.client_birth_date || '',
    nationality: agreement.client_nationality || nationality,
    address: agreement.client_address || client?.billing_address || '',
    purposeOfResidence: agreement.purpose_of_residence || '',
    city: agreement.city || '',
    caseNumber: agreement.case_number || client?.trc_case_number || '',
    authority: agreement.authority || '',
    selectedPackage: agreement.selected_package || agreement.service_name || serviceName || '',
  }

  return {
    status: agreement.status as string,
    clientName,
    clientEmail: client?.contact_email || '',
    serviceName,
    totalPrice,
    steps,
    customDocumentUrl,
    templateHtml: agreement.template_html || null,
    renderedHtml: agreement.status === 'signed' && agreement.signed_rendered_html
      ? agreement.signed_rendered_html
      : renderStoredAgreement(agreement, {
          name: clientName,
          email: client?.contact_email || '',
          birthDate: prefill.birthDate,
          nationality: prefill.nationality,
          address: prefill.address,
          purposeOfResidence: prefill.purposeOfResidence,
          city: prefill.city,
          caseNumber: prefill.caseNumber,
          authority: prefill.authority,
          selectedPackage: prefill.selectedPackage,
        }),
    generation: {
      serviceName: agreement.service_name || serviceName,
      totalFee: agreement.total_fee == null ? totalPrice : Number(agreement.total_fee),
      baseFee: agreement.base_fee == null ? (agreement.total_fee == null ? totalPrice : Number(agreement.total_fee)) : Number(agreement.base_fee),
      discounts: parseDiscounts(agreement.discounts),
      installments: parseInstallments(agreement.installments),
    },
    prefill,
    date: caseRow.created_at ? new Date(caseRow.created_at).toLocaleDateString('en-GB') : null,
    company: (companyRes.data as Record<string, string | null> | null) || {},
    signed: agreement.status === 'signed'
      ? {
          name: agreement.signer_name,
          email: agreement.signer_email,
          pesel: agreement.signer_pesel,
          idNumber: agreement.signer_id_number,
          birthDate: agreement.client_birth_date,
          nationality: agreement.client_nationality,
          address: agreement.client_address,
          city: agreement.city,
          signedAt: agreement.signed_at,
          ip: agreement.signer_ip,
          userAgent: agreement.signer_user_agent,
          signatureData: agreement.signature_data,
        }
      : null,
  }
}

/** Records a link open. */
export async function recordAgreementOpen(token: string) {
  const admin = createAdminClient()

  const { data: agreement } = await admin
    .from('case_agreements')
    .select('id, case_id, status, open_count')
    .eq('token', token)
    .maybeSingle()
  if (!agreement || agreement.status === 'signed') return { success: true }

  const firstOpen = (agreement.open_count || 0) === 0
  await Promise.all([
    admin.from('agreement_opens').insert({ agreement_id: agreement.id }),
    admin
      .from('case_agreements')
      .update({
        open_count: (agreement.open_count || 0) + 1,
        last_opened_at: new Date().toISOString(),
        status: 'opened',
        updated_at: new Date().toISOString(),
      })
      .eq('id', agreement.id),
  ])

  if (firstOpen) {
    await logAgreementToPresale(admin, agreement.case_id, 'Service agreement opened by client')
  }
  return { success: true }
}

/** Stores client acceptance and marks the agreement signed. */
export async function signAgreement(
  token: string,
  fields: AgreementClientFields,
  meta: { ip?: string | null; userAgent?: string | null } = {}
) {
  const admin = createAdminClient()

  const { data: agreement } = await admin
    .from('case_agreements')
    .select('*')
    .eq('token', token)
    .maybeSingle()
  if (!agreement) return { error: 'Agreement not found' }
  if (agreement.status === 'signed') return { error: 'Agreement already signed' }

  const name = fields.name?.trim()
  if (!name) return { error: 'Name is required' }
  if (!fields.signatureData?.startsWith('data:image/')) return { error: 'Signature is required' }

  const generated = !!agreement.template_html
  if (generated) {
    const tpl = agreement.template_html || ''
    const uses = (f: string) => new RegExp(`{{\s*${f}\s*}}`, 'i').test(tpl)
    const required: [string, string | undefined][] = [
      ['Email', fields.email],
      ['Date of birth', fields.birthDate],
      ['Nationality', fields.nationality],
      ['Address', fields.address],
    ]
    if (uses('purpose_of_residence')) required.push(['Purpose', fields.purposeOfResidence])
    if (uses('selected_package')) required.push(['Selected package', fields.selectedPackage])
    const missing = required.find(([, v]) => !v?.trim())
    if (missing) return { error: `${missing[0]} is required` }
  }

  const signedAt = new Date().toISOString()
  const signedHtml = generated
    ? renderAgreementHtml(agreement.template_html, {
        serviceName: agreement.service_name,
        totalFee: agreement.total_fee == null ? null : Number(agreement.total_fee),
        baseFee: agreement.base_fee == null ? null : Number(agreement.base_fee),
        discounts: parseDiscounts(agreement.discounts),
        installments: parseInstallments(agreement.installments),
        clientName: name,
        clientBirthDate: fields.birthDate,
        clientNationality: fields.nationality,
        clientAddress: fields.address,
        clientEmail: fields.email,
        purposeOfResidence: fields.purposeOfResidence,
        city: fields.city,
        caseNumber: fields.caseNumber,
        authority: fields.authority,
        selectedPackage: fields.selectedPackage,
        signedAt,
      })
    : null

  const { error } = await admin
    .from('case_agreements')
    .update({
      status: 'signed',
      signed_at: signedAt,
      signer_name: name,
      signer_email: fields.email?.trim() || null,
      signer_pesel: fields.pesel?.trim() || null,
      signer_id_number: fields.idNumber?.trim() || null,
      signer_ip: meta.ip || null,
      signer_user_agent: meta.userAgent || null,
      signature_data: fields.signatureData || null,
      client_birth_date: fields.birthDate || null,
      client_nationality: fields.nationality?.trim() || null,
      client_address: fields.address?.trim() || null,
      purpose_of_residence: fields.purposeOfResidence?.trim() || null,
      city: fields.city?.trim() || null,
      case_number: fields.caseNumber?.trim() || null,
      authority: fields.authority?.trim() || null,
      selected_package: fields.selectedPackage?.trim() || null,
      signed_rendered_html: signedHtml,
      updated_at: new Date().toISOString(),
    })
    .eq('id', agreement.id)

  if (error) {
    console.error('Error signing agreement:', error)
    return { error: 'Failed to save acceptance' }
  }

  await logAgreementToPresale(admin, agreement.case_id, `Service agreement accepted electronically by ${name}`)

  try {
    if (generated && signedHtml) {
      const pdfBytes = await buildAgreementPdf(signedHtml, {
        signerName: name,
        signerEmail: fields.email?.trim() || null,
        birthDate: fields.birthDate || null,
        nationality: fields.nationality || null,
        address: fields.address || null,
        signedAt,
        ip: meta.ip || null,
        userAgent: meta.userAgent || null,
        serviceName: agreement.service_name,
        signatureData: fields.signatureData || null,
      })
      await storeSignedPdf(admin, agreement.id, agreement.case_id, pdfBytes)
    } else if (agreement.custom_document_path) {
      await stampSignatureIntoPdf(admin, agreement.id, agreement.case_id, agreement.custom_document_path, {
        name,
        email: fields.email?.trim() || null,
        pesel: fields.pesel?.trim() || null,
        idNumber: fields.idNumber?.trim() || null,
        signatureData: fields.signatureData || null,
        ip: meta.ip || null,
        signedAt,
      })
    }
  } catch (e) {
    // Signing itself is already recorded — PDF archival must never fail it.
    console.error('Failed to store signed agreement PDF:', e)
  }
  return { success: true, signedAt }
}

async function storeSignedPdf(admin: AdminClient, agreementId: string, caseId: string, bytes: Uint8Array) {
  const signedPath = `agreements/${caseId}/signed.pdf`
  const { error: upErr } = await admin.storage
    .from('case_attachments')
    .upload(signedPath, bytes, { contentType: 'application/pdf', upsert: true })
  if (upErr) throw new Error('Could not upload signed document: ' + upErr.message)

  await admin
    .from('case_agreements')
    .update({ signed_document_path: signedPath, updated_at: new Date().toISOString() })
    .eq('id', agreementId)

  const { data: existing } = await admin
    .from('case_attachments')
    .select('id')
    .eq('case_id', caseId)
    .eq('file_path', signedPath)
    .maybeSingle()
  if (!existing) {
    await admin.from('case_attachments').insert({
      case_id: caseId,
      file_name: 'Signed service agreement.pdf',
      file_path: signedPath,
      file_size: bytes.byteLength,
      file_type: 'application/pdf',
    })
  }
}

/** Appends a signature/acceptance page to a legacy custom agreement PDF. */
async function stampSignatureIntoPdf(
  admin: AdminClient,
  agreementId: string,
  caseId: string,
  documentPath: string,
  sig: {
    name: string
    email: string | null
    pesel: string | null
    idNumber: string | null
    signatureData: string | null
    ip: string | null
    signedAt: string
  }
) {
  const { data: fileData, error: dlErr } = await admin.storage
    .from('case_attachments')
    .download(documentPath)
  if (dlErr || !fileData) throw new Error('Could not download original document')

  const pdfDoc = await PDFDocument.load(await fileData.arrayBuffer())
  pdfDoc.registerFontkit(fontkit)
  const font = await pdfDoc.embedFont(new Uint8Array(Buffer.from(DEJAVU_SANS_BASE64, 'base64')))
  const bold = font

  const page = pdfDoc.addPage([595.28, 841.89]) // A4
  const { width, height } = page.getSize()
  const black = rgb(0.1, 0.1, 0.1)
  const gray = rgb(0.45, 0.45, 0.45)
  let y = height - 80

  page.drawText('Electronic acceptance record / Zapis akceptacji elektronicznej', {
    x: 56, y, size: 16, font: bold, color: black,
  })
  y -= 16
  page.drawLine({ start: { x: 56, y }, end: { x: width - 56, y }, thickness: 1, color: black })
  y -= 32

  const when = new Date(sig.signedAt).toLocaleString('en-GB', { timeZone: 'Europe/Warsaw' })
  const lines: [string, string | null][] = [
    ['Name / Imię i nazwisko', sig.name],
    ['Email', sig.email],
    ['PESEL', sig.pesel],
    ['ID / passport no. / Nr dokumentu', sig.idNumber],
    ['Date and time (CET) / Data i czas', when],
    ['IP address / Adres IP', sig.ip],
  ]
  for (const [label, value] of lines) {
    if (!value) continue
    page.drawText(label, { x: 56, y, size: 9, font, color: gray })
    page.drawText(value, { x: 240, y, size: 11, font, color: black })
    y -= 22
  }

  if (sig.signatureData?.startsWith('data:image/')) {
    try {
      y -= 10
      const pngBytes = new Uint8Array(Buffer.from(sig.signatureData.split(',')[1] || '', 'base64'))
      const img = await pdfDoc.embedPng(pngBytes)
      const scale = Math.min(220 / img.width, 80 / img.height)
      page.drawImage(img, {
        x: 56,
        y: y - img.height * scale,
        width: img.width * scale,
        height: img.height * scale,
      })
      y -= img.height * scale + 28
    } catch {
      y -= 20
    }
  } else {
    y -= 12
  }

  page.drawText(
    'This page records the electronic acceptance of the preceding agreement via the',
    { x: 56, y, size: 8.5, font, color: gray }
  )
  y -= 12
  page.drawText(
    'Foreigners.pl signing page. / Strona dokumentuje elektroniczną akceptację',
    { x: 56, y, size: 8.5, font, color: gray }
  )
  y -= 12
  page.drawText(
    'poprzedzającej umowy za pośrednictwem strony podpisu Foreigners.pl.',
    { x: 56, y, size: 8.5, font, color: gray }
  )

  const signedBytes = await pdfDoc.save()
  await storeSignedPdf(admin, agreementId, caseId, signedBytes)
}
