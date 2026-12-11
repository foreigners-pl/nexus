// Enable Banking API client — server-only. Auth is a JWT signed with the
// application's RSA private key (RS256), sent as a bearer token.
import { readFileSync } from 'fs'
import path from 'path'
import crypto from 'crypto'

const BASE = 'https://api.enablebanking.com'
const APP_ID = process.env.ENABLE_BANKING_APP_ID!
const KEY_PATH = process.env.ENABLE_BANKING_KEY_PATH || '.secrets/enable-banking.pem'

let cachedKey: string | null = null
function privateKey(): string {
  if (!cachedKey) {
    // Vercel has no key file on disk — the PEM rides in an env var there.
    const fromEnv = process.env.ENABLE_BANKING_PRIVATE_KEY
    cachedKey = fromEnv
      ? fromEnv.split('\\n').join('\n')
      : readFileSync(path.join(process.cwd(), KEY_PATH), 'utf8')
  }
  return cachedKey
}

const b64u = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')

export function bankingJwt(ttlSeconds = 3600): string {
  const now = Math.floor(Date.now() / 1000)
  const unsigned = `${b64u({ typ: 'JWT', alg: 'RS256', kid: APP_ID })}.${b64u({
    iss: 'enablebanking.com',
    aud: 'api.enablebanking.com',
    iat: now,
    exp: now + ttlSeconds,
  })}`
  const sig = crypto.createSign('RSA-SHA256').update(unsigned).sign(privateKey(), 'base64url')
  return `${unsigned}.${sig}`
}

export async function ebApi<T = any>(p: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${p}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${bankingJwt()}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    const err: any = new Error(`Enable Banking ${res.status}: ${text.slice(0, 300)}`)
    err.status = res.status
    throw err
  }
  return res.json()
}

/** Start the consent flow — returns the URL the user must be redirected to. */
export async function startBankAuth(redirectUrl: string, aspspName = 'Erste Bank Polska', country = 'PL') {
  const validUntil = new Date(Date.now() + 179 * 24 * 3600 * 1000).toISOString()
  return ebApi<{ url: string; authorization_id: string }>('/auth', {
    method: 'POST',
    body: JSON.stringify({
      access: { valid_until: validUntil },
      aspsp: { name: aspspName, country },
      state: crypto.randomUUID(),
      redirect_url: redirectUrl,
      psu_type: 'business',
    }),
  })
}

export interface BankAccount {
  uid: string
  iban?: string
  currency?: string
  name?: string
  [k: string]: any
}

export interface BankSession {
  session_id: string
  accounts: BankAccount[]
  aspsp: { name: string; country: string }
  access: { valid_until?: string }
}

/** Exchange the redirect code for a data-access session. */
export async function createBankSession(code: string): Promise<BankSession> {
  return ebApi('/sessions', { method: 'POST', body: JSON.stringify({ code }) })
}

export interface EbTransaction {
  entry_reference?: string
  transaction_amount: { amount: string; currency: string }
  credit_debit_indicator: 'CRDT' | 'DBIT'
  status?: string
  booking_date?: string
  value_date?: string
  debtor?: { name?: string }
  debtor_account?: { iban?: string }
  creditor?: { name?: string }
  remittance_information?: string[]
  reference_number?: string
}

/** Fetch transactions newest-first-ish; follows continuation keys up to a cap. */
export async function fetchTransactions(accountUid: string, dateFrom?: string): Promise<EbTransaction[]> {
  const all: EbTransaction[] = []
  let continuation: string | null = null
  for (let page = 0; page < 10; page++) {
    const params = new URLSearchParams()
    if (dateFrom) params.set('date_from', dateFrom)
    if (continuation) params.set('continuation_key', continuation)
    const qs = params.toString()
    const data: any = await ebApi(`/accounts/${accountUid}/transactions${qs ? `?${qs}` : ''}`)
    all.push(...(data.transactions || []))
    continuation = data.continuation_key || null
    if (!continuation) break
  }
  return all
}
