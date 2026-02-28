'use client'

import { useTransition } from 'react'
import Link from 'next/link'
import { Pencil, CheckCircle, Trash2, Zap, Loader2 } from 'lucide-react'
import { markAsSold, deleteListing } from '@/app/oglas/actions'

interface OwnerActionsProps {
  listingId: number
  listingSlug: string
  isSold: boolean
}

export default function OwnerActions({ listingId, listingSlug, isSold }: OwnerActionsProps) {
  const [pendingSold, startSold] = useTransition()
  const [pendingDelete, startDelete] = useTransition()

  const handleMarkSold = () => {
    if (!confirm('Označiti oglas kao prodat?')) return
    startSold(async () => {
      const result = await markAsSold(listingId)
      if (result.error) alert(result.error)
      else window.location.reload()
    })
  }

  const handleDelete = () => {
    if (!confirm('Da li ste sigurni da želite da obrišete oglas? Ova akcija je nepovratna.')) return
    startDelete(async () => {
      const result = await deleteListing(listingId, listingSlug)
      if (result?.error) alert(result.error)
    })
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-2">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
        Upravljanje oglasom
      </p>

      {/* Uredi */}
      <Link
        href={`/uredi-oglas/${listingId}`}
        className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-dark rounded-lg hover:bg-gray-100 transition-colors"
      >
        <Pencil size={16} className="text-gray-500" />
        Uredi oglas
      </Link>

      {/* Prodato */}
      {!isSold && (
        <button
          onClick={handleMarkSold}
          disabled={pendingSold}
          className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-dark rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
        >
          {pendingSold ? (
            <Loader2 size={16} className="animate-spin text-gray-500" />
          ) : (
            <CheckCircle size={16} className="text-green-600" />
          )}
          Označi kao prodato
        </button>
      )}

      {/* Promoviši */}
      <Link
        href={`/wallet?oglas=${listingId}`}
        className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-dark rounded-lg hover:bg-gray-100 transition-colors"
      >
        <Zap size={16} className="text-primary" />
        Promoviši oglas
      </Link>

      {/* Obriši */}
      <button
        onClick={handleDelete}
        disabled={pendingDelete}
        className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
      >
        {pendingDelete ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Trash2 size={16} />
        )}
        Obriši oglas
      </button>
    </div>
  )
}
