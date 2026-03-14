'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpCircle,
  ArrowDownCircle,
  RotateCcw,
  ExternalLink,
} from 'lucide-react'
import clsx from 'clsx'
import type { AdminWalletTransaction } from './page'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('sr-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatRsd(amount: number): string {
  return new Intl.NumberFormat('sr-RS', {
    style: 'currency',
    currency: 'RSD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

const TYPE_LABELS: Record<string, string> = {
  deposit: 'Uplata',
  promotion_purchase: 'Kupovina promocije',
  refund: 'Povrat',
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
  deposit: <ArrowUpCircle size={14} className="text-green-600" />,
  promotion_purchase: <ArrowDownCircle size={14} className="text-red-500" />,
  refund: <RotateCcw size={14} className="text-blue-500" />,
}

const STATUS_LABELS: Record<string, string> = {
  completed: 'Završen',
  pending: 'Na čekanju',
  failed: 'Neuspešan',
}

// ─── Glavna komponenta ────────────────────────────────────────────────────────

export default function WalletTable({
  transactions,
  total,
  page,
  pageSize,
  typeFilter,
  userFilter,
}: {
  transactions: AdminWalletTransaction[]
  total: number
  page: number
  pageSize: number
  typeFilter: string
  userFilter: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  const totalPages = Math.ceil(total / pageSize)

  function buildUrl(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(updates)) {
      if (value == null) params.delete(key)
      else params.set(key, value)
    }
    return `${pathname}?${params.toString()}`
  }

  const filterTabs = [
    { key: 'svi', label: 'Sve' },
    { key: 'deposit', label: 'Uplate' },
    { key: 'promotion_purchase', label: 'Kupovine' },
    { key: 'refund', label: 'Povrati' },
  ]

  return (
    <>
      {/* Filteri */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex gap-1">
          {filterTabs.map((tab) => (
            <Link
              key={tab.key}
              href={buildUrl({ type: tab.key === 'svi' ? null : tab.key, page: null })}
              className={clsx(
                'px-3 py-1.5 text-xs font-medium rounded-lg transition-colors',
                typeFilter === tab.key
                  ? 'bg-primary text-white'
                  : 'text-gray-500 hover:bg-gray-100'
              )}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        {userFilter && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">
              Filtrirano po korisniku
            </span>
            <Link
              href={buildUrl({ user: null, page: null })}
              className="text-xs text-primary hover:underline"
            >
              Poništi filter
            </Link>
          </div>
        )}

        <span className="text-sm text-gray-500 whitespace-nowrap sm:ml-auto">
          Ukupno:{' '}
          <strong className="text-dark">{total.toLocaleString('sr-RS')}</strong> transakcija
        </span>
      </div>

      {/* Tabela */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {transactions.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-16">
            Nema transakcija za prikazivanje.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">
                  <th className="px-4 py-3 font-semibold">Korisnik</th>
                  <th className="px-4 py-3 font-semibold text-right">Iznos</th>
                  <th className="px-4 py-3 font-semibold">Tip</th>
                  <th className="px-4 py-3 font-semibold">Opis</th>
                  <th className="px-4 py-3 font-semibold">Oglas</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Datum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50/70 transition-colors">
                    {/* Korisnik */}
                    <td className="px-4 py-3">
                      <div className="min-w-0">
                        <Link
                          href={buildUrl({ user: tx.user_id, page: null })}
                          className="font-medium text-dark hover:text-primary transition-colors max-w-[160px] truncate block"
                          title={`Filtriraj po: ${tx.user_name}`}
                        >
                          {tx.user_name}
                        </Link>
                        <p className="text-xs text-gray-400 truncate max-w-[160px]">{tx.user_email}</p>
                      </div>
                    </td>

                    {/* Iznos */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span
                        className={clsx(
                          'font-semibold',
                          tx.amount > 0 ? 'text-green-600' : 'text-red-500'
                        )}
                      >
                        {tx.amount > 0 ? '+' : ''}{formatRsd(tx.amount)}
                      </span>
                    </td>

                    {/* Tip */}
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                        {TYPE_ICONS[tx.type] ?? null}
                        {TYPE_LABELS[tx.type] ?? tx.type}
                      </span>
                    </td>

                    {/* Opis */}
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-600 max-w-[200px] truncate block" title={tx.description ?? ''}>
                        {tx.description || '—'}
                      </span>
                    </td>

                    {/* Oglas */}
                    <td className="px-4 py-3">
                      {tx.listing_id && tx.listing_slug ? (
                        <Link
                          href={`/oglas/${tx.listing_slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline max-w-[140px] truncate"
                          title={tx.listing_title ?? ''}
                        >
                          {tx.listing_title ?? `#${tx.listing_id}`}
                          <ExternalLink size={10} />
                        </Link>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      {tx.status ? (
                        <span
                          className={clsx(
                            'inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full',
                            tx.status === 'completed' && 'bg-green-100 text-green-700',
                            tx.status === 'pending' && 'bg-yellow-100 text-yellow-700',
                            tx.status === 'failed' && 'bg-red-100 text-red-700'
                          )}
                        >
                          {STATUS_LABELS[tx.status] ?? tx.status}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </td>

                    {/* Datum */}
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-400">
                      {formatDate(tx.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Paginacija */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-gray-500">
            Stranica <strong>{page}</strong> od <strong>{totalPages}</strong>
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={buildUrl({ page: String(page - 1) })}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <ChevronLeft size={15} />
                Prethodna
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={buildUrl({ page: String(page + 1) })}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Sledeća
                <ChevronRight size={15} />
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  )
}
