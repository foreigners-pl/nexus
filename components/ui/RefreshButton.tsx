'use client'

import { RotateCw } from 'lucide-react'

/** Hard-reloads the page — the app's data is client-fetched, so a full
    reload is the only reliable refresh. */
export function RefreshButton({ className = '' }: { className?: string }) {
  return (
    <button
      onClick={() => window.location.reload()}
      className={`w-10 h-10 rounded-xl flex items-center justify-center text-[hsl(var(--color-text-secondary))] hover:bg-[hsl(var(--color-surface-hover))] active:bg-[hsl(var(--color-surface-active))] ${className}`}
      aria-label="Refresh"
      title="Refresh"
    >
      <RotateCw className="w-5 h-5" />
    </button>
  )
}
