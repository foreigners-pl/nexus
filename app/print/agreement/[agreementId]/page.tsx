/* eslint-disable @typescript-eslint/no-explicit-any */
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AgreementHtmlDocument } from '@/components/AgreementHtmlDocument'
import { renderAgreementHtml, type AgreementInstallmentInput } from '@/lib/agreement-template'
import { PrintTrigger } from '@/app/print/installment/[installmentId]/PrintTrigger'

interface PrintAgreementProps {
  params: Promise<{ agreementId: string }>
}

function installments(value: unknown): AgreementInstallmentInput[] {
  if (!Array.isArray(value)) return []
  return value
    .map((v: any) => ({ amount: Number(v.amount), due_date: v.due_date || null }))
    .filter(v => Number.isFinite(v.amount) && v.amount > 0)
}

export default async function PrintAgreement({ params }: PrintAgreementProps) {
  const { agreementId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: agreement } = await supabase
    .from('case_agreements')
    .select('*')
    .eq('id', agreementId)
    .single()
  if (!agreement?.template_html) return <p>Generated agreement not found.</p>

  const html = agreement.status === 'signed' && agreement.signed_rendered_html
    ? agreement.signed_rendered_html
    : renderAgreementHtml(agreement.template_html, {
        serviceName: agreement.service_name,
        totalFee: agreement.total_fee == null ? null : Number(agreement.total_fee),
        installments: installments(agreement.installments),
        clientName: agreement.signer_name,
        clientBirthDate: agreement.client_birth_date,
        clientNationality: agreement.client_nationality,
        clientAddress: agreement.client_address,
        clientEmail: agreement.signer_email,
        purposeOfResidence: agreement.purpose_of_residence,
        caseNumber: agreement.case_number,
        authority: agreement.authority,
        selectedPackage: agreement.selected_package,
        signedAt: agreement.signed_at,
      })

  return (
    <>
      <PrintTrigger />
      <AgreementHtmlDocument
        html={html}
        showAcceptance={agreement.status === 'signed'}
        acceptance={agreement.status === 'signed' ? {
          signerName: agreement.signer_name,
          signerEmail: agreement.signer_email,
          birthDate: agreement.client_birth_date,
          nationality: agreement.client_nationality,
          address: agreement.client_address,
          signedAt: agreement.signed_at,
          ip: agreement.signer_ip,
          userAgent: agreement.signer_user_agent,
        } : null}
      />
    </>
  )
}
