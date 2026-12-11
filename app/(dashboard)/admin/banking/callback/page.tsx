'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { handleBankCallback } from '@/app/actions/banking'
import { Loader2 } from 'lucide-react'
import { Suspense } from 'react'

function CallbackInner() {
  const router = useRouter()
  const params = useSearchParams()
  const [error, setError] = useState<string | null>(null)
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true
    const code = params.get('code')
    if (!code) { setError('No authorization code in the redirect'); return }
    handleBankCallback(code).then(r => {
      if ('error' in r && r.error) setError(r.error)
      else router.replace('/admin/banking')
    })
  }, [])

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-3 text-[hsl(var(--color-text-secondary))]">
      {error ? (
        <p className="text-sm text-red-400 max-w-md text-center">{error}</p>
      ) : (
        <>
          <Loader2 className="w-6 h-6 animate-spin" />
          <p className="text-sm">Connecting the bank account…</p>
        </>
      )}
    </div>
  )
}

export default function BankCallbackPage() {
  return (
    <Suspense>
      <CallbackInner />
    </Suspense>
  )
}
