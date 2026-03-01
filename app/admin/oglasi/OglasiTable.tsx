'use client'

import { useState, useRef, useTransition } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {
  ExternalLink,
  Pencil,
  CalendarDays,
  Zap,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  AlertTriangle,
} from 'lucide-react'
import clsx from 'clsx'
import type { AdminListing } from './page'
import {
  adminUpdateListingStatus,
  adminUpdateListingExpiry,
  adminUpdateListingPromotion,
  adminDeleteListing,
} from './actions'

// ─── Tipovi ───────────────────────────────────────────────────────────────────

type ModalState =
  | null
  | { type: 'delete'; id: number; title: string }
  | { type: 'duration'; id: number; title: string; currentExpiry: string | null }
  | {
      type: 'promotion'
      id: number
      title: string
      currentType: string | null
      currentUntil: string | null
    }

// ─── Konstante ────────────────────────────────────────────────────────────────

const STATUS_LABELS: Record<string, string> = {
  active: 'Aktivan',
  inactive: 'Pauziran',
  sold: 'Prodat',
  pending: 'Nacrt',
  rejected: 'Odbijen',
}

const STATUS_SELECT_CLASSES: Record<string, string> = {
  active: 'bg-green-100 text-green-800 border-green-200',
  inactive: 'bg-gray-100 text-gray-700 border-gray-200',
  sold: 'bg-blue-100 text-blue-800 border-blue-200',
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  rejected: 'bg-red-100 text-red-800 border-red-200',
}

