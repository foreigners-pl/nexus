// Unified invoice email templates — same look regardless of payment channel.
// Three states: first send, reminder before due date, overdue notice.
// The payment slot carries the Stripe link when paying online, bank details otherwise.

export interface InvoiceEmailData {
  docNumber: string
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
    ? `<a href="${d.paymentLink}" style="display: inline-block; background: #2563eb; color: #ffffff; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px;">Pay ${amount} online</a>`
    : ''

  const row = (label: string, value: string) => `
        <tr>
          <td style="padding: 4px 24px 4px 0; color: #8a8f98; vertical-align: top;">${label}</td>
          <td style="padding: 4px 0;"><strong>${value}</strong></td>
        </tr>`

  // Stripe — the button is the whole payment story. Bank — the transfer
  // details a bank transfer actually needs: recipient, account, title, amount.
  const detailsCard = d.paymentLink
    ? `
    <div style="margin: 20px 0; border: 1px solid #e5e7eb; border-radius: 10px; padding: 20px 18px; background: #fafafa;">
      ${payButton}
    </div>`
    : `
    <div style="margin: 20px 0; border: 1px solid #e5e7eb; border-radius: 10px; padding: 16px 18px; background: #fafafa;">
      <table style="border-collapse: collapse; font-size: 14px;">
        ${row('Amount', amount)}
        ${row('Payment title', d.docNumber)}
        ${d.bank?.accountHolder || d.companyName ? row('Recipient', d.bank?.accountHolder || d.companyName) : ''}
        ${d.bank?.bankName ? row('Bank', d.bank.bankName) : ''}
        ${d.bank?.bankAccount ? `<tr>
          <td style="padding: 4px 24px 4px 0; color: #8a8f98; vertical-align: top;">Account number</td>
          <td style="padding: 4px 0;"><strong style="font-family: monospace; letter-spacing: 0.5px;">${d.bank.bankAccount}</strong></td>
        </tr>` : ''}
        ${d.bank?.swift ? row('SWIFT', d.bank.swift) : ''}
      </table>
    </div>`

  let subject: string
  let intro: string
  let closing: string

  if (kind === 'initial') {
    subject = `Invoice ${d.docNumber} from ${company} – Due ${d.dueDateFmt}`
    intro = `Please find your invoice <strong>${d.docNumber}</strong> for <strong>${amount}</strong> from ${company}. The full invoice is attached below — here is a summary of the payment details:`
    closing = `Please complete the payment by <strong>${d.dueDateFmt}</strong>. If you have any questions or need assistance with the payment, feel free to message us on WhatsApp at <a href="${WHATSAPP_LINK}" style="color: #2563eb; text-decoration: none;"><strong>${WHATSAPP}</strong></a>.`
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
    closing = `If you've already sent the payment, thank you and please disregard this message. If you have any questions or need to share payment confirmation, reach out to us on WhatsApp at <a href="${WHATSAPP_LINK}" style="color: #2563eb; text-decoration: none;"><strong>${WHATSAPP}</strong></a>.`
  } else {
    subject = `Overdue notice: Invoice ${d.docNumber} is ${days} day${days === 1 ? '' : 's'} past due – ${company}`
    intro = `Your payment of <strong>${amount}</strong> (Invoice ${d.docNumber}) is currently <strong style="color: #dc2626;">${days} day${days === 1 ? '' : 's'} late</strong>, as the due date was ${d.dueDateFmt}. Please settle the balance as soon as possible — the full invoice is attached below, and here is a summary of the payment details:`
    closing = `Please note that if the payment is not received, your case with ${company} may be suspended until the overdue balance is cleared. If you've already made the payment or need to discuss your schedule, please message us on WhatsApp at <a href="${WHATSAPP_LINK}" style="color: #2563eb; text-decoration: none;"><strong>${WHATSAPP}</strong></a> and let us know.`
  }

  const html = `<!DOCTYPE html>
<html>
<body style="margin: 0; padding: 0; background: #ffffff;">
  <div style="font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; max-width: 560px; padding: 28px 24px; color: #1f2937; font-size: 14px; line-height: 1.65;">
    <div style="margin-bottom: 24px;">
      <span style="display: inline-block; background: #ffffff; padding: 6px 10px; border-radius: 6px;">
        <img src="${LOGO_URL}" alt="${company}" width="150" style="display: block; width: 150px; height: auto;" />
      </span>
    </div>
    <p style="margin: 0 0 14px;">${hi}</p>
    <p style="margin: 0 0 4px;">${intro}</p>
    ${detailsCard}
    <p style="margin: 0 0 14px;">${closing}</p>
    <p style="margin: 28px 0 0; color: #1f2937;">Best regards,<br><strong>${company} Team</strong></p>
  </div>
</body>
</html>`

  return { subject, html }
}
