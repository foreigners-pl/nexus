'use server'

import { getAccess } from '@/lib/access'
import {
  rootFolderId, listFolder, findChildFolder, monthFolderCandidates, monthMatches,
  downloadFile, uploadFile, updateFileContent, getFileMeta, type DriveFile,
} from '@/lib/drive'
import { parseStatementText, parseStatementExpenses, type SaleRow, type ExpenseRow } from '@/lib/accounting/statement'
import { nameScore } from '@/lib/banking-match'
import { createClient } from '@/lib/supabase/server'
import { generateRegister } from '@/lib/accounting/register'

const MONTH_PL = [
  'styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec',
  'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień',
]

async function requireAdmin() {
  const access = await getAccess()
  if (!access?.canAdmin) throw new Error('Admin access required')
}

async function yearFolder(year: number): Promise<DriveFile | null> {
  // The configured root may BE the year folder ('Invoice- 2026') — use it
  // directly when the year matches; otherwise look for a year child.
  const root = await getFileMeta(rootFolderId())
  if (root?.name?.includes(String(year))) return root
  return findChildFolder(rootFolderId(), [String(year)])
}

async function monthFolder(year: number, month: number): Promise<DriveFile | null> {
  const yf = await yearFolder(year)
  if (!yf) return null
  const items = await listFolder(yf.id)
  return items.find(i => i.mimeType === 'application/vnd.google-apps.folder' && monthMatches(i.name, year, month)) ?? null
}

/** Friendly "nothing here" error naming the folders that do exist. */
async function noFolderMsg(year: number, month: number): Promise<string> {
  const yf = await yearFolder(year)
  if (!yf) {
    const top = await listFolder(rootFolderId())
    const years = top.filter(f => f.mimeType === 'application/vnd.google-apps.folder').map(f => f.name)
    return `No ${year} folder in Drive — the root contains: ${years.join(', ') || 'nothing'}`
  }
  const kids = await listFolder(yf.id)
  const names = kids.filter(f => f.mimeType === 'application/vnd.google-apps.folder').map(f => f.name)
  return `No ${MONTH_PL[month - 1]} folder inside ${year} — it contains: ${names.join(', ') || 'nothing'}. Create a "${MONTH_PL[month - 1]}" or "${String(month).padStart(2, '0')}" folder there and drop the month's files in.`
}

// ---------------------------------------------------------------------------

export interface AccountingYear { name: string; months: string[] }

export async function listAccountingYears(): Promise<AccountingYear[]> {
  await requireAdmin()
  const rootMeta = await getFileMeta(rootFolderId())
  if (rootMeta && /20\d{2}/.test(rootMeta.name)) {
    const kids = await listFolder(rootMeta.id)
    return [{
      name: rootMeta.name,
      months: kids.filter(k => k.mimeType === 'application/vnd.google-apps.folder').map(k => k.name),
    }]
  }
  const years = (await listFolder(rootFolderId()))
    .filter(f => f.mimeType === 'application/vnd.google-apps.folder' && /^\d{4}$/.test(f.name))
    .sort((a, b) => b.name.localeCompare(a.name))
  const out: AccountingYear[] = []
  for (const y of years) {
    const kids = await listFolder(y.id)
    out.push({
      name: y.name,
      months: kids.filter(k => k.mimeType === 'application/vnd.google-apps.folder').map(k => k.name),
    })
  }
  return out
}

export interface MonthDoc extends DriveFile { kind: 'statement' | 'register' | 'invoice' | 'other' }

function classify(f: DriveFile): MonthDoc['kind'] {
  const n = f.name.toLowerCase()
  if (/\.xlsx$/.test(n)) {
    if (/ewidencja|sprzeda|register/.test(n)) return 'register'
    return 'other'
  }
  if (/wycia|statement|\d{4}_\d{8}|_8097/.test(n)) return 'statement'
  if (/\.pdf$/.test(n)) return 'invoice'
  return 'other'
}

export interface MonthScan {
  expenses: ExpenseRow[]
  docs: MonthDoc[]
  sales: SaleRow[]
  statementFound: boolean
  templateAvailable: boolean
  folderName: string
}

export async function scanAccountingMonth(year: number, month: number): Promise<MonthScan | { error: string }> {
  try {
    return await scanMonth(year, month)
  } catch (e: any) {
    return { error: e.message || 'Scan failed' }
  }
}

