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

/** Renders the generated bilingual contract HTML with print/PDF styling. */
export function AgreementHtmlDocument({
  html,
  acceptance,
  showAcceptance = false,
}: {
  html: string
  acceptance?: AgreementAcceptanceMeta | null
  showAcceptance?: boolean
}) {
  return (
    <div className="agreement-print-page">
      <div dangerouslySetInnerHTML={{ __html: html }} />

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
          color: #111;
          font-family: Georgia, 'Times New Roman', serif;
          max-width: 1060px;
          margin: 0 auto;
          padding: 28px;
          box-sizing: border-box;
        }
        .agreement-contract { width: 100%; }
        .agreement-contract .bilingual {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
        }
        .agreement-contract td {
          width: 50%;
          vertical-align: top;
          padding: 0 14px 15px 0;
          font-size: 11.5px;
          line-height: 1.42;
          overflow-wrap: break-word;
        }
        .agreement-contract td + td { padding: 0 0 15px 14px; }
        .agreement-contract h1 {
          font-size: 15px;
          line-height: 1.22;
          text-align: center;
          margin: 8px 0 12px;
          font-weight: 700;
          text-transform: uppercase;
        }
        .agreement-contract h2 {
          font-size: 11.5px;
          text-align: center;
          margin: 2px 0 8px;
          font-weight: 700;
        }
        .agreement-contract p { margin: 0 0 7px; }
        .agreement-contract ol { margin: 0; padding-left: 19px; }
        .agreement-contract li { margin: 0 0 6px; padding-left: 2px; }
        .agreement-contract .brand { font-weight: 700; font-size: 14px; }
        .agreement-contract .brand-row td { padding-bottom: 10px; font-size: 11px; }
        .agreement-contract .lang-head { text-align: right; font-family: Arial, sans-serif; font-size: 10px; letter-spacing: .8px; }
        .agreement-contract .lang-head span { margin-left: 20px; font-weight: 700; }
        .agreement-contract .center { text-align: center; }
        .agreement-contract .case-rows td { padding-top: 7px; padding-bottom: 12px; }
        .agreement-contract .blank { color: #6b7280; letter-spacing: -1px; }
        .agreement-contract .filled { font-weight: 600; }
        .agreement-contract .installment-line { margin: 2px 0 3px 19px; }
        .agreement-contract .fee-breakdown {
          margin: 4px 0 9px 19px;
          padding: 6px 8px;
          border-left: 2px solid #d1d5db;
        }
        .agreement-contract .fee-line {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin: 2px 0;
        }
        .agreement-contract .fee-line strong { white-space: nowrap; }
        .agreement-contract .discount-line { color: #374151; }
        .agreement-contract .fee-final {
          border-top: 1px solid #9ca3af;
          margin-top: 5px;
          padding-top: 5px;
          font-weight: 700;
        }
        .agreement-contract .footer-row td {
          border-top: 1px solid #999;
          padding-top: 8px;
          font-size: 9.5px;
          color: #444;
        }
        .acceptance-record {
          break-inside: avoid;
          margin-top: 18px;
          border-top: 1.5px solid #111;
          padding-top: 14px;
          font-size: 11px;
        }
        .acceptance-record h2 { font-size: 14px; margin: 0 0 12px; }
        .acceptance-record dl {
          display: grid;
          grid-template-columns: 220px 1fr;
          gap: 5px 18px;
          margin: 0;
        }
        .acceptance-record dt { color: #666; font-size: 9px; }
        .acceptance-record dd { margin: 0; font-weight: 600; overflow-wrap: break-word; }
        .acceptance-record .ua { font-weight: 400; font-size: 9px; }
        @media print {
          @page { size: A4; margin: 10mm 9mm; }
          body { background: #fff !important; }
          .agreement-print-page { max-width: none; padding: 0; }
          .agreement-contract td { font-size: 10.4px; line-height: 1.35; padding-bottom: 11px; }
          .agreement-contract td + td { padding-bottom: 11px; }
          .agreement-contract h1 { font-size: 13px; }
          .agreement-contract h2 { font-size: 10.4px; }
          .agreement-contract tr { break-inside: avoid; }
        }
        @media (max-width: 760px) {
          .agreement-print-page { padding: 16px 10px; }
          .agreement-contract td { display: block; width: 100%; padding-right: 0; }
          .agreement-contract td + td { padding-left: 0; margin-bottom: 16px; border-bottom: 1px solid #ddd; }
          .acceptance-record dl { grid-template-columns: 1fr; gap: 2px; }
          .acceptance-record dd { margin-bottom: 6px; }
        }
      `}</style>
    </div>
  )
}
