import { createAdminClient } from '@/lib/supabase/admin'
import { PDFDocument, rgb } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import { DEJAVU_SANS_BASE64 } from '@/lib/pdf-font'

type AdminClient = ReturnType<typeof createAdminClient>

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
      ? admin.from('clients').select('first_name, last_name, contact_email').eq('id', caseRow.client_id).single()
      : Promise.resolve({ data: null }),
    admin.from('case_services').select('service_id').eq('case_id', caseRow.id).limit(1).maybeSingle(),
    admin.from('company_settings').select('*').limit(1).maybeSingle(),
  ])

  const client = clientRes.data
  const clientName = client
    ? ([client.first_name, client.last_name].filter(Boolean).join(' ') || client.contact_email || '')
    : ''

  let serviceName = caseRow.custom_service_name as string | null
  let totalPrice = caseRow.total_price as number | null
  let steps: string[] = []

  const serviceId = serviceRes.data?.service_id
  if (serviceId) {
    const [{ data: service }, { data: serviceSteps }] = await Promise.all([
      admin.from('services').select('name, gross_price').eq('id', serviceId).single(),
      admin.from('service_steps').select('name').eq('service_id', serviceId).order('position'),
    ])
    if (service) {
      serviceName = service.name
      totalPrice = service.gross_price ?? totalPrice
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

  return {
    status: agreement.status as string,
    clientName,
    clientEmail: client?.contact_email || '',
    serviceName,
    totalPrice,
    steps,
    customDocumentUrl,
    date: caseRow.created_at ? new Date(caseRow.created_at).toLocaleDateString('en-GB') : null,
    company: (companyRes.data as Record<string, string | null> | null) || {},
    signed: agreement.status === 'signed'
      ? {
          name: agreement.signer_name,
          email: agreement.signer_email,
          pesel: agreement.signer_pesel,
          idNumber: agreement.signer_id_number,
          signedAt: agreement.signed_at,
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

/** Stores the signature and marks the agreement signed. */
export async function signAgreement(
  token: string,
  fields: {
    name: string
    email?: string
    pesel?: string
    idNumber?: string
    signatureData: string
  },
  meta: { ip?: string | null; userAgent?: string | null } = {}
) {
  const admin = createAdminClient()

  const { data: agreement } = await admin
    .from('case_agreements')
    .select('id, case_id, status, custom_document_path')
    .eq('token', token)
    .maybeSingle()
  if (!agreement) return { error: 'Agreement not found' }
  if (agreement.status === 'signed') return { error: 'Agreement already signed' }

  const name = fields.name?.trim()
  if (!name) return { error: 'Name is required' }
  if (!fields.signatureData || !fields.signatureData.startsWith('data:image/')) {
    return { error: 'Signature is required' }
  }

  const { error } = await admin
    .from('case_agreements')
    .update({
      status: 'signed',
      signed_at: new Date().toISOString(),
      signer_name: name,
      signer_email: fields.email?.trim() || null,
      signer_pesel: fields.pesel?.trim() || null,
      signer_id_number: fields.idNumber?.trim() || null,
      signer_ip: meta.ip || null,
      signer_user_agent: meta.userAgent || null,
      signature_data: fields.signatureData,
      updated_at: new Date().toISOString(),
    })
    .eq('id', agreement.id)

  if (error) {
    console.error('Error signing agreement:', error)
    return { error: 'Failed to save signature' }
  }

  await logAgreementToPresale(admin, agreement.case_id, `Service agreement signed by ${name}`)

  if (agreement.custom_document_path) {
    try {
      await stampSignatureIntoPdf(admin, agreement.id, agreement.case_id, agreement.custom_document_path, {
        name,
        email: fields.email?.trim() || null,
        pesel: fields.pesel?.trim() || null,
        idNumber: fields.idNumber?.trim() || null,
        signatureData: fields.signatureData,
        ip: meta.ip || null,
        signedAt: new Date().toISOString(),
      })
    } catch (e) {
      // Signing itself is already recorded — stamping must never fail it.
      console.error('Failed to stamp signed PDF:', e)
    }
  }
  return { success: true }
}

/** Appends a signature-record page to the custom agreement PDF and stores the signed copy. */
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
    signatureData: string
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

  page.drawText('Electronic signature record / Zapis podpisu elektronicznego', {
    x: 56, y, size: 16, font: bold, color: black,
  })
  y -= 16
  page.drawLine({ start: { x: 56, y }, end: { x: width - 56, y }, thickness: 1, color: black })
  y -= 32

  const when = new Date(sig.signedAt).toLocaleString('en-GB', { timeZone: 'Europe/Warsaw' })
  const lines: [string, string | null][] = [
    ['Signed by / Podpisane przez', sig.name],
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

  page.drawText(
    'This page records the electronic signature applied to the preceding agreement via the',
    { x: 56, y, size: 8.5, font, color: gray }
  )
  y -= 12
  page.drawText(
    'Foreigners.pl signing page. / Strona dokumentuje złożenie podpisu elektronicznego na',
    { x: 56, y, size: 8.5, font, color: gray }
  )
  y -= 12
  page.drawText(
    'poprzedzającej umowie za pośrednictwem strony podpisu Foreigners.pl.',
    { x: 56, y, size: 8.5, font, color: gray }
  )

  const signedBytes = await pdfDoc.save()
  const signedPath = `agreements/${caseId}/signed.pdf`
  const { error: upErr } = await admin.storage
    .from('case_attachments')
    .upload(signedPath, signedBytes, { contentType: 'application/pdf', upsert: true })
  if (upErr) throw new Error('Could not upload signed document: ' + upErr.message)

  await admin
    .from('case_agreements')
    .update({ signed_document_path: signedPath, updated_at: new Date().toISOString() })
    .eq('id', agreementId)
}