async function scanMonth(year: number, month: number): Promise<MonthScan> {
  await requireAdmin()
  const mf = await monthFolder(year, month)
  if (!mf) throw new Error(await noFolderMsg(year, month))

  const files = await listFolder(mf.id)
  const docs: MonthDoc[] = files
    .filter(f => f.mimeType !== 'application/vnd.google-apps.folder')
    .map(f => ({ ...f, kind: classify(f) }))
    .sort((a, b) => a.name.localeCompare(b.name))

  // parse the bank statement → sale candidates
  let sales: SaleRow[] = []
  let expenses: ExpenseRow[] = []
  const stmt = docs.find(d => d.kind === 'statement')
  if (stmt) {
    const buf = await downloadFile(stmt.id)
    const { extractText } = await import('unpdf')
    const { text } = await extractText(new Uint8Array(buf))
    const flat = Array.isArray(text) ? text.join('\n') : text
    sales = parseStatementText(flat)
    expenses = parseStatementExpenses(flat)
  }

  // Match bank-transfer credits against invoices in Nexus. An invoice covers
  // one payment of the same gross (amount minus discount); greedy one-to-one
  // consumption so N identical invoices cover exactly N identical payments.
  // Stripe payouts are aggregated batches — never matchable, excluded.
  try {
    const supabase = await createClient()
    const { data: invs } = await supabase
      .from('invoices')
      .select('id, invoice_name, amount, discount_amount, status, bill_to')
      .neq('status', 'cancelled')
    // same-gross invoices form a pool; within a pool prefer the one whose
    // bill-to name matches the payer, so the bracket names the right installment
    const pool = new Map<number, { invName: string | null; payerName: string }[]>()
    for (const inv of invs || []) {
      const cents = Math.round(((inv.amount || 0) - (inv.discount_amount || 0)) * 100)
      const arr = pool.get(cents) || []
      arr.push({ invName: inv.invoice_name || null, payerName: (inv.bill_to as any)?.name || '' })
      pool.set(cents, arr)
    }
    for (const sale of sales) {
      if (sale.channel !== 'Bank') continue
      const cents = Math.round(sale.gross * 100)
      const arr = pool.get(cents)
      if (arr && arr.length > 0) {
        let pickIdx = 0
        if (sale.payer) {
          let best = 0
          arr.forEach((e, i) => {
            const sc = nameScore(sale.payer, e.payerName)
            if (sc > best) { best = sc; pickIdx = i }
          })
        }
        const [picked] = arr.splice(pickIdx, 1)
        sale.missingInvoice = false
        if (picked.invName) {
          sale.installmentName = picked.invName
          // "Payer – service" → "Payer (installment) – service"
          sale.description = sale.description.includes(' – ')
            ? sale.description.replace(' – ', ` (${picked.invName}) – `)
            : `${sale.description} (${picked.invName})`
        }
      } else {
        sale.missingInvoice = true
      }
    }
  } catch {
    // matching is informational — never break the scan over it
  }

  // Stripe payouts: match each payout to online invoices paid a few days
  // before it landed — the payout is the same money minus Stripe's fee.
  // Only tag when exactly one candidate fits, ambiguity stays untagged.
  try {
    const supabase2 = await createClient()
    const { data: paidOnline } = await supabase2
      .from('invoices')
      .select('invoice_name, amount, discount_amount, paid_at, bill_to')
      .eq('status', 'paid')
      .not('paid_at', 'is', null)
    for (const sale of sales) {
      if (sale.channel !== 'Stripe' || !paidOnline?.length) continue
      const saleDate = sale.date.split('.').reverse().join('-') // DD.MM.YYYY → YYYY-MM-DD
      const saleT = new Date(saleDate).getTime()
      const cands = paidOnline.filter(inv => {
        const gross = (inv.amount || 0) - (inv.discount_amount || 0)
        const paidT = new Date(inv.paid_at).getTime()
        const daysBefore = (saleT - paidT) / 86400000
        const feePct = gross > 0 ? (gross - sale.gross) / gross : 1
        return daysBefore >= 0.5 && daysBefore <= 8 && feePct >= 0 && feePct < 0.05
      })
      if (cands.length === 1 && cands[0].invoice_name) {
        sale.installmentName = cands[0].invoice_name
        sale.description = sale.description.includes(' – ')
          ? sale.description.replace(' – ', ` (${cands[0].invoice_name}) – `)
          : `${sale.description} (${cands[0].invoice_name})`
      }
    }
  } catch {
    // same rule — informational only
  }

  // Expenses ↔ vendor invoice PDFs in the month folder. Each doc's text is
  // mined for money amounts; an expense is documented when some invoice
  // contains its exact gross. Vendor invoices vary wildly — exact-amount
  // matching is the only rule that doesn't guess wrong.
  try {
    const invoiceDocs = docs.filter(d => d.kind === 'invoice')
    const docAmounts: { name: string; cents: Set<number> }[] = []
    for (const d of invoiceDocs) {
      try {
        const buf = await downloadFile(d.id)
        const { extractText } = await import('unpdf')
        const { text } = await extractText(new Uint8Array(buf))
        const flatText = (Array.isArray(text) ? text.join(' ') : text).replace(/ /g, ' ')
        const cents = new Set<number>()
        for (const m of flatText.matchAll(/(\d[\d .]*[.,]\d{2})/g)) {
          const v = parseFloat(m[1].replace(/[\s.]/g, '').replace(',', '.'))
          if (isFinite(v) && v > 0) cents.add(Math.round(v * 100))
        }
        docAmounts.push({ name: d.name, cents })
      } catch { /* unreadable pdf — skip */ }
    }
    for (const exp of expenses) {
      const c = Math.round(exp.gross * 100)
      const hit = docAmounts.find(d => d.cents.has(c))
      exp.documented = !!hit
      exp.docName = hit?.name || null
    }
  } catch {
    // informational only — never break the scan
  }

  const templateAvailable = !!(await findTemplate(year, month, docs))
  return { docs, sales, expenses, statementFound: !!stmt, templateAvailable, folderName: mf.name }
}

