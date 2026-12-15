import { GoogleGenAI, Type } from '@google/genai'

/**
 * AI adjudication for proposed bank-transfer → installment matches.
 *
 * The candidate set is generated deterministically (exact amount, unpaid
 * installment, client-name containment) — the AI never invents candidates,
 * it only picks the plausible one within the constrained set or rejects all.
 * Any failure returns null and the caller falls back to strict rules.
 */

export interface AiCandidate {
  installment_id: string
  case_id: string
  client_name: string
  case_code: string
  installment_name: string | null
  amount: number
  due_date: string | null
  name_score: number
}

export interface AiVerdict {
  installment_id: string | null
  rationale: string
}

const MODELS = [
  process.env.GEMINI_MODEL,
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
].filter((m): m is string => !!m)

export async function adjudicateMatch(
  txn: { debtor_name: string | null; remittance: string | null; amount: number; booking_date: string | null },
  candidates: AiCandidate[],
): Promise<AiVerdict | null> {
  const key = process.env.GEMINI_API_KEY
  if (!key || !candidates.length) return null

  const prompt = [
    `Bank transfer received:`,
    `- Sender: ${txn.debtor_name || 'unknown'}`,
    `- Title/remittance: ${txn.remittance || '(none)'}`,
    `- Amount: ${txn.amount} PLN`,
    `- Date: ${txn.booking_date || 'unknown'}`,
    ``,
    `Candidate unpaid installments (same exact amount, client name resembles sender):`,
    ...candidates.map((c, i) =>
      `${i + 1}. id=${c.installment_id} client="${c.client_name}" case=${c.case_code} installment="${c.installment_name || 'unnamed'}" amount=${c.amount} due=${c.due_date || 'no date'}`
    ),
    ``,
    `Is this transfer plausibly the payment for one of these installments?`,
    `Consider: bank sender names are often uppercase, word-order flipped, and have street addresses appended.`,
    `The remittance title may mention the service, installment number, or case reference.`,
    `If none fit — e.g. the sender is clearly a different person or an unrelated company — reject all.`,
  ].join('\n')

  let lastErr: any
  for (const model of MODELS) {
    try {
      const ai = new GoogleGenAI({ apiKey: key })
      const res = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              installment_id: { type: Type.STRING, description: 'The id of the matching installment, or empty string if none' },
              rationale: { type: Type.STRING, description: 'One sentence explaining the decision, for the confirming staff member' },
            },
            required: ['installment_id', 'rationale'],
          },
        },
      })
      const text = res.text || ''
      const parsed = JSON.parse(text)
      const picked = typeof parsed.installment_id === 'string' && parsed.installment_id
        ? candidates.find(c => c.installment_id === parsed.installment_id)
        : null
      return {
        installment_id: picked?.installment_id || null,
        rationale: String(parsed.rationale || '').slice(0, 300),
      }
    } catch (e: any) {
      lastErr = e
      if (!/not found|no longer|does not exist|not supported|high demand|unavailable|overloaded/i.test(e?.message || '')) {
        console.error('[banking-ai] adjudication failed:', e?.message)
        return null
      }
    }
  }
  console.error('[banking-ai] no model available:', lastErr?.message)
  return null
}
