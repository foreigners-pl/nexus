/* eslint-disable @typescript-eslint/no-explicit-any */
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AgreementHtmlDocument } from '@/components/AgreementHtmlDocument'
import { renderAgreementHtml, type AgreementDiscountInput, type AgreementInstallmentInput } from '@/lib/agreement-template'
import { PrintTrigger } from '@/app/print/installment/[installmentId]/PrintTrigger'
import { PrintButton } from './PrintButton'

interface PrintAgreementProps {
  params: Promise<{ agreementId: string }>
  searchParams: Promise<{ view?: string }>
}

function installments(value: unknown): AgreementInstallmentInput[] {
  if (!Array.isArray(value)) return []
  return value
    .map((v: any) => ({ amount: Number(v.amount), due_date: v.due_date || null }))
    .filter(v => Number.isFinite(v.amount) && v.amount > 0)
}

function discounts(value: unknown): AgreementDiscountInput[] {
  if (!Array.isArray(value)) return []
  return value
    .map((v: any) => ({ amount: Number(v.amount), reason: String(v.reason || '').trim() }))
    .filter(v => Number.isFinite(v.amount) && v.amount > 0 && v.reason)
}

export default async function PrintAgreement({ params, searchParams }: PrintAgreementProps) {
  const { agreementId } = await params
  const { view } = await searchParams
  const viewOnly = view === '1'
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
        baseFee: agreement.base_fee == null ? null : Number(agreement.base_fee),
        discounts: discounts(agreement.discounts),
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
      {!viewOnly && <PrintTrigger />}
      {viewOnly && (
        <div className="print:hidden sticky top-0 z-10 bg-[#f3f4f1]/95 border-b border-gray-200">
          <div className="max-w-[1060px] mx-auto px-7 py-3 flex items-center justify-between gap-4">
            <p className="text-sm text-gray-600">Agreement preview</p>
            <PrintButton />
          </div>
        </div>
      )}
      <div className="min-h-screen bg-[#f3f4f1] py-6 print:bg-white print:py-0">
      <AgreementHtmlDocument
        html={html}
        serviceName={agreement.service_name}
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
        signatureData={agreement.signature_data}
      />
      </div>
    </>
  )
}
