'use client'

import { useEffect, useState } from 'react'
import { recordAgreementOpen, submitAgreementSignature, getSigningPageData } from '@/app/actions/agreements'
import { AgreementDocument } from '@/components/AgreementDocument'
import { AgreementHtmlDocument } from '@/components/AgreementHtmlDocument'
import { SignaturePad } from '@/components/SignaturePad'
import { renderAgreementHtml } from '@/lib/agreement-template'

type SigningData = NonNullable<Awaited<ReturnType<typeof getSigningPageData>>>

interface SigningFlowProps {
  token: string
  data: SigningData
}

export function SigningFlow({ token, data }: SigningFlowProps) {
  const generated = !!data.templateHtml
  const [signed, setSigned] = useState(data.status === 'signed')
  const [frozenHtml, setFrozenHtml] = useState<string | null>(data.status === 'signed' ? data.renderedHtml : null)
  const [name, setName] = useState(data.signed?.name || data.clientName || '')
  const [email, setEmail] = useState(data.signed?.email || data.clientEmail || '')
  const [pesel, setPesel] = useState(data.signed?.pesel || '')
  const [idNumber, setIdNumber] = useState(data.signed?.idNumber || '')
  const [birthDate, setBirthDate] = useState(data.signed?.birthDate || data.prefill?.birthDate || '')
  const [nationality, setNationality] = useState(data.signed?.nationality || data.prefill?.nationality || '')
  const [address, setAddress] = useState(data.signed?.address || data.prefill?.address || '')
  const [purposeOfResidence, setPurposeOfResidence] = useState(data.prefill?.purposeOfResidence || '')
  const [caseNumber, setCaseNumber] = useState(data.prefill?.caseNumber || '')
  const [authority, setAuthority] = useState(data.prefill?.authority || '')
  const [selectedPackage, setSelectedPackage] = useState(data.prefill?.selectedPackage || '')
  const [signature, setSignature] = useState<string | null>(data.signed?.signatureData || null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [acceptedAt, setAcceptedAt] = useState<string | null>(data.signed?.signedAt || null)

  useEffect(() => {
    if (data.status !== 'signed') recordAgreementOpen(token)
  }, [token, data.status])

  const liveHtml = generated
    ? renderAgreementHtml(data.templateHtml!, {
        serviceName: data.generation?.serviceName || data.serviceName,
        totalFee: data.generation?.totalFee ?? data.totalPrice,
        baseFee: data.generation?.baseFee ?? data.generation?.totalFee ?? data.totalPrice,
        discounts: data.generation?.discounts || [],
        installments: data.generation?.installments || [],
        clientName: name,
        clientBirthDate: birthDate,
        clientNationality: nationality,
        clientAddress: address,
        clientEmail: email,
        purposeOfResidence,
        caseNumber,
        authority,
        selectedPackage,
        signedAt: acceptedAt,
      })
    : null

  const shownHtml = frozenHtml || liveHtml

  const input = 'w-full rounded-lg border border-[hsl(var(--color-border))] bg-[hsl(var(--color-bg))] px-3 py-2.5 text-sm text-[hsl(var(--color-text-primary))] outline-none'
  const label = 'block text-xs font-medium text-[hsl(var(--color-text-secondary))] mb-1'

  const submit = async () => {
    setError(null)
    if (!name.trim()) return setError('Please enter your full name')
    if (!generated && !signature) return setError('Please add your signature')
    if (generated) {
      if (!email.trim()) return setError('Please enter your email')
      if (!birthDate) return setError('Please enter your date of birth')
      if (!nationality.trim()) return setError('Please enter your nationality')
      if (!address.trim()) return setError('Please enter your address')
      if (!purposeOfResidence.trim()) return setError('Please enter the purpose of residence')
      if (!selectedPackage.trim()) return setError('Please enter the selected package')
    }
    setSubmitting(true)
    if (liveHtml) setFrozenHtml(liveHtml)
    const res = await submitAgreementSignature(token, {
      name,
      email,
      pesel,
      idNumber,
      birthDate,
      nationality,
      address,
      purposeOfResidence,
      caseNumber,
      authority,
      selectedPackage,
      signatureData: signature || undefined,
    })
    setSubmitting(false)
    if (res.error) {
      setFrozenHtml(null)
      setError(res.error)
    } else {
      setAcceptedAt(new Date().toISOString())
      setSigned(true)
    }
  }

  return (
    <div className="min-h-screen py-8 px-4 md:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6 text-center print:hidden">
          <h1 className="text-xl font-semibold text-[hsl(var(--color-text-primary))]">Foreigners.pl</h1>
          <p className="text-sm text-[hsl(var(--color-text-secondary))] mt-1">Service agreement / Umowa o świadczenie usług</p>
        </div>

        {generated && shownHtml ? (
          <AgreementHtmlDocument
            html={shownHtml}
            showAcceptance={signed}
            acceptance={{
              signerName: name,
              signerEmail: email,
              birthDate,
              nationality,
              address,
              signedAt: acceptedAt,
              ip: data.signed?.ip,
              userAgent: data.signed?.userAgent,
            }}
          />
        ) : (
          <>
            {data.customDocumentUrl && (
              <div className="mb-5 rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-4 text-center">
                <a href={data.customDocumentUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-[hsl(var(--color-primary))] underline">
                  Open the agreement document PDF
                </a>
              </div>
            )}
            <AgreementDocument
              clientName={data.signed?.name || name || data.clientName}
              serviceName={data.serviceName}
              totalPrice={data.totalPrice}
              steps={data.steps}
              date={data.date}
              company={data.company}
              signer={signed && data.signed ? data.signed : null}
            />
          </>
        )}

        {signed ? (
          <div className="mt-8 rounded-xl border border-green-500/40 bg-green-500/10 p-5 text-center print:hidden">
            <p className="font-medium text-green-400">Agreement accepted / Umowa zaakceptowana</p>
            <p className="text-sm text-[hsl(var(--color-text-secondary))] mt-1">
              Thank you — your acceptance has been recorded and sent to your Foreigners.pl team.
            </p>
            <button
              onClick={() => window.print()}
              className="mt-3 rounded-lg border border-[hsl(var(--color-border))] px-3 py-2 text-xs text-[hsl(var(--color-text-primary))]"
            >
              Print / save a copy
            </button>
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-[hsl(var(--color-border))] bg-[hsl(var(--color-surface))] p-5 space-y-4 print:hidden">
            <div>
              <h2 className="text-base font-semibold text-[hsl(var(--color-text-primary))]">Your details / Twoje dane</h2>
              <p className="text-xs text-[hsl(var(--color-text-secondary))] mt-1">
                Fill in the blanks in the agreement, then click “Akceptuję / I agree”.
              </p>
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={label}>Full name / Imię i nazwisko *</label>
                <input value={name} onChange={e => setName(e.target.value)} className={input} />
              </div>
              <div>
                <label className={label}>Email *</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={input} />
              </div>
              {generated ? (
                <>
                  <div>
                    <label className={label}>Date of birth / Data urodzenia *</label>
                    <input type="date" value={birthDate || ''} onChange={e => setBirthDate(e.target.value)} className={input} />
                  </div>
                  <div>
                    <label className={label}>Nationality / Obywatelstwo *</label>
                    <input value={nationality} onChange={e => setNationality(e.target.value)} className={input} />
                  </div>
                  <div className="md:col-span-2">
                    <label className={label}>Address / Adres *</label>
                    <input value={address} onChange={e => setAddress(e.target.value)} className={input} />
                  </div>
                  <div>
                    <label className={label}>Purpose of residence / Cel pobytu *</label>
                    <input value={purposeOfResidence} onChange={e => setPurposeOfResidence(e.target.value)} className={input} />
                  </div>
                  <div>
                    <label className={label}>Selected package / Wybrany pakiet *</label>
                    <input value={selectedPackage} onChange={e => setSelectedPackage(e.target.value)} className={input} />
                  </div>
                  <div>
                    <label className={label}>Case number / Numer sprawy</label>
                    <input value={caseNumber} onChange={e => setCaseNumber(e.target.value)} className={input} />
                  </div>
                  <div>
                    <label className={label}>Authority / Organ</label>
                    <input value={authority} onChange={e => setAuthority(e.target.value)} className={input} />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className={label}>PESEL (optional)</label>
                    <input value={pesel} onChange={e => setPesel(e.target.value)} className={input} />
                  </div>
                  <div>
                    <label className={label}>ID / passport no. (optional)</label>
                    <input value={idNumber} onChange={e => setIdNumber(e.target.value)} className={input} />
                  </div>
                  <div className="md:col-span-2">
                    <label className={label}>Signature / Podpis *</label>
                    <SignaturePad onChange={setSignature} />
                  </div>
                </>
              )}
            </div>

            <button
              onClick={submit}
              disabled={submitting}
              className="w-full rounded-xl bg-[hsl(var(--color-primary))] py-3.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {submitting ? 'Accepting… / Akceptowanie…' : 'Akceptuję / I agree'}
            </button>
            <p className="text-[11px] text-[hsl(var(--color-text-muted))] text-center">
              By clicking you conclude the agreement electronically. The system records the date, time and identification details.
              <br />Kliknięcie oznacza zawarcie umowy elektronicznie. System zapisuje datę, godzinę i dane identyfikacyjne.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
