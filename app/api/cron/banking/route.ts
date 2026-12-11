import { NextRequest, NextResponse } from 'next/server'
import { syncBankTransactions } from '@/app/actions/banking'

// Bank sync cron — pulls incoming transfers and auto-matches them against
// open invoices. Runs every few hours; overlap is harmless because storage
// dedupes on the bank's own entry references.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  const auth = req.headers.get('authorization')
  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const result = await syncBankTransactions().catch((e: Error) => ({ error: e.message }))
  return NextResponse.json({ ok: true, result })
}
