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
  bank?: { bankName?: string | null; bankAccount?: string | null } | null
  companyName: string
  firstSend: boolean
}

export type InvoiceEmailKind = 'initial' | 'reminder' | 'overdue'

const WHATSAPP = '+48 736 286 264'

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

  const paymentBlock = d.paymentLink
    ? `<p style="margin: 16px 0;">
         <a href="${d.paymentLink}" style="display: inline-block; background: #2563eb; color: #fff; padding: 10px 22px; border-radius: 8px; text-decoration: none; font-weight: 600;">Pay online</a><br>
         <span style="color: #888; font-size: 12px;">${d.paymentLink}</span>
       </p>`
    : d.bank?.bankAccount
      ? `<p style="margin: 16px 0; color: #444;">Bank transfer:<br>${d.bank.bankName || ''}<br><span style="font-family: monospace;">${d.bank.bankAccount}</span><br>Reference: ${d.docNumber}</p>`
      : ''

  const details = `
    <table style="margin: 16px 0; border-collapse: collapse; color: #333;">
      <tr><td style="padding: 2px 16px 2px 0; color: #888;">Amount due:</td><td><strong>${amount}</strong></td></tr>
      <tr><td style="padding: 2px 16px 2px 0; color: #888;">Due date:</td><td><strong>${d.dueDateFmt}</strong></td></tr>
    </table>`

  let subject: string
  let body: string

  if (kind === 'initial') {
    subject = `Invoice ${d.docNumber} from ${company} – Due ${d.dueDateFmt}`
    body = `
      <p>${hi}</p>
      <p>Please find your invoice <strong>${d.docNumber}</strong> for <strong>${amount}</strong> from ${company}.</p>
      ${details}
      ${paymentBlock}
      <p>Please complete the payment by <strong>${d.dueDateFmt}</strong>.</p>
      <p>If you have any questions or need assistance with the payment, feel free to message us on WhatsApp at <strong>${WHATSAPP}</strong>.</p>`
  } else if (kind === 'reminder') {
    const dueIn = !d.dueDateIso
      ? 'is due for payment'
      : days === 0
        ? 'is due <strong>today</strong>'
        : `is due in <strong>${days} day${days === 1 ? '' : 's'}</strong>, on ${d.dueDateFmt}`
    subject = `Reminder: Invoice ${d.docNumber}${d.dueDateIso ? ` due in ${days} day${days === 1 ? '' : 's'}` : ''} – ${company}`
    body = `
      <p>${hi}</p>
      <p>This is a friendly reminder that your payment of <strong>${amount}</strong> (Invoice ${d.docNumber}) ${dueIn}.</p>
      ${details}
      ${paymentBlock}
      <p>If you have already sent the payment, thank you and please disregard this message. If you have any questions or need to share payment confirmation, reach out to us on WhatsApp at <strong>${WHATSAPP}</strong>.</p>`
  } else {
    subject = `Overdue notice: Invoice ${d.docNumber} is ${days} day${days === 1 ? '' : 's'} past due – ${company}`
    body = `
      <p>${hi}</p>
      <p>Your payment of <strong>${amount}</strong> (Invoice ${d.docNumber}) is currently <strong style="color: #dc2626;">${days} day${days === 1 ? '' : 's'} late</strong>, as the due date was ${d.dueDateFmt}.</p>
      ${details}
      ${paymentBlock}
      <p>Please settle this balance as soon as possible. Note that if payment is not received, your case with ${company} may be suspended until the overdue balance is cleared.</p>
      <p>If you have already made the payment or need to discuss your schedule, please message us on WhatsApp at <strong>${WHATSAPP}</strong> and let us know.</p>`
  }

  const html = `
    <div style="font-family: -apple-system, Segoe UI, Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #222;">
      <h2 style="margin: 0 0 16px;">${company}</h2>
      ${body}
      <p style="margin-top: 24px;">Best regards,<br>${company} Team</p>
    </div>`

  return { subject, html }
}