/** Template xlsx to clone — prefer a register already sitting in the target
 *  month folder, else walk back through previous months for the last one. */
async function findTemplate(year: number, month: number, docs: MonthDoc[]): Promise<DriveFile | null> {
  const here = docs.find(d => d.kind === 'register')
  if (here) return here
  let y = year, m = month - 1
  for (let i = 0; i < 14; i++) {
    if (m === 0) { m = 12; y-- }
    const mf = await monthFolder(y, m)
    if (mf) {
      const files = await listFolder(mf.id)
      const reg = files
        .filter(f => /\.xlsx$/i.test(f.name) && /ewidencja|sprzeda|register/i.test(f.name))
        .sort((a, b) => (b.modifiedTime ?? '').localeCompare(a.modifiedTime ?? ''))[0]
      if (reg) return reg
    }
    m--
  }
  return null
}

export interface GenerateResult {
  fileName: string
  driveFileId: string
  rowCount: number
  totalGross: number
}

export async function generateAccountingRegister(
  year: number, month: number, sales: SaleRow[],
): Promise<GenerateResult | { error: string }> {
  try {
    return await generateRegisterImpl(year, month, sales)
  } catch (e: any) {
    return { error: e.message || 'Generation failed' }
  }
}

async function generateRegisterImpl(
  year: number, month: number, sales: SaleRow[],
): Promise<GenerateResult> {
  await requireAdmin()
  const mf = await monthFolder(year, month)
  if (!mf) throw new Error(await noFolderMsg(year, month))

  const files = await listFolder(mf.id)
  const docs = files.map(f => ({ ...f, kind: classify(f) }))
  const template = await findTemplate(year, month, docs)
  if (!template) throw new Error('No register xlsx found in this or previous months to use as a template')

  const buf = await downloadFile(template.id)
  const included = sales.filter(s => s.include !== false)
  const out = await generateRegister(buf, year, month, included)

  const fileName = `${MONTH_PL[month - 1]} ${year} - Ewidencja sprzedaży BEZ KASY FISKALNEJ z VAT.xlsx`

  // Service accounts can't own new files on My Drive (no storage quota).
  // If the month folder already holds a register xlsx — the workflow is
  // "copy last month's file in, then fill it" — write into it in place
  // (the template bytes were downloaded above, so overwriting is safe).
  // Otherwise try a fresh upload (works on Shared Drives).
  const existing = docs.find(d => d.kind === 'register')
  let saved: DriveFile
  if (existing) {
    saved = await updateFileContent(existing.id, fileName, out)
  } else {
    try {
      saved = await uploadFile(mf.id, fileName, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', out)
    } catch (e: any) {
      if (/storage quota|Insufficient permissions/i.test(e.message || '')) {
        throw new Error(
          "Can't create the file — service accounts have no Drive storage. " +
          "Copy last month's register xlsx into this month's folder, then generate again (it will be overwritten in place)."
        )
      }
      throw e
    }
  }

  return {
    fileName,
    driveFileId: saved.id,
    rowCount: included.length,
    totalGross: Math.round(included.reduce((a, s) => a + s.gross, 0) * 100) / 100,
  }
}