const TABS = [
  { key: 'svi', label: 'Svi' },
  { key: 'aktivni', label: 'Aktivni' },
  { key: 'prodati', label: 'Prodati' },
  { key: 'pauzirani', label: 'Pauzirani' },
  { key: 'istekli', label: 'Istekli' },
  { key: 'nacrt', label: 'Nacrt' },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPrice(listing: AdminListing) {
  if (listing.price_on_request) return 'Po dogovoru'
  if (listing.price == null) return '—'
  return `${listing.price.toLocaleString('sr-RS')} ${listing.price_currency}`
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('sr-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function isExpired(listing: AdminListing) {
  return listing.expires_at != null && new Date(listing.expires_at) < new Date()
}

function toDateInputValue(iso: string | null | undefined) {
  if (!iso) return ''
  return new Date(iso).toISOString().split('T')[0]
}

function daysFromNow(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
}

// ─── Modalni overlay ──────────────────────────────────────────────────────────

function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="font-semibold text-dark">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

// ─── Modal: Potvrda brisanja ──────────────────────────────────────────────────

function DeleteModal({
  id,
  title,
  onClose,
  onConfirm,
}: {
  id: number
  title: string
  onClose: () => void
  onConfirm: (id: number) => Promise<void>
}) {
  const [loading, setLoading] = useState(false)

  async function handleConfirm() {
    setLoading(true)
    await onConfirm(id)
    setLoading(false)
  }

  return (
    <Modal title="Obriši oglas" onClose={onClose}>
      <div className="flex items-start gap-3 mb-6">
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
          <AlertTriangle size={18} className="text-red-600" />
        </div>
        <div>
          <p className="text-sm text-gray-700 mb-1.5">
            Da li ste sigurni da želite da obrišete ovaj oglas?
          </p>
          <p className="text-sm font-semibold text-dark line-clamp-2">{title}</p>
          <p className="text-xs text-gray-400 mt-1.5">Ova akcija je nepovratna.</p>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Otkaži
        </button>
        <button
          onClick={handleConfirm}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors"
        >
          {loading ? 'Brisanje...' : 'Obriši oglas'}
        </button>
      </div>
    </Modal>
  )
}

// ─── Modal: Custom trajanje ───────────────────────────────────────────────────

function DurationModal({
  id,
  title,
  currentExpiry,
  onClose,
  onSubmit,
}: {
  id: number
  title: string
  currentExpiry: string | null
  onClose: () => void
  onSubmit: (id: number, isoDate: string) => Promise<void>
}) {
  const [date, setDate] = useState(
    toDateInputValue(currentExpiry) || daysFromNow(30)
  )
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!date) return
    setLoading(true)
    await onSubmit(id, new Date(date + 'T23:59:59').toISOString())
    setLoading(false)
  }

  return (
    <Modal title="Produži trajanje oglasa" onClose={onClose}>
      <p className="text-sm text-gray-500 mb-4 line-clamp-1 font-medium">{title}</p>
      {currentExpiry && (
        <div className="text-xs text-gray-500 mb-4 p-2.5 bg-gray-50 rounded-lg border border-gray-100">
          Trenutno ističe:{' '}
          <span className="font-semibold text-gray-700">{formatDate(currentExpiry)}</span>
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Novi datum isteka
        </label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          min={new Date().toISOString().split('T')[0]}
          required
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        />
        {/* Brzi odabir */}
        <div className="flex gap-2 mt-2">
          {[7, 14, 30, 60, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDate(daysFromNow(d))}
              className="flex-1 text-xs px-2 py-1 rounded border border-gray-200 text-gray-600 hover:border-primary hover:text-primary transition-colors"
            >
              +{d}d
            </button>
          ))}
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Otkaži
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark disabled:opacity-60 transition-colors"
          >
            {loading ? 'Čuvanje...' : 'Sačuvaj trajanje'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ─── Modal: Custom promocija ──────────────────────────────────────────────────

function PromotionModal({
  id,
  title,
  currentType,
  currentUntil,
  onClose,
  onSubmit,
}: {
  id: number
  title: string
  currentType: string | null
  currentUntil: string | null
  onClose: () => void
  onSubmit: (id: number, type: string, until: string) => Promise<void>
}) {
  const [promoType, setPromoType] = useState<'featured' | 'bump'>(
    currentType === 'bump' ? 'bump' : 'featured'
  )
  const [until, setUntil] = useState(
    toDateInputValue(currentUntil) || daysFromNow(30)
  )
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!until) return
    setLoading(true)
    await onSubmit(id, promoType, new Date(until + 'T23:59:59').toISOString())
    setLoading(false)
  }

  return (
    <Modal title="Aktiviraj promociju" onClose={onClose}>
      <p className="text-sm text-gray-500 mb-4 line-clamp-1 font-medium">{title}</p>
      {currentType && currentUntil && (
        <div className="text-xs text-gray-500 mb-4 p-2.5 bg-yellow-50 rounded-lg border border-yellow-100">
          Aktivna promocija:{' '}
          <span className="font-semibold text-yellow-700">{currentType}</span>
          {' '}do{' '}
          <span className="font-semibold text-yellow-700">{formatDate(currentUntil)}</span>
        </div>
      )}
      <form onSubmit={handleSubmit}>
        {/* Tip promocije */}
        <fieldset className="mb-4">
          <legend className="text-sm font-medium text-gray-700 mb-2">Tip promocije</legend>
          <div className="flex gap-3">
            {(['featured', 'bump'] as const).map((type) => (
              <label
                key={type}
                className={clsx(
                  'flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border-2 cursor-pointer text-sm font-medium transition-colors',
                  promoType === type
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                )}
              >
                <input
                  type="radio"
                  name="promo-type"
                  value={type}
                  checked={promoType === type}
                  onChange={() => setPromoType(type)}
                  className="sr-only"
                />
                {type === 'featured' ? '⭐ Istaknuti' : '⚡ Bump'}
              </label>
            ))}
          </div>
        </fieldset>

        {/* Datum isteka */}
        <div className="mb-2">
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Aktivna do
          </label>
          <input
            type="date"
            value={until}
            onChange={(e) => setUntil(e.target.value)}
            min={new Date().toISOString().split('T')[0]}
            required
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
          <div className="flex gap-2 mt-2">
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setUntil(daysFromNow(d))}
                className="flex-1 text-xs px-2 py-1 rounded border border-gray-200 text-gray-600 hover:border-primary hover:text-primary transition-colors"
              >
                +{d}d
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Otkaži
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark disabled:opacity-60 transition-colors"
          >
            {loading ? 'Aktivacija...' : 'Aktiviraj promociju'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({
  type,
  message,
}: {
  type: 'success' | 'error'
  message: string
}) {
  return (
    <div
      className={clsx(
        'fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-sm font-medium animate-in slide-in-from-bottom-2',
        type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
      )}
    >
      {type === 'success' ? <Check size={15} /> : <AlertTriangle size={15} />}
      {message}
    </div>
  )
}

// ─── Główna komponenta ────────────────────────────────────────────────────────

export default function OglasiTable({
  listings,
  total,
  page,
  pageSize,
  q,
  status,
}: {
  listings: AdminListing[]
  total: number
  page: number
  pageSize: number
  q: string
  status: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  const [searchValue, setSearchValue] = useState(q)
  const searchTimeout = useRef<ReturnType<typeof setTimeout>>()
  const [loadingRows, setLoadingRows] = useState<Set<number>>(new Set())
  const [modal, setModal] = useState<ModalState>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [, startTransition] = useTransition()

  const totalPages = Math.ceil(total / pageSize)

  // ─── URL helpers ────────────────────────────────────────────────────────────

  function buildUrl(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(updates)) {
      if (value == null) params.delete(key)
      else params.set(key, value)
    }
    return `${pathname}?${params.toString()}`
  }

  function handleSearchChange(value: string) {
    setSearchValue(value)
    clearTimeout(searchTimeout.current)
    searchTimeout.current = setTimeout(() => {
      startTransition(() => {
        router.push(buildUrl({ q: value || null, page: null }))
      })
    }, 400)
  }

  // ─── Toast helper ────────────────────────────────────────────────────────────

  function showToast(type: 'success' | 'error', message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  // ─── Akcije ─────────────────────────────────────────────────────────────────

  async function handleStatusChange(listingId: number, newStatus: string) {
    setLoadingRows((prev) => new Set(prev).add(listingId))
    const result = await adminUpdateListingStatus(listingId, newStatus)
    setLoadingRows((prev) => {
      const s = new Set(prev)
      s.delete(listingId)
      return s
    })
    if (result.error) {
      showToast('error', result.error)
    } else {
      showToast('success', 'Status ažuriran.')
      router.refresh()
    }
  }

  async function handleDelete(listingId: number) {
    const result = await adminDeleteListing(listingId)
    setModal(null)
    if (result.error) {
      showToast('error', result.error)
    } else {
      showToast('success', 'Oglas obrisan.')
      router.refresh()
    }
  }

  async function handleExpirySubmit(listingId: number, isoDate: string) {
    const result = await adminUpdateListingExpiry(listingId, isoDate)
    setModal(null)
    if (result.error) {
      showToast('error', result.error)
    } else {
      showToast('success', 'Trajanje ažurirano.')
      router.refresh()
    }
  }

  async function handlePromotionSubmit(
    listingId: number,
    promotionType: string,
    promotedUntil: string
  ) {
    const result = await adminUpdateListingPromotion(listingId, promotionType, promotedUntil)
    setModal(null)
    if (result.error) {
      showToast('error', result.error)
    } else {
      showToast('success', 'Promocija aktivirana.')
      router.refresh()
    }
  }

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Search + ukupno */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Pretraži po naslovu oglasa..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>
        <span className="text-sm text-gray-500 whitespace-nowrap">
          Ukupno:{' '}
          <strong className="text-dark">{total.toLocaleString('sr-RS')}</strong> oglasa
        </span>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 mb-4 bg-white border border-gray-200 rounded-xl p-1 overflow-x-auto">
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            href={buildUrl({ status: tab.key, page: null })}
            className={clsx(
              'px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors',
              status === tab.key
                ? 'bg-primary text-white'
                : 'text-gray-600 hover:bg-gray-100 hover:text-dark'
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {/* Tabela */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {listings.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-16">Nema oglasa za prikazivanje.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">
                  <th className="px-4 py-3 font-semibold">Oglas</th>
                  <th className="px-4 py-3 font-semibold">Prodavac</th>
                  <th className="px-4 py-3 font-semibold">Cena</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Pregledi</th>
                  <th className="px-4 py-3 font-semibold">Datum</th>
                  <th className="px-4 py-3 font-semibold text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {listings.map((listing) => {
                  const expired = isExpired(listing)
                  const isLoading = loadingRows.has(listing.id)

                  return (
                    <tr
                      key={listing.id}
                      className={clsx(
                        'hover:bg-gray-50/70 transition-colors',
                        isLoading && 'opacity-50 pointer-events-none'
                      )}
                    >
                      {/* Oglas: thumbnail + naziv + kategorija */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {/* Thumbnail */}
                          <div className="w-14 h-11 flex-shrink-0 rounded-lg bg-gray-100 overflow-hidden">
                            {listing.primaryImage ? (
                              <Image
                                src={listing.primaryImage}
                                alt={listing.title}
                                width={56}
                                height={44}
                                className="w-full h-full object-cover"
                                unoptimized
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">
                                —
                              </div>
                            )}
                          </div>

                          {/* Naziv + kategorija */}
                          <div className="min-w-0">
                            <p
                              className="font-medium text-dark leading-tight max-w-[220px] truncate"
                              title={listing.title}
                            >
                              {listing.title}
                            </p>
                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                              {listing.category && (
                                <span className="inline-block text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                                  {listing.category.name}
                                </span>
                              )}
                              {listing.promoted_until &&
                                new Date(listing.promoted_until) > new Date() && (
                                  <span className="inline-block text-xs text-yellow-700 bg-yellow-50 px-2 py-0.5 rounded-full border border-yellow-200">
                                    {listing.promotion_type === 'featured' ? '⭐ Istaknuto' : '⚡ Bump'}
                                  </span>
                                )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Prodavac */}
                      <td className="px-4 py-3">
                        {listing.seller ? (
                          <span className="text-sm text-gray-700">
                            {listing.seller.display_name}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>

                      {/* Cena */}
                      <td className="px-4 py-3 whitespace-nowrap text-gray-700 font-medium">
                        {formatPrice(listing)}
                      </td>

                      {/* Status — dropdown za brzu izmenu */}
                      <td className="px-4 py-3">
                        <div>
                          <select
                            value={listing.status}
                            onChange={(e) => handleStatusChange(listing.id, e.target.value)}
                            disabled={isLoading}
                            className={clsx(
                              'text-xs font-semibold rounded-lg px-2.5 py-1.5 border cursor-pointer',
                              'focus:outline-none focus:ring-2 focus:ring-primary/30',
                              'transition-colors disabled:cursor-wait',
                              STATUS_SELECT_CLASSES[listing.status] ??
                                'bg-gray-100 text-gray-700 border-gray-200'
                            )}
                          >
                            <option value="active">Aktivan</option>
                            <option value="inactive">Pauziran</option>
                            <option value="sold">Prodat</option>
                            <option value="pending">Nacrt</option>
                            <option value="rejected">Odbijen</option>
                          </select>
                          {expired && (
                            <p className="text-[10px] text-orange-600 mt-0.5 font-medium">
                              Istekao {formatDate(listing.expires_at!)}
                            </p>
                          )}
                          {!expired && listing.expires_at && (
                            <p className="text-[10px] text-gray-400 mt-0.5">
                              Ističe {formatDate(listing.expires_at)}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Pregledi */}
                      <td className="px-4 py-3 text-right text-gray-600">
                        {listing.views_count.toLocaleString('sr-RS')}
                      </td>

                      {/* Datum kreiranja */}
                      <td className="px-4 py-3 whitespace-nowrap text-gray-400 text-xs">
                        {formatDate(listing.created_at)}
                      </td>

                      {/* Akcije */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-0.5">
                          {/* Otvori oglas */}
                          <a
                            href={`/oglas/${listing.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Otvori oglas (novi tab)"
                            className="p-2 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/10 transition-colors"
                          >
                            <ExternalLink size={14} />
                          </a>

                          {/* Uredi oglas */}
                          <Link
                            href={`/uredi-oglas/${listing.id}`}
                            title="Uredi oglas"
                            className="p-2 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/10 transition-colors"
                          >
                            <Pencil size={14} />
                          </Link>

                          {/* Custom trajanje */}
                          <button
                            onClick={() =>
                              setModal({
                                type: 'duration',
                                id: listing.id,
                                title: listing.title,
                                currentExpiry: listing.expires_at,
                              })
                            }
                            title="Produži trajanje"
                            className="p-2 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          >
                            <CalendarDays size={14} />
                          </button>

                          {/* Custom promocija */}
                          <button
                            onClick={() =>
                              setModal({
                                type: 'promotion',
                                id: listing.id,
                                title: listing.title,
                                currentType: listing.promotion_type,
                                currentUntil: listing.promoted_until,
                              })
                            }
                            title="Aktiviraj promociju"
                            className="p-2 rounded-lg text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 transition-colors"
                          >
                            <Zap size={14} />
                          </button>

                          {/* Obriši */}
                          <button
                            onClick={() =>
                              setModal({
                                type: 'delete',
                                id: listing.id,
                                title: listing.title,
                              })
                            }
                            title="Obriši oglas"
                            className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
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

      {/* ─── Modali ──────────────────────────────────────────────────────────── */}

      {modal?.type === 'delete' && (
        <DeleteModal
          id={modal.id}
          title={modal.title}
          onClose={() => setModal(null)}
          onConfirm={handleDelete}
        />
      )}

      {modal?.type === 'duration' && (
        <DurationModal
          id={modal.id}
          title={modal.title}
          currentExpiry={modal.currentExpiry}
          onClose={() => setModal(null)}
          onSubmit={handleExpirySubmit}
        />
      )}

      {modal?.type === 'promotion' && (
        <PromotionModal
          id={modal.id}
          title={modal.title}
          currentType={modal.currentType}
          currentUntil={modal.currentUntil}
          onClose={() => setModal(null)}
          onSubmit={handlePromotionSubmit}
        />
      )}

      {/* Toast notifikacija */}
      {toast && <Toast type={toast.type} message={toast.message} />}
    </>
  )
}

// ─── Re-export STATUS_LABELS za ostale komponente ─────────────────────────────

export { STATUS_LABELS }
