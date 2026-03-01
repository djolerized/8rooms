'use client'

import { useState, useEffect, useTransition } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Wallet, Zap, Star, TrendingUp, CheckCircle, Loader2,
  ArrowLeft, AlertCircle, ChevronRight,
} from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'
import { purchasePromotion } from './actions'

// ─── Tipovi ────────────────────────────────────────────────────────────────────

type PromotionPackage = {
  id: number
  name: string
  type: 'featured' | 'bump'
  duration_days: number | null
  price: number
  is_active: boolean
}

type ActiveListing = {
  id: number
  title: string
  slug: string
}

type WalletTransaction = {
  id: number
  amount: number
  type: string
  description: string | null
  listing_id: number | null
  created_at: string
}

// ─── Konstante ─────────────────────────────────────────────────────────────────

const TX_TYPE_LABELS: Record<string, string> = {
  deposit: 'Uplata kredita',
  promotion_purchase: 'Kupovina promocije',
  refund: 'Povrat',
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatRsd(amount: number): string {
  return new Intl.NumberFormat('sr-RS', {
    style: 'currency',
    currency: 'RSD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('sr-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatDuration(durationDays: number | null, type: string): string {
  if (type === 'bump') return 'Jednokratno'
  if (!durationDays) return 'Jednokratno'
  return `${durationDays} ${durationDays === 1 ? 'dan' : durationDays < 5 ? 'dana' : 'dana'}`
}

function PackageIcon({ type }: { type: string }) {
  if (type === 'bump') {
    return (
      <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
        <TrendingUp size={20} className="text-blue-600" />
      </div>
    )
  }
  return (
    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
      <Star size={20} className="text-primary" />
    </div>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function WalletPage() {
  const { supabase } = useSupabase()
  const router = useRouter()
  const searchParams = useSearchParams()
  const preselectedListingId = searchParams.get('oglas')

  const [loading, setLoading] = useState(true)
  const [balance, setBalance] = useState(0)
  const [transactions, setTransactions] = useState<WalletTransaction[]>([])
  const [packages, setPackages] = useState<PromotionPackage[]>([])
  const [activeListings, setActiveListings] = useState<ActiveListing[]>([])

  // Po jedan odabrani oglas po paketu: packageId → listingId
  const [selectedListings, setSelectedListings] = useState<Record<number, string>>({})

  // UI state za kupovinu
  const [buyingPackageId, setBuyingPackageId] = useState<number | null>(null)
  const [successPackageId, setSuccessPackageId] = useState<number | null>(null)
  const [buyErrors, setBuyErrors] = useState<Record<number, string>>({})
  const [, startTransition] = useTransition()

  // Deposit form
  const [depositAmount, setDepositAmount] = useState('')
  const [showDepositForm, setShowDepositForm] = useState(false)

  // ── Init ─────────────────────────────────────────────────────────────────────
  useEffect(() => {
    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push('/prijava?callbackUrl=/wallet')
        return
      }

      const [
        { data: walletData },
        { data: txData },
        { data: pkgData },
        { data: listingsData },
      ] = await Promise.all([
        supabase.from('wallets').select('balance').eq('user_id', user.id).maybeSingle(),
        supabase
          .from('wallet_transactions')
          .select('id, amount, type, description, listing_id, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('promotion_packages')
          .select('id, name, type, duration_days, price, is_active')
          .eq('is_active', true)
          .order('price'),
        supabase
          .from('listings')
          .select('id, title, slug')
          .eq('user_id', user.id)
          .eq('status', 'active')
          .order('created_at', { ascending: false }),
      ])

      setBalance(parseFloat((walletData?.balance ?? 0).toString()))
      setTransactions((txData as WalletTransaction[]) ?? [])
      setPackages((pkgData as PromotionPackage[]) ?? [])

      const listings = (listingsData as ActiveListing[]) ?? []
      setActiveListings(listings)

      // Pre-popuni sve pakete sa pre-selektovanim oglasom (ako postoji u URL-u)
      if (preselectedListingId && listings.find((l) => String(l.id) === preselectedListingId)) {
        const initial: Record<number, string> = {}
        ;(pkgData ?? []).forEach((p: PromotionPackage) => {
          initial[p.id] = preselectedListingId
        })
        setSelectedListings(initial)
      }

      setLoading(false)
    }

    init()
  }, [supabase, router, preselectedListingId])

  // ── Kupi promociju ────────────────────────────────────────────────────────────
  function handleBuy(packageId: number) {
    const listingId = selectedListings[packageId]
    if (!listingId) {
      setBuyErrors((prev) => ({ ...prev, [packageId]: 'Odaberite oglas.' }))
      return
    }

    const pkg = packages.find((p) => p.id === packageId)
    if (!pkg) return

    if (balance < pkg.price) {
      setBuyErrors((prev) => ({
        ...prev,
        [packageId]: 'Nemate dovoljno kredita. Uplatite kredit i pokušajte ponovo.',
      }))
      return
    }

    setBuyErrors((prev) => { const n = { ...prev }; delete n[packageId]; return n })
    setBuyingPackageId(packageId)

    startTransition(async () => {
      const result = await purchasePromotion(packageId, parseInt(listingId))

      if (result.error) {
        setBuyErrors((prev) => ({ ...prev, [packageId]: result.error! }))
        setBuyingPackageId(null)
      } else {
        // Ažuriraj lokalni balance
        setBalance((prev) => prev - pkg.price)
        setBuyingPackageId(null)
        setSuccessPackageId(packageId)
        setTimeout(() => setSuccessPackageId(null), 4000)
        // Dodaj transakciju lokalno
        setTransactions((prev) => [
          {
            id: Date.now(),
            amount: -pkg.price,
            type: 'promotion_purchase',
            description: pkg.name,
            listing_id: parseInt(listingId),
            created_at: new Date().toISOString(),
          },
          ...prev,
        ])
      }
    })
  }

  // ─── Render ───────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex justify-center py-24">
          <Loader2 size={36} className="animate-spin text-gray-400" />
        </div>
      </main>
    )
  }

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-6">
        <Link
          href="/moj-nalog?tab=wallet"
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-dark transition-colors"
        >
          <ArrowLeft size={15} />
          Moj nalog
        </Link>
        <ChevronRight size={14} className="text-gray-400" />
        <span className="text-sm font-medium text-dark">Wallet i promocije</span>
      </div>

      <h1 className="text-2xl font-bold text-dark mb-8">Wallet i promocije</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Leva kolona: Balance + Paketi ── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Balance card */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-gray-500 mb-1">Stanje kredita</p>
                <p className="text-4xl font-bold text-dark">{formatRsd(balance)}</p>
              </div>
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Wallet size={28} className="text-primary" />
              </div>
            </div>

            <div className="mt-5 pt-5 border-t border-gray-100">
              {!showDepositForm ? (
                <button
                  type="button"
                  onClick={() => setShowDepositForm(true)}
                  className="px-5 py-2.5 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primary-dark transition-colors"
                >
                  Uplati kredit
                </button>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-dark">Uplata kredita</p>
                  <div className="flex gap-2 flex-wrap">
                    <input
                      type="number"
                      min="100"
                      step="100"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      placeholder="Iznos u RSD"
                      className="w-44 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                    <button
                      disabled
                      className="px-4 py-2 bg-gray-200 text-gray-400 text-sm font-semibold rounded-lg cursor-not-allowed"
                      title="Platni sistem dolazi u sledećoj fazi"
                    >
                      Nastavi
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowDepositForm(false); setDepositAmount('') }}
                      className="px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                      Otkaži
                    </button>
                  </div>
                  <p className="text-xs text-gray-400">
                    Platni sistem (kartica, IPS QR, uplatnica) — dostupno uskoro
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Paketi promocija */}
          <div>
            <h2 className="text-base font-semibold text-dark mb-4">Paketi promocija</h2>

            {packages.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
                <p className="text-gray-500 text-sm">Trenutno nema dostupnih paketa.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {packages.map((pkg) => {
                  const isBuying = buyingPackageId === pkg.id
                  const isSuccess = successPackageId === pkg.id
                  const error = buyErrors[pkg.id]
                  const canAfford = balance >= pkg.price

                  return (
                    <div
                      key={pkg.id}
                      className="bg-white rounded-xl border border-gray-200 p-5 transition-shadow hover:shadow-sm"
                    >
                      <div className="flex items-start gap-4">
                        <PackageIcon type={pkg.type} />

                        <div className="flex-1 min-w-0">
                          {/* Naziv i meta */}
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <div>
                              <p className="font-semibold text-dark">{pkg.name}</p>
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                  pkg.type === 'featured'
                                    ? 'bg-primary/10 text-primary'
                                    : 'bg-blue-100 text-blue-700'
                                }`}>
                                  {pkg.type === 'featured' ? 'Istaknuti oglas' : 'Bump na vrh'}
                                </span>
                                <span className="text-xs text-gray-500">
                                  {formatDuration(pkg.duration_days, pkg.type)}
                                </span>
                              </div>
                            </div>
                            <p className="text-xl font-bold text-dark flex-shrink-0">
                              {formatRsd(pkg.price)}
                            </p>
                          </div>

                          {/* Opis po tipu */}
                          <p className="text-xs text-gray-500 mb-4">
                            {pkg.type === 'featured'
                              ? `Oglas se prikazuje u sekciji "Istaknuti oglasi" na vrhu liste i homepage-a narednih ${pkg.duration_days ?? 30} dana.`
                              : 'Oglas se pomera na vrh liste u svojoj kategoriji. Jednokratna akcija.'}
                          </p>

                          {/* Dropdown + dugme */}
                          {isSuccess ? (
                            <div className="flex items-center gap-2 text-green-600 font-medium text-sm">
                              <CheckCircle size={16} />
                              Promocija aktivirana! Oglas je sada istaknut.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <div className="flex gap-2 flex-wrap">
                                {/* Dropdown oglasa */}
                                <select
                                  value={selectedListings[pkg.id] ?? ''}
                                  onChange={(e) =>
                                    setSelectedListings((prev) => ({
                                      ...prev,
                                      [pkg.id]: e.target.value,
                                    }))
                                  }
                                  disabled={isBuying}
                                  className="flex-1 min-w-0 px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-dark focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:opacity-60"
                                >
                                  <option value="">Odaberite oglas...</option>
                                  {activeListings.map((listing) => (
                                    <option key={listing.id} value={String(listing.id)}>
                                      {listing.title}
                                    </option>
                                  ))}
                                </select>

                                {/* Kupi dugme */}
                                <button
                                  onClick={() => handleBuy(pkg.id)}
                                  disabled={isBuying || !canAfford}
                                  title={!canAfford ? 'Nemate dovoljno kredita' : undefined}
                                  className={`flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                                    canAfford
                                      ? 'bg-primary text-white hover:bg-primary-dark disabled:opacity-60'
                                      : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                  }`}
                                >
                                  {isBuying ? (
                                    <Loader2 size={14} className="animate-spin" />
                                  ) : (
                                    <Zap size={14} />
                                  )}
                                  {isBuying ? 'Obrađuje se...' : 'Kupi'}
                                </button>
                              </div>

                              {/* Nema aktivnih oglasa */}
                              {activeListings.length === 0 && (
                                <p className="text-xs text-gray-500 flex items-center gap-1">
                                  <AlertCircle size={12} />
                                  Nemate aktivnih oglasa.{' '}
                                  <Link href="/postavi-oglas" className="text-primary hover:underline">
                                    Postavi oglas
                                  </Link>
                                </p>
                              )}

                              {/* Greška */}
                              {error && (
                                <p className="text-xs text-red-600 flex items-center gap-1">
                                  <AlertCircle size={12} />
                                  {error}
                                </p>
                              )}

                              {/* Nedovoljan kredit */}
                              {!canAfford && (
                                <p className="text-xs text-orange-600 flex items-center gap-1">
                                  <AlertCircle size={12} />
                                  Nedovoljan kredit. Potrebno: {formatRsd(pkg.price)}, na računu:{' '}
                                  {formatRsd(balance)}.
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* ── Desna kolona: Istorija transakcija ── */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden sticky top-6">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-dark">Istorija transakcija</h2>
            </div>

            {transactions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-5 text-center">
                <Wallet size={28} className="text-gray-300 mb-2" />
                <p className="text-gray-500 text-sm">Nemate transakcija</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 max-h-[520px] overflow-y-auto">
                {transactions.map((tx) => (
                  <div key={tx.id} className="px-5 py-3.5 flex items-start gap-3">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      tx.amount > 0 ? 'bg-green-100' : 'bg-orange-100'
                    }`}>
                      {tx.amount > 0
                        ? <span className="text-green-600 text-xs font-bold">+</span>
                        : <Zap size={12} className="text-orange-600" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-dark truncate">
                        {tx.description ?? TX_TYPE_LABELS[tx.type] ?? tx.type}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">{formatDate(tx.created_at)}</p>
                    </div>
                    <span className={`text-sm font-semibold whitespace-nowrap flex-shrink-0 ${
                      tx.amount > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {tx.amount > 0 ? '+' : ''}
                      {formatRsd(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
