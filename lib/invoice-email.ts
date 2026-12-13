// Unified invoice email templates — Stripe-style look regardless of payment channel.
// Three states: first send, reminder before due date, overdue notice.
// The payment slot carries the Stripe link when paying online, bank details otherwise.

export interface InvoiceEmailData {
  docNumber: string
  itemName?: string | null
  clientName?: string | null
  amount: number
  currency: string
  dueDateIso?: string | null
  dueDateFmt: string
  paymentLink?: string | null
  bank?: { bankName?: string | null; bankAccount?: string | null; swift?: string | null; accountHolder?: string | null } | null
  companyName: string
  firstSend: boolean
}

export type InvoiceEmailKind = 'initial' | 'reminder' | 'overdue'

const WHATSAPP = '+48 736 286 264'
const WHATSAPP_LINK = 'https://wa.me/48736286264'
const LOGO_URL = 'https://nexus.foreigners.pl/email-logo.png'
const BTN = '#635bff' // stripe purple-blue

function daysBetween(a: Date, b: Date): number {
  const ms = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
  return Math.round(ms / 86400000)
}

export function classifyInvoiceEmail(firstSend: boolean, dueDateIso?: string | null): { kind: InvoiceEmailKind; days: number } {
  if (firstSend) return { kind: 'initial', days: 0 }
  if (!dueDateIso) return { kind: 'reminder', days: 0 }
  const diff = daysBetween(new Date(dueDateIso), new Date())
  return diff < 0 ? { kind: 'overdue', days: -diff } : { kind: 'reminder', days: diff }
}

