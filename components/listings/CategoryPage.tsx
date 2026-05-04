'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { SlidersHorizontal, ChevronLeft, ChevronRight } from 'lucide-react'
import ListingCard, { type ListingCardListing } from '@/components/listings/ListingCard'
import ListingCardSkeleton from '@/components/ui/ListingCardSkeleton'
import ErrorBoundary from '@/components/ui/ErrorBoundary'
import CategoryFilters, {
  type FilterState,
  INITIAL_FILTERS,
} from '@/components/listings/CategoryFilters'
import BannerSlot from '@/components/banners/BannerSlot'
import { TYPE_SUBCATEGORY_SLUGS, TYPE_SUBCATEGORIES } from '@/lib/constants'

const PER_PAGE = 12

// ─── Tipovi ───────────────────────────────────────────────────────────────────

interface CategoryPageProps {
  categoryName: string
  categorySlug: string
  brandName: string | null
  brandSlug: string | null
  brands: { id: number; name: string; slug: string }[]
  cities: { id: number; name: string; slug: string }[]
  initialListings: ListingCardListing[]
  initialTotal: number
  initialFilters?: Partial<FilterState>
  fixedApiParams?: Record<string, string>
  subcategoryMode?: 'brand' | 'type'
  customH1?: string
  customParagraph?: string
  brandTagCloud?: Array<{ name: string; slug: string }>
}

// ─── Sorter ───────────────────────────────────────────────────────────────────

const SORT_OPTIONS = [
  { value: 'newest', label: 'Najnoviji' },
  { value: 'oldest', label: 'Najstariji' },
  { value: 'price_asc', label: 'Cena rastuće' },
  { value: 'price_desc', label: 'Cena opadajuće' },
]

// ─── Paginacija ───────────────────────────────────────────────────────────────

function getPageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages: (number | '...')[] = [1]
  if (current > 3) pages.push('...')
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
    pages.push(p)
  }
  if (current < total - 2) pages.push('...')
  if (total > 1) pages.push(total)
  return pages
}

// ─── Komponenta ───────────────────────────────────────────────────────────────

