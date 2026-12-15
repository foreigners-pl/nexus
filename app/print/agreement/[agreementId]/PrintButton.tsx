'use client'

import { Printer } from 'lucide-react'

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="inline-flex items-center rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-800 hover:bg-gray-50"
    >
      <Printer className="w-3.5 h-3.5 mr-1.5" />
      Print / save as PDF
    </button>
  )
}