export function buildInvoiceEmail(d: InvoiceEmailData): { subject: string; html: string } {
  const { kind, days } = classifyInvoiceEmail(d.firstSend, d.dueDateIso)
  const amount = `${Math.abs(d.amount).toFixed(2)} ${d.currency.toUpperCase()}`
  const company = d.companyName || 'Foreigners.pl'
  const hi = `Hi${d.clientName ? ` ${d.clientName}` : ''},`

  const payButton = d.paymentLink
    ? `<a href="${d.paymentLink}" style="display: block; background: ${BTN}; color: #ffffff; padding: 13px 0; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: 15px; text-align: center; margin: 20px 0 4px;">Pay ${amount}</a>`
    : ''

  const hrow = (label: string, value: string, mono = false) => `
        <tr>
          <td style="padding: 10px 16px 10px 0; color: #6b7c93; font-size: 13px; vertical-align: top; border-bottom: 1px solid #eef1f4; white-space: nowrap;">${label}</td>
          <td style="padding: 10px 0; font-size: 13px; text-align: right; border-bottom: 1px solid #eef1f4; color: #32325d;${mono ? ' font-family: monospace; letter-spacing: 0.5px;' : ''}"><strong>${value}</strong></td>
        </tr>`

  // Stripe link — minimal rows plus the button. Bank transfer — everything
  // a przelew needs: amount, title, recipient, account.
  const detailsRows = d.paymentLink
    ? hrow('Invoice number', d.docNumber) + hrow('Amount due', amount) + hrow('Due date', d.dueDateFmt)
    : hrow('Amount', amount)
      + hrow('Transfer title', d.itemName || d.docNumber)
      + (d.bank?.accountHolder || d.companyName ? hrow('Recipient', d.bank?.accountHolder || d.companyName) : '')
      + (d.bank?.bankName ? hrow('Bank', d.bank.bankName) : '')
      + (d.bank?.bankAccount ? hrow('Account number', d.bank.bankAccount, true) : '')
      + (d.bank?.swift ? hrow('SWIFT', d.bank.swift) : '')

  const detailsCard = `
    <table style="width: 100%; border-collapse: collapse; margin: 18px 0 4px;">
      ${detailsRows}
    </table>
    ${payButton}`

  let subject: string
  let intro: string
  let closing: string

  if (kind === 'initial') {
    subject = `Invoice ${d.docNumber} from ${company} – Due ${d.dueDateFmt}`
    intro = `Please find your invoice <strong>${d.docNumber}</strong> for <strong>${amount}</strong> from ${company}. The full invoice is attached below — here is a summary of the payment details:`
    closing = `Please complete the payment by <strong>${d.dueDateFmt}</strong>. If you have any questions or need assistance with the payment, feel free to message us on WhatsApp at <a href="${WHATSAPP_LINK}" style="color: ${BTN}; text-decoration: none;"><strong>${WHATSAPP}</strong></a>.`
  } else if (kind === 'reminder') {
    const dueIn = !d.dueDateIso
      ? 'is due for payment'
      : days === 0
        ? `is due <strong>today</strong>, ${d.dueDateFmt}`
        : `is due in <strong>${days} day${days === 1 ? '' : 's'}</strong>, on ${d.dueDateFmt}`
    subject = days === 0 && d.dueDateIso
      ? `Action required: Invoice ${d.docNumber} is due today – ${company}`
      : `Reminder: Invoice ${d.docNumber}${d.dueDateIso ? ` due in ${days} day${days === 1 ? '' : 's'}` : ''} – ${company}`
    intro = `${days === 0 && d.dueDateIso ? 'This is a reminder that your payment' : 'This is a quick reminder that your payment'} of <strong>${amount}</strong> (Invoice ${d.docNumber}) ${dueIn}. The full invoice is attached below — here is a summary of the payment details:`
    closing = `If you've already sent the payment, thank you and please disregard this message. If you have any questions or need to share payment confirmation, reach out to us on WhatsApp at <a href="${WHATSAPP_LINK}" style="color: ${BTN}; text-decoration: none;"><strong>${WHATSAPP}</strong></a>.`
  } else {
    subject = `Overdue notice: Invoice ${d.docNumber} is ${days} day${days === 1 ? '' : 's'} past due – ${company}`
    intro = `Your payment of <strong>${amount}</strong> (Invoice ${d.docNumber}) is currently <strong style="color: #dc2626;">${days} day${days === 1 ? '' : 's'} late</strong>, as the due date was ${d.dueDateFmt}. Please settle the balance as soon as possible — the full invoice is attached below, and here is a summary of the payment details:`
    closing = `Please note that if the payment is not received, your case with ${company} may be suspended until the overdue balance is cleared. If you've already made the payment or need to discuss your schedule, please message us on WhatsApp at <a href="${WHATSAPP_LINK}" style="color: ${BTN}; text-decoration: none;"><strong>${WHATSAPP}</strong></a> and let us know.`
  }

  const headline = kind === 'overdue'
    ? `${amount} <span style="color: #dc2626; font-size: 15px; font-weight: 600;">overdue</span>`
    : amount

  const html = `<!DOCTYPE html>
<html>
<body style="margin: 0; padding: 0; background: #f6f9fc;">
  <div style="font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; background: #f6f9fc; padding: 32px 12px;">
    <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 8px; padding: 36px 36px 28px; color: #32325d; font-size: 14px; line-height: 1.6; box-shadow: 0 1px 3px rgba(50,50,93,0.08);">
      <div style="margin-bottom: 26px;">
        <img src="${LOGO_URL}" alt="${company}" width="130" style="display: block; width: 130px; height: auto;" />
      </div>
      <div style="font-size: 26px; font-weight: 700; color: #32325d; letter-spacing: -0.3px; margin-bottom: 2px;">${headline}</div>
      <div style="font-size: 13px; color: #6b7c93; margin-bottom: 22px;">Invoice ${d.docNumber} · due ${d.dueDateFmt}</div>
      <p style="margin: 0 0 12px;">${hi}</p>
      <p style="margin: 0 0 6px;">${intro}</p>
      ${detailsCard}
      <p style="margin: 18px 0 0;">${closing}</p>
      <p style="margin: 24px 0 0;">Best regards,<br><strong>${company} Team</strong></p>
    </div>
    <div style="max-width: 520px; margin: 18px auto 0; text-align: center; color: #9aa7b8; font-size: 11px; line-height: 1.5;">
      ${company} · Questions? WhatsApp <a href="${WHATSAPP_LINK}" style="color: #6b7c93; text-decoration: none;">${WHATSAPP}</a>
    </div>
  </div>
</body>
</html>`

  return { subject, html }
}
