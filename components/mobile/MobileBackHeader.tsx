'use client'


import { ChevronLeft } from 'lucide-react'
import { usePaneBack } from '@/lib/panes'
import { useSmartBack } from '@/lib/use-smart-back'

export function MobileBackHeader({ title, backHref }: { title: string; backHref?: string }) {
  const paneBack = usePaneBack()

  const smartBack = useSmartBack(backHref ?? '/home')
  const back = (
    <button
      onClick={paneBack ?? smartBack}
      className="w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-[hsl(var(--color-text-secondary))] active:bg-[hsl(var(--color-surface-hover))]"
      aria-label="Back"
    >
      <ChevronLeft className="w-6 h-6" />
    </button>
  )

  return (
    <div className="flex items-center gap-2 mb-4">
      {back}
      <h2 className="text-lg font-semibold text-[hsl(var(--color-text-primary))]">{title}</h2>
    </div>
  )
}
