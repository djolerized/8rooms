'use client'

import { useState, useEffect, useTransition } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  ListFilter,
  Pencil,
  Trash2,
  Zap,
  Loader2,
  ChevronDown,
  Eye,
  Calendar,
  Tag,
  ImageIcon,
  User,
  Building2,
  Wallet,
  Settings,
  LayoutDashboard,
} from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'
import { updateListingStatus, deleteUserListing } from './actions'

// ─── Tipovi ────────────────────────────────────────────────────────────────────

type UserListing = {
  id: number
  title: string
  slug: string
  price: number | null
  price_currency: 'EUR' | 'RSD'
  price_on_request: boolean
  status: string
  views_count: number
  created_at: string
  expires_at: string | null
  category: { name: string; slug: string } | null
  listing_images: { url: string; is_primary: boolean }[]
}

type TabKey = 'oglasi' | 'profil' | 'firma' | 'wallet' | 'podesavanja'
type StatusFilter = 'svi' | 'aktivni' | 'pauzirani' | 'prodati' | 'istekli'

// ─── Konstante ─────────────────────────────────────────────────────────────────

const STATUS_LABELS: Record<string, string> = {
  active: 'Aktivan',
  inactive: 'Pauziran',
  sold: 'Prodat',
  pending: 'Na čekanju',
  rejected: 'Odbijen',
}

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  inactive: 'bg-gray-100 text-gray-600',
  sold: 'bg-blue-100 text-blue-700',
  pending: 'bg-yellow-100 text-yellow-700',
  rejected: 'bg-red-100 text-red-600',
}

