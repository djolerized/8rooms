'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  ChevronDown,
  X,
  SlidersHorizontal,
  Bike,
  Zap,
  Shield,
  Shirt,
  Footprints,
  Circle,
  Wrench,
  Package,
  type LucideIcon,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import clsx from 'clsx'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Category {
  id: number
  name: string
  slug: string
  icon: string
}

interface City {
  id: number
  name: string
}

interface Brand {
  id: number
  name: string
  slug: string
}

interface Model {
  id: number
  name: string
  slug: string
}

interface HeroSearchProps {
  categories: Category[]
  cities: City[]
  initialCount: number
}

// ─── Constants ────────────────────────────────────────────────────────────────

const ICON_MAP: Record<string, LucideIcon> = {
  motorcycle: Bike,
  zap: Zap,
  shield: Shield,
  shirt: Shirt,
  footprints: Footprints,
  circle: Circle,
  wrench: Wrench,
  package: Package,
}

const PRICE_OPTIONS = [
  { label: '1.000 €', value: 1_000 },
  { label: '2.000 €', value: 2_000 },
  { label: '5.000 €', value: 5_000 },
  { label: '10.000 €', value: 10_000 },
  { label: '20.000 €', value: 20_000 },
  { label: '50.000 €', value: 50_000 },
]

const YEAR_OPTIONS: number[] = []
for (let y = new Date().getFullYear(); y >= 1980; y--) YEAR_OPTIONS.push(y)

const CC_OPTIONS = [
  { label: 'do 125 cc', value: 125 },
  { label: 'do 300 cc', value: 300 },
  { label: 'do 500 cc', value: 500 },
  { label: 'do 650 cc', value: 650 },
  { label: 'do 750 cc', value: 750 },
  { label: 'do 1.000 cc', value: 1_000 },
  { label: 'do 1.200 cc', value: 1_200 },
  { label: 'do 1.600 cc', value: 1_600 },
]

