'use client'

import { useTransition } from 'react'
import Link from 'next/link'
import { Pencil, CheckCircle, Trash2, Zap, Loader2 } from 'lucide-react'
import { markAsSold, deleteListing } from '@/app/oglas/actions'

interface OwnerActionsProps {
  listingId: number
  isSold: boolean
}

export default function OwnerActions({ listingId, isSold }: OwnerActionsProps) {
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
      const result = await deleteListing(listingId)
      if (result?.error) alert(result.error)
    })
  }

  return (
    <div className="border-t border-[#EBEBEB] pt-5 mt-1">
      <p className="text-[11px] font-semibold text-[#717171] uppercase tracking-[0.05em] mb-3">
        Upravljanje oglasom
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Link
          href={`/uredi-oglas/${listingId}`}
          className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1A1A1A] border border-[#EBEBEB] rounded-lg hover:border-[#1A1A1A] transition-colors"
        >
          <Pencil size={15} />
          Uredi
        </Link>

        {!isSold && (
          <button
            onClick={handleMarkSold}
            disabled={pendingSold}
            className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1A1A1A] border border-[#EBEBEB] rounded-lg hover:border-[#1A1A1A] transition-colors disabled:opacity-50"
          >
            {pendingSold ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <CheckCircle size={15} className="text-green-600" />
            )}
            Prodato
          </button>
        )}

        <Link
          href={`/wallet?oglas=${listingId}`}
          className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#E86517] border border-[#E86517] rounded-lg hover:bg-[#FFF5F0] transition-colors"
        >
          <Zap size={15} />
          Promoviši
        </Link>

        <button
          onClick={handleDelete}
          disabled={pendingDelete}
          className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#EF4444] border border-[#EF4444] rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
        >
          {pendingDelete ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Trash2 size={15} />
          )}
          Obriši
        </button>
      </div>
    </div>
  )
}