function CategoryPageInner({
  categoryName,
  categorySlug,
  brandName,
  brandSlug,
  brands,
  cities,
  initialListings,
  initialTotal,
  initialFilters,
  fixedApiParams,
  subcategoryMode,
  customH1,
  customParagraph,
  brandTagCloud,
}: CategoryPageProps) {
  const router = useRouter()
  const isTypeSubcategory = subcategoryMode === 'type' || TYPE_SUBCATEGORY_SLUGS.includes(categorySlug)

  const mergedInitial: FilterState = initialFilters
    ? { ...INITIAL_FILTERS, ...initialFilters }
    : INITIAL_FILTERS

  // Filter state (pendingFilters = UI vrijednosti, appliedFilters = aktivni filteri)
  const [pendingFilters, setPendingFilters] = useState<FilterState>(mergedInitial)
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(mergedInitial)
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)

  // Listings state
  const [listings, setListings] = useState<ListingCardListing[]>(initialListings)
  const [total, setTotal] = useState(initialTotal)
  const [totalPages, setTotalPages] = useState(Math.ceil(initialTotal / PER_PAGE))
  const [loading, setLoading] = useState(false)

  // Drawer state (mobilni filteri)
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Preskači inicijalni fetch samo ako nema početnih filtera
  const hasInitialFilters = initialFilters && Object.values(initialFilters).some((v) => v !== '' && v !== undefined)
  const isFirstRender = useRef(!hasInitialFilters)

  const fetchListings = useCallback(
    async (filters: FilterState, currentSort: string, currentPage: number) => {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        params.set('category', categorySlug)
        if (brandSlug && !isTypeSubcategory) params.set('brand', brandSlug)
        if (brandSlug && isTypeSubcategory) params.set('subcategory_type', brandSlug)
        params.set('page', String(currentPage))
        params.set('sort', currentSort)

        // Dodaj fiksne parametre (npr. quad_type za tip stranice)
        if (fixedApiParams) {
          for (const [key, value] of Object.entries(fixedApiParams)) {
            params.set(key, value)
          }
        }

        // Dodaj ne-prazne filter vrijednosti
        for (const [key, value] of Object.entries(filters)) {
          if (value) params.set(key, value)
        }

        const res = await fetch(`/api/listings?${params.toString()}`)
        const json = await res.json()

        setListings(json.listings ?? [])
        setTotal(json.total ?? 0)
        setTotalPages(json.total_pages ?? 0)
      } finally {
        setLoading(false)
      }
    },
    [categorySlug, brandSlug, fixedApiParams],
  )

  // Re-fetch kada se promijene appliedFilters, sort ili page
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    fetchListings(appliedFilters, sort, page)
  }, [appliedFilters, sort, page, fetchListings])

  // Handlers
  function handleFilterChange(key: keyof FilterState, value: string) {
    setPendingFilters((prev) => ({ ...prev, [key]: value }))
  }

  function handleApply() {
    setPage(1)
    setAppliedFilters(pendingFilters)
    setDrawerOpen(false)
  }

  function handleReset() {
    setPendingFilters(INITIAL_FILTERS)
    setAppliedFilters(INITIAL_FILTERS)
    setPage(1)
    setDrawerOpen(false)
  }

  function handleSortChange(newSort: string) {
    setSort(newSort)
    setPage(1)
  }

  function handlePageChange(newPage: number) {
    setPage(newPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleBrandNavigate(newBrandSlug: string | null) {
    if (newBrandSlug) {
      router.push(`/${categorySlug}/${newBrandSlug}`)
    } else {
      router.push(`/${categorySlug}`)
    }
  }

  // Za type-based kategorije: lista tipova za dropdown
  const typeSubcategories = isTypeSubcategory
    ? TYPE_SUBCATEGORIES[categorySlug] ?? []
    : []

  // Broj aktivnih filtera (bez brand koji je u URL-u)
  const activeFilterCount = Object.entries(appliedFilters).filter(([, v]) => v !== '').length

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8">

      {/* ── Breadcrumb ── */}
      <nav className="flex items-center gap-1.5 text-[13px] text-[#717171] mb-6">
        <Link href="/" className="hover:text-[#E86517] transition-colors">
          Početna
        </Link>
        <span>/</span>
        {brandName ? (
          <>
            <Link href={`/${categorySlug}`} className="hover:text-[#E86517] transition-colors">
              {categoryName}
            </Link>
            <span>/</span>
            <span className="text-[#1A1A1A] font-medium">{brandName}</span>
          </>
        ) : (
          <span className="text-[#1A1A1A] font-medium">{categoryName}</span>
        )}
      </nav>

      <BannerSlot position="category_top" />

      <div className="flex gap-0 items-start">

        {/* ── Sidebar filteri (desktop) ── */}
        <aside className="hidden lg:block w-[280px] shrink-0 sticky top-20 border-r border-[#EBEBEB] pr-6 mr-6">
          <CategoryFilters
            categorySlug={categorySlug}
            brands={brands}
            cities={cities}
            filters={pendingFilters}
            selectedBrandSlug={brandSlug}
            onFilterChange={handleFilterChange}
            onBrandNavigate={handleBrandNavigate}
            onApply={handleApply}
            onReset={handleReset}
            typeSubcategories={typeSubcategories}
          />
        </aside>

        {/* ── Sadržaj ── */}
        <div className="flex-1 min-w-0">

          {/* SEO blok: H1 + paragraph + tag cloud (samo kad je proslijeđen customH1) */}
          {customH1 && (
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-[#1A1A1A] mb-3">
                {customH1}
              </h1>
              {customParagraph && (
                <div className="text-[#555] text-[15px] leading-relaxed max-w-3xl space-y-3">
                  {customParagraph.split('\n\n').map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
              )}
              {brandTagCloud && brandTagCloud.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {brandTagCloud.map((b) => (
                    <Link
                      key={b.slug}
                      href={`/${categorySlug}/${b.slug}`}
                      className="border border-gray-300 rounded-full px-3 py-1 text-sm hover:border-primary hover:text-primary transition-colors"
                    >
                      {b.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Naslov + Toolbar */}
          <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
            <div className="flex items-center gap-3">
              {!customH1 && (
                <h1 className="text-2xl font-semibold text-[#1A1A1A]">
                  {brandName
                    ? `${brandName} — ${categoryName}`
                    : categoryName}
                </h1>
              )}

              {/* Mobilni filter dugme */}
              <button
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden flex items-center gap-2 px-3 py-2 border border-[#EBEBEB] rounded-lg text-sm font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
              >
                <SlidersHorizontal size={16} />
                Filteri
                {activeFilterCount > 0 && (
                  <span className="bg-[#E86517] text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            <div className="flex items-center gap-3">
              {/* Broj oglasa */}
              <span className="text-sm text-[#717171]">
                {loading ? 'Učitavanje...' : `${total.toLocaleString('sr-RS')} ${total === 1 ? 'oglas' : 'oglasa'}`}
              </span>

              {/* Sorter */}
              <select
                value={sort}
                onChange={(e) => handleSortChange(e.target.value)}
                className="border border-[#EBEBEB] rounded-lg px-3 py-2 text-sm focus:border-[#E86517] focus:outline-none focus:ring-0 bg-white appearance-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Grid oglasa */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: PER_PAGE }).map((_, i) => (
                <ListingCardSkeleton key={i} />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="text-center py-16 text-[#717171]">
              <p className="text-lg font-medium mb-2 text-[#1A1A1A]">Nema oglasa</p>
              <p className="text-sm">Pokušaj sa drugačijim filterima.</p>
              {activeFilterCount > 0 && (
                <button
                  onClick={handleReset}
                  className="mt-4 text-[#E86517] text-sm hover:underline"
                >
                  Resetuj filtere
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}

          {/* ── Paginacija ── */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-1.5 mt-10">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 1}
                className="p-2 rounded-lg border border-[#EBEBEB] hover:border-[#1A1A1A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Prethodna stranica"
              >
                <ChevronLeft size={18} />
              </button>

              {getPageNumbers(page, totalPages).map((p, i) =>
                p === '...' ? (
                  <span key={`dots-${i}`} className="px-2 text-[#717171] text-sm">
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    onClick={() => handlePageChange(p)}
                    className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                      p === page
                        ? 'bg-[#E86517] text-white'
                        : 'border border-[#EBEBEB] hover:border-[#1A1A1A]'
                    }`}
                  >
                    {p}
                  </button>
                ),
              )}

              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page === totalPages}
                className="p-2 rounded-lg border border-[#EBEBEB] hover:border-[#1A1A1A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Sledeća stranica"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Mobilni Drawer ── */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/50 animate-in fade-in duration-200"
            onClick={() => setDrawerOpen(false)}
          />
          {/* Panel — slide-in sa leve strane */}
          <div className="absolute inset-y-0 left-0 w-80 max-w-[85vw] bg-white shadow-2xl overflow-y-auto animate-in slide-in-from-left duration-200">
            <CategoryFilters
              categorySlug={categorySlug}
              brands={brands}
              cities={cities}
              filters={pendingFilters}
              selectedBrandSlug={brandSlug}
              onFilterChange={handleFilterChange}
              onBrandNavigate={handleBrandNavigate}
              onApply={handleApply}
              onReset={handleReset}
              onClose={() => setDrawerOpen(false)}
              typeSubcategories={typeSubcategories}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default function CategoryPage(props: CategoryPageProps) {
  return (
    <ErrorBoundary>
      <CategoryPageInner {...props} />
    </ErrorBoundary>
  )
}
