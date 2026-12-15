export interface AgreementAcceptanceMeta {
  signerName?: string | null
  signerEmail?: string | null
  birthDate?: string | null
  nationality?: string | null
  address?: string | null
  signedAt?: string | null
  ip?: string | null
  userAgent?: string | null
}

function fmtDateTime(value?: string | null) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' })
}

function serviceLine(serviceName?: string | null) {
  const service = (serviceName || '').trim()
  if (!service) return 'Service agreement / Umowa o świadczenie usług'
  if (service.toLowerCase().includes('trc takeover')) return `Przejęcie sprawy o pobyt czasowy | ${service}`
  return service
}

/** Renders the generated bilingual contract HTML with the client-facing Foreigners.pl document design. */
export function AgreementHtmlDocument({
  html,
  acceptance,
  showAcceptance = false,
  serviceName,
  signatureData,
}: {
  html: string
  acceptance?: AgreementAcceptanceMeta | null
  showAcceptance?: boolean
  serviceName?: string | null
  signatureData?: string | null
}) {
  return (
    <div className="agreement-print-page">
      <div className="document-header">
        <div className="document-topline">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="brand-logo" src="/branding/logo.png" alt="FOREIGNERS.PL" />
          <div className="company-details">
            FOREIGNERS.PL sp. z o.o.<br />
            ul. 3 Maja 31/4, 40-097 Katowice<br />
            KRS 0001124675 | NIP 6343044313
          </div>
        </div>
        <h1 className="document-title-pl">Umowa o świadczenie usług doradczo-administracyjnych</h1>
        <div className="document-title-en">Advisory and administrative services agreement</div>
        <div className="document-service">{serviceLine(serviceName)}</div>
      </div>

      <div className="language-bar" aria-hidden="true">
        <span>Polski</span>
        <span>English</span>
      </div>

      <div dangerouslySetInnerHTML={{ __html: html }} />

      <div className="client-signature-block">
        {signatureData ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={signatureData} alt="Client signature" />
          </>
        ) : (
          <div className="signature-empty" aria-hidden="true" />
        )}
        <div className="signature-line" />
        <div className="signature-caption">Podpis Klienta / Client signature</div>
        {signatureData && acceptance?.signerName && <div className="signature-name">{acceptance.signerName}</div>}
      </div>

      {showAcceptance && acceptance && (
        <div className="acceptance-record">
          <h2>Zapis akceptacji elektronicznej / Electronic acceptance record</h2>
          <dl>
            <dt>Imię i nazwisko / Full name</dt><dd>{acceptance.signerName || '—'}</dd>
            <dt>E-mail</dt><dd>{acceptance.signerEmail || '—'}</dd>
            {acceptance.birthDate && <><dt>Data urodzenia / Date of birth</dt><dd>{acceptance.birthDate}</dd></>}
            {acceptance.nationality && <><dt>Obywatelstwo / Nationality</dt><dd>{acceptance.nationality}</dd></>}
            {acceptance.address && <><dt>Adres / Address</dt><dd>{acceptance.address}</dd></>}
            <dt>Data i czas / Date and time</dt><dd>{fmtDateTime(acceptance.signedAt)}</dd>
            <dt>Adres IP / IP address</dt><dd>{acceptance.ip || '—'}</dd>
            {acceptance.userAgent && <><dt>User agent</dt><dd className="ua">{acceptance.userAgent}</dd></>}
          </dl>
        </div>
      )}

      <style>{`
        .agreement-print-page {
          background: #fff;
          color: #17233d;
          font-family: Arial, Helvetica, sans-serif;
          max-width: 1100px;
          margin: 0 auto;
          padding: 42px 52px 48px;
          box-sizing: border-box;
          box-shadow: 0 24px 70px rgba(15, 23, 42, 0.18);
        }
        .document-topline {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 28px;
          padding-bottom: 22px;
        }
        .brand-logo {
          display: block;
          width: 245px;
          max-width: 48%;
          height: auto;
        }
        .company-details {
          padding-top: 3px;
          text-align: right;
          color: #17233d;
          font-size: 10px;
          line-height: 1.45;
          font-weight: 700;
          white-space: nowrap;
        }
        .document-title-pl {
          margin: 18px 0 5px;
          color: #17233d;
          font-size: 23px;
          line-height: 1.18;
          text-align: center;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1px;
        }
        .document-title-en {
          margin: 0 0 11px;
          color: #a91d2a;
          font-size: 16px;
          line-height: 1.2;
          text-align: center;
          font-weight: 700;
          text-transform: uppercase;
        }
        .document-service {
          margin: 0 0 17px;
          color: #4b5563;
          font-size: 13px;
          font-style: italic;
          text-align: center;
        }
        .language-bar {
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: #17233d;
          color: #fff;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.7px;
          text-transform: uppercase;
          text-align: center;
          margin-bottom: 2px;
        }
        .language-bar span { padding: 7px 10px; }
        .agreement-contract { width: 100%; }
        .agreement-contract .bilingual {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
        }
        .agreement-contract .brand-row,
        .agreement-contract .title-row { display: none; }
        .agreement-contract td {
          width: 50%;
          vertical-align: top;
          padding: 12px 15px 13px 0;
          color: #263145;
          font-size: 11px;
          line-height: 1.48;
          overflow-wrap: break-word;
        }
        .agreement-contract td + td { padding: 12px 0 13px 15px; }
        .agreement-contract h1 {
          font-size: 15px;
          line-height: 1.22;
          text-align: center;
          margin: 8px 0 12px;
          font-weight: 700;
          text-transform: uppercase;
        }
        .agreement-contract h2 {
          background: #17233d;
          color: #fff;
          font-size: 10.5px;
          line-height: 1.25;
          text-align: center;
          margin: 3px 0 10px;
          padding: 5px 8px;
          font-weight: 700;
        }
        .agreement-contract p { margin: 0 0 7px; }
        .agreement-contract ol { margin: 0; padding-left: 19px; }
        .agreement-contract li { margin: 0 0 6px; padding-left: 2px; }
        .agreement-contract .brand { font-weight: 700; font-size: 14px; }
        .agreement-contract .lang-head { text-align: right; font-size: 10px; letter-spacing: .8px; }
        .agreement-contract .lang-head span { margin-left: 20px; font-weight: 700; }
        .agreement-contract .center { text-align: center; }
        .agreement-contract .case-rows td {
          border: 1px solid #929bad;
          padding: 8px 10px;
          font-size: 10.5px;
        }
        .agreement-contract .blank { color: #7b8494; letter-spacing: -1px; }
        .agreement-contract .filled { font-weight: 700; color: #17233d; }
        .agreement-contract .installment-line { margin: 2px 0 3px 19px; }
        .agreement-contract .fee-breakdown {
          margin: 5px 0 10px 19px;
          padding: 7px 9px;
          background: #f4f6f8;
          border: 1px solid #d8dee8;
          border-left: 3px solid #a91d2a;
        }
        .agreement-contract .fee-line {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin: 2px 0;
        }
        .agreement-contract .fee-line strong { white-space: nowrap; }
        .agreement-contract .discount-line { color: #4b5563; }
        .agreement-contract .fee-final {
          border-top: 1px solid #9ca3af;
          margin-top: 5px;
          padding-top: 5px;
          font-weight: 700;
          color: #17233d;
        }
        .agreement-contract .footer-row td {
          border-top: 1px solid #8f98a8;
          padding-top: 8px;
          font-size: 9px;
          color: #5f6b7d;
        }
        .client-signature-block {
          width: 235px;
          margin: 18px 0 4px auto;
          text-align: center;
          break-inside: avoid;
        }
        .client-signature-block img,
        .client-signature-block .signature-empty {
          display: block;
          width: 205px;
          height: 64px;
          object-fit: contain;
          margin: 0 auto -5px;
        }
        .client-signature-block .signature-line {
          border-bottom: 1px solid #17233d;
          margin: 0 8px 5px;
        }
        .client-signature-block .signature-caption {
          color: #5f6b7d;
          font-size: 8.5px;
        }
        .client-signature-block .signature-name {
          color: #17233d;
          font-size: 10px;
          font-weight: 700;
          margin-top: 3px;
        }
        .acceptance-record {
          break-inside: avoid;
          margin-top: 20px;
          border-top: 2px solid #17233d;
          padding-top: 15px;
          font-size: 11px;
        }
        .acceptance-record h2 {
          color: #17233d;
          font-size: 14px;
          margin: 0 0 12px;
        }
        .acceptance-record dl {
          display: grid;
          grid-template-columns: 220px 1fr;
          gap: 5px 18px;
          margin: 0;
        }
        .acceptance-record dt { color: #687386; font-size: 9px; }
        .acceptance-record dd { margin: 0; font-weight: 600; overflow-wrap: break-word; }
        .acceptance-record .ua { font-weight: 400; font-size: 9px; }
        @media print {
          @page { size: A4; margin: 9mm 8mm; }
          body { background: #fff !important; }
          .agreement-print-page { max-width: none; padding: 0; box-shadow: none; }
          .document-topline { padding-bottom: 12px; }
          .brand-logo { width: 170px; }
          .company-details { font-size: 8.5px; }
          .document-title-pl { font-size: 16px; margin-top: 8px; }
          .document-title-en { font-size: 11.5px; margin-bottom: 6px; }
          .document-service { font-size: 10px; margin-bottom: 9px; }
          .language-bar { font-size: 8px; }
          .language-bar span { padding: 4px 6px; }
          .agreement-contract td { font-size: 9.2px; line-height: 1.34; padding: 7px 9px 8px 0; }
          .agreement-contract td + td { padding: 7px 0 8px 9px; }
          .agreement-contract h1 { font-size: 13px; }
          .agreement-contract h2 { font-size: 8.8px; padding: 3px 6px; margin-bottom: 6px; }
          .agreement-contract li { margin-bottom: 4px; }
          .agreement-contract tr { break-inside: avoid; }
          .acceptance-record { font-size: 9px; }
        }
        @media screen and (max-width: 760px) {
          .agreement-print-page { padding: 22px 16px; }
          .document-topline { gap: 14px; }
          .company-details { font-size: 8.5px; }
          .document-title-pl { font-size: 17px; }
          .document-title-en { font-size: 12px; }
          .agreement-contract td { display: block; width: 100%; padding-right: 0; }
          .agreement-contract td + td { padding-left: 0; margin-bottom: 14px; border-bottom: 1px solid #d7dce5; }
          .acceptance-record dl { grid-template-columns: 1fr; gap: 2px; }
          .acceptance-record dd { margin-bottom: 6px; }
        }
      `}</style>
    </div>
  )
}
