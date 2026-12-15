// Matching engine: bank transfer → invoice/installment.
//
// Strength ladder:
//   1. invoice number (FV/2026/12/0019) in the transfer title → certain, auto
//   2. exact amount + debtor name fuzzy-matching the client → strong, auto
//   3. exact amount with a single unpaid candidate → plausible, review
//   everything else → unmatched, review queue

export interface MatchCandidate {
  invoice: any
  score: 'invoice_number' | 'amount_name' | 'amount_only'
  detail: string
}

/** Strip Polish diacritics + case-fold for comparison. */
export function normalize(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/ą/g, 'a').replace(/ć/g, 'c').replace(/ę/g, 'e')
    .replace(/ł/g, 'l').replace(/ń/g, 'n').replace(/ó/g, 'o')
    .replace(/ś/g, 's').replace(/ź|ż/g, 'z')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Invoice numbers in free text, tolerant of sloppy typing:
 *  FV/2026/12/0019, fv 2026 12 0019, FV2026/12/0019, even without the FV prefix. */
export function extractInvoiceRefs(text: string): string[] {
  const refs: string[] = []
  const re = /(?:fv[\s./-]*)?(\d{4})[\s./-](\d{1,2})[\s./-](\d{2,5})(?![\d/])/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    refs.push(`FV/${m[1]}/${m[2].padStart(2, '0')}/${m[3].padStart(4, '0')}`)
  }
  return [...new Set(refs)]
}

/** Compare two person names — handles word-order flips and bank-style
 *  uppercase with extra tokens (addresses already stripped upstream). */
export function nameScore(a: string, b: string): number {
  const ta = new Set(normalize(a).split(' ').filter(w => w.length > 1))
  const tb = new Set(normalize(b).split(' ').filter(w => w.length > 1))
  if (!ta.size || !tb.size) return 0
  let hit = 0
  for (const t of ta) if (tb.has(t)) hit++
  return hit / Math.max(ta.size, tb.size)
}

/** Effective gross of an invoice — what the client actually pays. The amount
 *  IS the final due; discount_amount is display documentation reconstructing
 *  the pre-discount price, not a subtraction. */
export const invoiceGross = (inv: any) =>
  Math.round((Number(inv.amount) || 0) * 100) / 100

export function centsEq(a: number, b: number) {
  return Math.round(a * 100) === Math.round(b * 100)
}

// ---------------------------------------------------------------------------
// Suggestion engine helpers (transfer → unpaid installment proposals)

/** Address/noise tokens Polish banks append to sender names — useless for
 *  identity matching and inflate the token sets. */
const STREET_TOKENS = new Set([
  'ul', 'ulica', 'al', 'aleja', 'aleje', 'os', 'osiedle', 'pl', 'plac',
  'mieszkanie', 'lok', 'nr', 'm', 'piatro', 'pietro',
])

/** Meaningful alphabetic tokens of a name: length ≥ 3, no digits, no street
 *  noise. Used both to find candidate clients and to score containment. */
export function significantTokens(s: string): string[] {
  return normalize(s)
    .split(' ')
    .filter(w => w.length >= 3 && !/\d/.test(w) && !STREET_TOKENS.has(w))
}

/** Asymmetric containment: what fraction of the CLIENT's own name tokens
 *  appear in the sender's tokens. Robust against banks appending addresses,
 *  because extra sender tokens don't dilute the score.
 *  e.g. client "Mehdi EL Ouzren" vs sender "OUZREN EL MEHDI UL. MOZARTA 8/47" → 1.0 */
export function containmentScore(clientName: string, senderName: string): number {
  const clientTokens = new Set(significantTokens(clientName))
  if (!clientTokens.size) return 0
  const senderTokens = new Set(normalize(senderName).split(' ').filter(w => w.length > 1))
  let hit = 0
  for (const t of clientTokens) if (senderTokens.has(t)) hit++
  return hit / clientTokens.size
}