const KM_OPTIONS = [
  { label: 'do 5.000 km', value: 5_000 },
  { label: 'do 15.000 km', value: 15_000 },
  { label: 'do 30.000 km', value: 30_000 },
  { label: 'do 50.000 km', value: 50_000 },
  { label: 'do 100.000 km', value: 100_000 },
  { label: 'do 200.000 km', value: 200_000 },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCount(n: number): string {
  return new Intl.NumberFormat('sr-RS').format(n)
}

function SelectField({
  label,
  value,
  onChange,
  disabled,
  children,
}: {
  label: string
  value: string | number
  onChange: (v: string) => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="relative">
      <label className="block text-xs text-gray-500 mb-1 font-medium">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white text-dark appearance-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-gray-50 disabled:text-gray-400 cursor-pointer pr-8"
      >
        {children}
      </select>
      <ChevronDown
        size={14}
        className="absolute right-2.5 bottom-[10px] text-gray-400 pointer-events-none"
      />
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function HeroSearch({ categories, cities, initialCount }: HeroSearchProps) {
  const router = useRouter()

  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [brands, setBrands] = useState<Brand[]>([])
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null)
  const [models, setModels] = useState<Model[]>([])
  const [selectedModel, setSelectedModel] = useState<Model | null>(null)
  const [selectedCity, setSelectedCity] = useState<City | null>(null)
  const [maxPrice, setMaxPrice] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  // Motorcycle-specific filters (affect count display only, not URL)
  const [minYear, setMinYear] = useState<number | null>(null)
  const [maxCc, setMaxCc] = useState<number | null>(null)
  const [maxKm, setMaxKm] = useState<number | null>(null)

  const [count, setCount] = useState(initialCount)
  const [countLoading, setCountLoading] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  const isMotocikli = selectedCategory?.slug === 'motocikli'

  // ── Load brands when category changes ──────────────────────────────────────
  useEffect(() => {
    setSelectedBrand(null)
    setBrands([])
    setSelectedModel(null)
    setModels([])

    if (!selectedCategory) return

    const supabase = createClient()
    supabase
      .from('brands')
      .select('id, name, slug')
      .eq('category_id', selectedCategory.id)
      .eq('is_active', true)
      .order('name')
      .then(({ data }) => setBrands(data ?? []))
  }, [selectedCategory])

  // ── Load models when brand changes (only for motocikli) ───────────────────
  useEffect(() => {
    setSelectedModel(null)
    setModels([])

    if (!selectedBrand || !isMotocikli) return

    const supabase = createClient()
    supabase
      .from('models')
      .select('id, name, slug')
      .eq('brand_id', selectedBrand.id)
      .eq('is_active', true)
      .order('name')
      .then(({ data }) => setModels(data ?? []))
  }, [selectedBrand, isMotocikli])

  // ── Debounced count fetch ──────────────────────────────────────────────────
  useEffect(() => {
    clearTimeout(debounceRef.current)
    setCountLoading(true)

    debounceRef.current = setTimeout(async () => {
      try {
        const params = new URLSearchParams()
        if (selectedCategory) params.set('category_id', String(selectedCategory.id))
        if (selectedBrand) params.set('brand_id', String(selectedBrand.id))
        if (selectedCity) params.set('city_id', String(selectedCity.id))
        if (maxPrice) params.set('max_price', String(maxPrice))
        if (searchQuery.trim()) params.set('q', searchQuery.trim())

        const res = await fetch(`/api/listings/count?${params}`)
        const json = await res.json()
        setCount(json.count ?? 0)
      } catch {
        // silently keep previous count
      } finally {
        setCountLoading(false)
      }
    }, 400)

    return () => clearTimeout(debounceRef.current)
  }, [selectedCategory, selectedBrand, selectedCity, maxPrice, searchQuery])

  // ── Handlers ───────────────────────────────────────────────────────────────

  function handleCategorySelect(cat: Category) {
    setSelectedCategory((prev) => (prev?.id === cat.id ? null : cat))
    // Reset motorcycle-specific filters when category changes
    setMinYear(null)
    setMaxCc(null)
    setMaxKm(null)
  }

  function handleSearch() {
    const catSlug = selectedCategory?.slug
    const brandSlug = selectedBrand?.slug

    if (catSlug && brandSlug) {
      router.push(`/${catSlug}/${brandSlug}`)
    } else if (catSlug) {
      router.push(`/${catSlug}`)
    } else {
      router.push('/motocikli')
    }
  }

  function handleReset() {
    setSelectedCategory(null)
    setSelectedBrand(null)
    setSelectedModel(null)
    setSelectedCity(null)
    setMaxPrice(null)
    setSearchQuery('')
    setMinYear(null)
    setMaxCc(null)
    setMaxKm(null)
  }

  const hasFilters =
    selectedCategory ||
    selectedBrand ||
    selectedCity ||
    maxPrice ||
    searchQuery ||
    minYear ||
    maxCc ||
    maxKm

  const moreFiltersHref = selectedCategory?.slug ? `/${selectedCategory.slug}` : '/motocikli'

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <section className="bg-dark py-10 sm:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Heading */}
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
            Pronađi svog savršenog saputnika
          </h1>
          <p className="text-gray-400 text-sm sm:text-base">
            Motocikli, oprema i delovi — sve na jednom mestu
          </p>
        </div>

        {/* Search box */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Text search row */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
            <Search size={18} className="text-gray-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Pretraži motocikle, opremu, delove..."
              className="flex-1 text-sm text-dark placeholder-gray-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="Obriši pretragu"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Category tabs + filters */}
          <div className="flex flex-col lg:flex-row">
            {/* ── Category tabs ── */}
            <div className="lg:w-48 lg:border-r border-gray-100 shrink-0">
              {/* Mobile: horizontal scroll */}
              <div className="flex lg:hidden overflow-x-auto px-2 py-2 gap-1.5">
                {categories.map((cat) => {
                  const Icon = ICON_MAP[cat.icon] ?? Package
                  const isActive = selectedCategory?.id === cat.id
                  return (
                    <button
                      key={cat.id}
                      onClick={() => handleCategorySelect(cat)}
                      className={clsx(
                        'flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors shrink-0',
                        isActive
                          ? 'bg-primary text-white'
                          : 'text-gray-600 bg-gray-100 hover:bg-gray-200',
                      )}
                    >
                      <Icon size={13} />
                      {cat.name}
                    </button>
                  )
                })}
              </div>

              {/* Desktop: vertical list */}
              <div className="hidden lg:flex flex-col py-2">
                {categories.map((cat) => {
                  const Icon = ICON_MAP[cat.icon] ?? Package
                  const isActive = selectedCategory?.id === cat.id
                  return (
                    <button
                      key={cat.id}
                      onClick={() => handleCategorySelect(cat)}
                      className={clsx(
                        'flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition-colors text-left w-full',
                        isActive
                          ? 'bg-primary/10 text-primary border-r-2 border-primary'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-dark',
                      )}
                    >
                      <Icon size={15} className="shrink-0" />
                      {cat.name}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* ── Filters panel ── */}
            <div className="flex-1 p-4">
              {/* Primary filters grid */}
              <div
                className={clsx(
                  'grid gap-3',
                  isMotocikli
                    ? 'grid-cols-2 sm:grid-cols-4'
                    : 'grid-cols-2 sm:grid-cols-3',
                )}
              >
                {/* Marka */}
                <SelectField
                  label="Marka"
                  value={selectedBrand?.id ?? ''}
                  onChange={(v) => {
                    const brand = brands.find((b) => b.id === Number(v)) ?? null
                    setSelectedBrand(brand)
                  }}
                  disabled={brands.length === 0}
                >
                  <option value="">Sve marke</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </SelectField>

                {/* Model (samo za motocikle) */}
                {isMotocikli && (
                  <SelectField
                    label="Model"
                    value={selectedModel?.id ?? ''}
                    onChange={(v) => {
                      const model = models.find((m) => m.id === Number(v)) ?? null
                      setSelectedModel(model)
                    }}
                    disabled={models.length === 0}
                  >
                    <option value="">Svi modeli</option>
                    {models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </SelectField>
                )}

                {/* Cena do */}
                <SelectField
                  label="Cena do"
                  value={maxPrice ?? ''}
                  onChange={(v) => setMaxPrice(v ? Number(v) : null)}
                >
                  <option value="">Bez ograničenja</option>
                  {PRICE_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </SelectField>

                {/* Grad */}
                <SelectField
                  label="Grad"
                  value={selectedCity?.id ?? ''}
                  onChange={(v) => {
                    const city = cities.find((c) => c.id === Number(v)) ?? null
                    setSelectedCity(city)
                  }}
                >
                  <option value="">Svi gradovi</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </SelectField>
              </div>

              {/* Motorcycle-specific extra filters */}
              {isMotocikli && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
                  <SelectField
                    label="Godište od"
                    value={minYear ?? ''}
                    onChange={(v) => setMinYear(v ? Number(v) : null)}
                  >
                    <option value="">Sve godine</option>
                    {YEAR_OPTIONS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </SelectField>

                  <SelectField
                    label="Kubikaža do"
                    value={maxCc ?? ''}
                    onChange={(v) => setMaxCc(v ? Number(v) : null)}
                  >
                    <option value="">Bez ograničenja</option>
                    {CC_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </SelectField>

                  <SelectField
                    label="Kilometraža do"
                    value={maxKm ?? ''}
                    onChange={(v) => setMaxKm(v ? Number(v) : null)}
                  >
                    <option value="">Bez ograničenja</option>
                    {KM_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </SelectField>
                </div>
              )}

              {/* CTA row */}
              <div className="flex flex-wrap items-center gap-3 mt-4">
                <button
                  onClick={handleSearch}
                  className="flex-1 sm:flex-none sm:min-w-[200px] py-2.5 px-6 bg-primary hover:bg-primary-dark text-white font-semibold text-sm rounded-lg transition-colors"
                >
                  {countLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      Pretraži...
                    </span>
                  ) : (
                    `Pretraži ${formatCount(count)} oglasa`
                  )}
                </button>

                <a
                  href={moreFiltersHref}
                  className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary transition-colors"
                >
                  <SlidersHorizontal size={14} />
                  Više filtera
                </a>

                {hasFilters && (
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-1 text-sm text-gray-400 hover:text-gray-700 transition-colors"
                  >
                    <X size={13} />
                    Resetuj
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
