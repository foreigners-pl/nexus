import { existsSync } from 'fs'
import { AGREEMENT_LOGO_PNG_BASE64 } from '@/lib/agreement-logo'

export interface AgreementPdfMeta {
  signerName?: string | null
  signerEmail?: string | null
  birthDate?: string | null
  nationality?: string | null
  address?: string | null
  signedAt?: string | null
  ip?: string | null
  userAgent?: string | null
  serviceName?: string | null
  signatureData?: string | null
}

const PRINT_CSS = `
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
          @page { size: A4; }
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
`

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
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

function acceptanceHtml(meta: AgreementPdfMeta) {
  if (!meta.signerName && !meta.signedAt) return ''
  const row = (label: string, value?: string | null, className = '') => value
    ? `<dt>${escapeHtml(label)}</dt><dd${className ? ` class="${className}"` : ''}>${escapeHtml(value)}</dd>`
    : ''
  return `<div class="acceptance-record">
    <h2>Zapis akceptacji elektronicznej / Electronic acceptance record</h2>
    <dl>
      ${row('Imię i nazwisko / Full name', meta.signerName)}
      ${row('E-mail', meta.signerEmail)}
      ${row('Data urodzenia / Date of birth', meta.birthDate)}
      ${row('Obywatelstwo / Nationality', meta.nationality)}
      ${row('Adres / Address', meta.address)}
      ${row('Data i czas / Date and time', fmtDateTime(meta.signedAt))}
      ${row('Adres IP / IP address', meta.ip || '—')}
      ${row('User agent', meta.userAgent, 'ua')}
    </dl>
  </div>`
}

function signatureHtml(meta: AgreementPdfMeta) {
  const sig = meta.signatureData?.startsWith('data:image/') ? meta.signatureData : null
  return `<div class="client-signature-block">
    ${sig ? `<img src="${escapeHtml(sig)}" alt="Client signature" />` : '<div class="signature-empty" aria-hidden="true"></div>'}
    <div class="signature-line"></div>
    <div class="signature-caption">Podpis Klienta / Client signature</div>
    ${sig && meta.signerName ? `<div class="signature-name">${escapeHtml(meta.signerName)}</div>` : ''}
  </div>`
}

/** Exact standalone print document corresponding to AgreementHtmlDocument. */
export function buildAgreementPrintDocumentHtml(renderedHtml: string, meta: AgreementPdfMeta = {}) {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Service agreement</title>
<style>
html, body { margin: 0; padding: 0; background: #fff; }
${PRINT_CSS}
</style>
</head>
<body>
<div class="agreement-print-page">
  <div class="document-header">
    <div class="document-topline">
      <img class="brand-logo" src="data:image/png;base64,${AGREEMENT_LOGO_PNG_BASE64}" alt="FOREIGNERS.PL" />
      <div class="company-details">
        FOREIGNERS.PL sp. z o.o.<br />
        ul. 3 Maja 31/4, 40-097 Katowice<br />
        KRS 0001124675 | NIP 6343044313
      </div>
    </div>
    <h1 class="document-title-pl">Umowa o świadczenie usług doradczo-administracyjnych</h1>
    <div class="document-title-en">Advisory and administrative services agreement</div>
    <div class="document-service">${escapeHtml(serviceLine(meta.serviceName))}</div>
  </div>
  <div class="language-bar" aria-hidden="true"><span>Polski</span><span>English</span></div>
  ${renderedHtml}
  ${signatureHtml(meta)}
  ${acceptanceHtml(meta)}
</div>
</body>
</html>`
}

async function launchBrowser() {
  const puppeteer = (await import('puppeteer-core')).default

  if (process.platform === 'win32') {
    const localChrome = [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    ].find(existsSync)
    if (localChrome) {
      return puppeteer.launch({
        executablePath: localChrome,
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      })
    }
  }

  const chromium = (await import('@sparticuz/chromium')).default
  return puppeteer.launch({
    args: await puppeteer.defaultArgs({ args: chromium.args, headless: 'shell' }),
    defaultViewport: {
      width: 1280,
      height: 1800,
      deviceScaleFactor: 1,
      isMobile: false,
      hasTouch: false,
      isLandscape: false,
    },
    executablePath: await chromium.executablePath(),
    headless: 'shell',
  })
}

/**
 * Renders the signed agreement PDF with real Chromium from the same branded
 * HTML document the client sees. Do not replace this with a reconstructed
 * pdf-lib layout: the archived copy must visually match the signing page.
 */
export async function buildAgreementPdf(renderedHtml: string, meta: AgreementPdfMeta = {}) {
  const browser = await launchBrowser()
  try {
    const page = await browser.newPage()
    await page.emulateMediaType('print')
    await page.setContent(buildAgreementPrintDocumentHtml(renderedHtml, meta), { waitUntil: 'load' })
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: '9mm', right: '8mm', bottom: '9mm', left: '8mm' },
    })
    return new Uint8Array(pdf)
  } finally {
    await browser.close()
  }
}