const TABS: { key: TabKey; label: string; Icon: React.ElementType }[] = [
  { key: 'oglasi',      label: 'Moji oglasi',  Icon: LayoutDashboard },
  { key: 'profil',      label: 'Profil',        Icon: User },
  { key: 'firma',       label: 'Firma',         Icon: Building2 },
  { key: 'wallet',      label: 'Wallet',        Icon: Wallet },
  { key: 'podesavanja', label: 'Podešavanja',   Icon: Settings },
]

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'svi',       label: 'Svi' },
  { key: 'aktivni',   label: 'Aktivni' },
  { key: 'pauzirani', label: 'Pauzirani' },
  { key: 'prodati',   label: 'Prodati' },
  { key: 'istekli',   label: 'Istekli' },
]

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatPrice(price: number | null, currency: 'EUR' | 'RSD'): string {
  if (price === null) return ''
  return new Intl.NumberFormat('sr-RS', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price)
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('sr-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function isExpired(expiresAt: string | null): boolean {
  if (!expiresAt) return false
  return new Date(expiresAt) < new Date()
}

function getPrimaryImage(images: { url: string; is_primary: boolean }[]): string | null {
  return (images?.find((i) => i.is_primary) ?? images?.[0])?.url ?? null
}

function matchesFilter(listing: UserListing, filter: StatusFilter): boolean {
  const expired = isExpired(listing.expires_at)
  switch (filter) {
    case 'aktivni':   return listing.status === 'active' && !expired
    case 'pauzirani': return listing.status === 'inactive'
    case 'prodati':   return listing.status === 'sold'
    case 'istekli':   return expired
    default:          return true
  }
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function MojNalogPage() {
  const { supabase } = useSupabase()
  const router = useRouter()

  const [activeTab, setActiveTab] = useState<TabKey>('oglasi')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('svi')
  const [listings, setListings] = useState<UserListing[]>([])
  const [loading, setLoading] = useState(true)
  const [openDropdown, setOpenDropdown] = useState<number | null>(null)
  const [pendingId, setPendingId] = useState<number | null>(null)
  const [, startTransition] = useTransition()

  // Dohvati oglase korisnika
  useEffect(() => {
    async function fetchListings() {
      setLoading(true)
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push('/prijava?callbackUrl=/moj-nalog')
        return
      }

      const { data } = await supabase
        .from('listings')
        .select(`
          id, title, slug, price, price_currency, price_on_request,
          status, views_count, created_at, expires_at,
          category:categories(name, slug),
          listing_images(url, is_primary)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      setListings((data as unknown as UserListing[]) ?? [])
      setLoading(false)
    }

    fetchListings()
  }, [supabase, router])

  // Zatvori dropdown klikom izvan
  useEffect(() => {
    if (openDropdown === null) return
    function handleClickOutside() {
      setOpenDropdown(null)
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [openDropdown])

  const filtered = listings.filter((l) => matchesFilter(l, statusFilter))

  function getFilterCount(filter: StatusFilter): number {
    return filter === 'svi'
      ? listings.length
      : listings.filter((l) => matchesFilter(l, filter)).length
  }

  function handleStatusChange(listingId: number, newStatus: string) {
    setOpenDropdown(null)
    setPendingId(listingId)
    startTransition(async () => {
      const result = await updateListingStatus(listingId, newStatus)
      if (result.error) {
        alert(result.error)
      } else {
        setListings((prev) =>
          prev.map((l) => (l.id === listingId ? { ...l, status: newStatus } : l))
        )
      }
      setPendingId(null)
    })
  }

  function handleDelete(listingId: number) {
    if (!confirm('Da li ste sigurni da želite da obrišete oglas? Ova akcija je nepovratna.')) return
    setPendingId(listingId)
    startTransition(async () => {
      const result = await deleteUserListing(listingId)
      if (result?.error) {
        alert(result.error)
        setPendingId(null)
      } else {
        setListings((prev) => prev.filter((l) => l.id !== listingId))
        setPendingId(null)
      }
    })
  }

  // ─── Status badge helper ──────────────────────────────────────────────────────

  function StatusBadge({ listing }: { listing: UserListing }) {
    const expired = isExpired(listing.expires_at)
    if (expired && listing.status === 'active') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
          Istekao
        </span>
      )
    }
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
          STATUS_STYLES[listing.status] ?? 'bg-gray-100 text-gray-600'
        }`}
      >
        {STATUS_LABELS[listing.status] ?? listing.status}
      </span>
    )
  }

  // ─── Status dropdown (shared) ─────────────────────────────────────────────────

  function StatusDropdown({
    listing,
    align = 'right',
  }: {
    listing: UserListing
    align?: 'left' | 'right'
  }) {
    const isPending = pendingId === listing.id
    return (
      <div className="relative" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={() => setOpenDropdown(openDropdown === listing.id ? null : listing.id)}
          disabled={isPending}
          className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-50"
          title="Promeni status"
        >
          {isPending ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <ChevronDown size={13} />
          )}
          Status
        </button>
        {openDropdown === listing.id && (
          <div
            className={`absolute top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 min-w-[140px] overflow-hidden ${
              align === 'right' ? 'right-0' : 'left-0'
            }`}
          >
            {(['active', 'inactive', 'sold'] as const).map((s) => (
              <button
                key={s}
                onClick={() => handleStatusChange(listing.id, s)}
                className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-50 transition-colors ${
                  listing.status === s ? 'font-semibold text-primary' : 'text-dark'
                }`}
              >
                {STATUS_LABELS[s]}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  // ─── Render ───────────────────────────────────────────────────────────────────

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-dark mb-6">Moj nalog</h1>

      {/* ── Tab navigacija ── */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex overflow-x-auto">
          {TABS.map(({ key, label, Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-dark hover:border-gray-300'
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* ════ Tab: Moji oglasi ════ */}
      {activeTab === 'oglasi' && (
        <div>
          {/* Status filter */}
          <div className="flex flex-wrap gap-2 mb-5">
            {STATUS_FILTERS.map(({ key, label }) => {
              const count = getFilterCount(key)
              return (
                <button
                  key={key}
                  onClick={() => setStatusFilter(key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    statusFilter === key
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {label}
                  {!loading && (
                    <span
                      className={`text-xs ${
                        statusFilter === key ? 'text-white/75' : 'text-gray-400'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Loading */}
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 size={32} className="animate-spin text-gray-400" />
            </div>

          /* Prazno stanje */
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 bg-gray-50 rounded-xl border border-dashed border-gray-300">
              <ListFilter size={40} className="text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium mb-1">
                {statusFilter === 'svi' ? 'Nemate postavljenih oglasa' : 'Nema oglasa u ovoj kategoriji'}
              </p>
              {statusFilter === 'svi' && (
                <Link
                  href="/postavi-oglas"
                  className="mt-4 px-4 py-2 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primary-dark transition-colors"
                >
                  Postavi oglas
                </Link>
              )}
            </div>

          /* Tabela / kartice */
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">

              {/* ── Desktop tabela ── */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200 text-left">
                      <th className="px-4 py-3 font-semibold text-gray-600">Oglas</th>
                      <th className="px-4 py-3 font-semibold text-gray-600">
                        <span className="flex items-center gap-1">
                          <Tag size={13} /> Kategorija
                        </span>
                      </th>
                      <th className="px-4 py-3 font-semibold text-gray-600">Cena</th>
                      <th className="px-4 py-3 font-semibold text-gray-600">Status</th>
                      <th className="px-4 py-3 font-semibold text-gray-600">
                        <span className="flex items-center gap-1">
                          <Eye size={13} /> Pregledi
                        </span>
                      </th>
                      <th className="px-4 py-3 font-semibold text-gray-600">
                        <span className="flex items-center gap-1">
                          <Calendar size={13} /> Datum
                        </span>
                      </th>
                      <th className="px-4 py-3 font-semibold text-gray-600 text-right">Akcije</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filtered.map((listing) => {
                      const img = getPrimaryImage(listing.listing_images)
                      const isPending = pendingId === listing.id
                      return (
                        <tr
                          key={listing.id}
                          className={`hover:bg-gray-50 transition-colors ${isPending ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                          {/* Oglas: slika + naziv */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3 max-w-[280px]">
                              <div className="w-14 h-10 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                                {img ? (
                                  <Image
                                    src={img}
                                    alt={listing.title}
                                    width={56}
                                    height={40}
                                    className="object-cover w-full h-full"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <ImageIcon size={18} className="text-gray-300" />
                                  </div>
                                )}
                              </div>
                              <Link
                                href={`/oglas/${listing.slug}`}
                                className="font-medium text-dark hover:text-primary transition-colors line-clamp-2 leading-snug"
                              >
                                {listing.title}
                              </Link>
                            </div>
                          </td>

                          {/* Kategorija */}
                          <td className="px-4 py-3 text-gray-500">
                            {listing.category?.name ?? '—'}
                          </td>

                          {/* Cena */}
                          <td className="px-4 py-3 font-semibold text-dark whitespace-nowrap">
                            {listing.price_on_request
                              ? 'Po dogovoru'
                              : formatPrice(listing.price, listing.price_currency)}
                          </td>

                          {/* Status */}
                          <td className="px-4 py-3">
                            <StatusBadge listing={listing} />
                          </td>

                          {/* Pregledi */}
                          <td className="px-4 py-3 text-gray-500">
                            {listing.views_count.toLocaleString('sr-RS')}
                          </td>

                          {/* Datum */}
                          <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                            {formatDate(listing.created_at)}
                          </td>

                          {/* Akcije */}
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-0.5">
                              <Link
                                href={`/uredi-oglas/${listing.id}`}
                                className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-500 hover:text-dark"
                                title="Uredi oglas"
                              >
                                <Pencil size={15} />
                              </Link>

                              <StatusDropdown listing={listing} align="right" />

                              <Link
                                href={`/wallet?oglas=${listing.id}`}
                                className="p-1.5 rounded-lg hover:bg-primary/10 transition-colors text-primary"
                                title="Promoviši oglas"
                              >
                                <Zap size={15} />
                              </Link>

                              <button
                                onClick={() => handleDelete(listing.id)}
                                disabled={isPending}
                                className="p-1.5 rounded-lg hover:bg-red-50 transition-colors text-red-500 disabled:opacity-50"
                                title="Obriši oglas"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* ── Mobile kartice ── */}
              <div className="md:hidden divide-y divide-gray-100">
                {filtered.map((listing) => {
                  const img = getPrimaryImage(listing.listing_images)
                  const isPending = pendingId === listing.id
                  return (
                    <div
                      key={listing.id}
                      className={`p-4 ${isPending ? 'opacity-50 pointer-events-none' : ''}`}
                    >
                      {/* Slika + naziv */}
                      <div className="flex gap-3 mb-3">
                        <div className="w-16 h-12 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                          {img ? (
                            <Image
                              src={img}
                              alt={listing.title}
                              width={64}
                              height={48}
                              className="object-cover w-full h-full"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ImageIcon size={20} className="text-gray-300" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/oglas/${listing.slug}`}
                            className="font-medium text-dark hover:text-primary transition-colors line-clamp-2 text-sm leading-snug block"
                          >
                            {listing.title}
                          </Link>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {listing.category?.name ?? '—'}
                          </p>
                        </div>
                      </div>

                      {/* Cena + status + meta */}
                      <div className="flex items-start justify-between mb-3 gap-2">
                        <div>
                          <p className="font-semibold text-dark text-sm">
                            {listing.price_on_request
                              ? 'Po dogovoru'
                              : formatPrice(listing.price, listing.price_currency)}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-2">
                            <span className="flex items-center gap-0.5">
                              <Eye size={11} /> {listing.views_count}
                            </span>
                            <span className="flex items-center gap-0.5">
                              <Calendar size={11} /> {formatDate(listing.created_at)}
                            </span>
                          </p>
                        </div>
                        <StatusBadge listing={listing} />
                      </div>

                      {/* Akcije */}
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/uredi-oglas/${listing.id}`}
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-sm font-medium text-dark transition-colors"
                        >
                          <Pencil size={14} /> Uredi
                        </Link>

                        <StatusDropdown listing={listing} align="left" />

                        <Link
                          href={`/wallet?oglas=${listing.id}`}
                          className="p-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
                          title="Promoviši"
                        >
                          <Zap size={16} />
                        </Link>

                        <button
                          onClick={() => handleDelete(listing.id)}
                          disabled={isPending}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors disabled:opacity-50"
                          title="Obriši"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ════ Ostali tabovi — placeholder ════ */}
      {activeTab !== 'oglasi' && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          {(() => {
            const tab = TABS.find((t) => t.key === activeTab)!
            const { Icon } = tab
            return (
              <>
                <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                  <Icon size={28} className="text-gray-400" />
                </div>
                <h2 className="text-lg font-semibold text-dark mb-2">{tab.label}</h2>
                <p className="text-gray-500 text-sm">Uskoro dostupno</p>
              </>
            )
          })()}
        </div>
      )}
    </main>
  )
}
