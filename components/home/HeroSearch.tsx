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
  onCategoryChange?: (category: Category | null) => void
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

const CC_FROM_OPTIONS = [
  { label: '125 cc', value: 125 },
  { label: '300 cc', value: 300 },
  { label: '500 cc', value: 500 },
  { label: '650 cc', value: 650 },
  { label: '750 cc', value: 750 },
  { label: '1.000 cc', value: 1_000 },
  { label: '1.200 cc', value: 1_200 },
  { label: '1.600 cc+', value: 1_600 },
]

const CC_TO_OPTIONS = [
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

const ENGINE_TYPE_OPTIONS = [
  { label: 'Naked', value: 'naked' },
  { label: 'Enduro / Off-road', value: 'enduro' },
  { label: 'Sport', value: 'sport' },
  { label: 'Touring', value: 'touring' },
  { label: 'Cruiser', value: 'cruiser' },
  { label: 'Skuter', value: 'skuter' },
  { label: 'Chopper', value: 'chopper' },
  { label: 'Supermoto', value: 'supermoto' },
  { label: 'Adventure', value: 'adventure' },
  { label: 'Trial', value: 'trial' },
]

const TRANSMISSION_OPTIONS = [
  { label: 'Manuelni', value: 'manual' },
  { label: 'Automatik', value: 'automatic' },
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
      <label className="block text-[11px] uppercase tracking-wide font-semibold text-[#717171] mb-1">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full h-11 text-sm border border-[#EBEBEB] rounded-lg px-3 bg-white text-[#1A1A1A] appearance-none focus:outline-none focus:border-[#E86517] disabled:bg-[#F7F7F7] disabled:text-[#717171] cursor-pointer pr-8"
      >
        {children}
      </select>
      <ChevronDown
        size={14}
        className="absolute right-2.5 bottom-[13px] text-[#717171] pointer-events-none"
      />
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function HeroSearch({ categories, cities, initialCount, onCategoryChange }: HeroSearchProps) {
  const router = useRouter()

  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [brands, setBrands] = useState<Brand[]>([])
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null)
  const [models, setModels] = useState<Model[]>([])
  const [selectedModel, setSelectedModel] = useState<Model | null>(null)
  const [selectedCity, setSelectedCity] = useState<City | null>(null)
  const [maxPrice, setMaxPrice] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  // Motorcycle-specific filters
  const [showMoreFilters, setShowMoreFilters] = useState(false)
  const [engineType, setEngineType] = useState<string | null>(null)
  const [transmission, setTransmission] = useState<string | null>(null)
  const [minYear, setMinYear] = useState<number | null>(null)
  const [maxYear, setMaxYear] = useState<number | null>(null)
  const [minCc, setMinCc] = useState<number | null>(null)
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
      .rpc('get_active_brands', { p_category_id: selectedCategory.id })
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
    const isDeselecting = selectedCategory?.id === cat.id
    const next = isDeselecting ? null : cat
    setSelectedCategory(next)
    setEngineType(null)
    setTransmission(null)
    setMinYear(null)
    setMaxYear(null)
    setMinCc(null)
    setMaxCc(null)
    setMaxKm(null)

    // Update URL without navigation
    window.history.pushState(null, '', next ? `/${next.slug}` : '/')
    onCategoryChange?.(next)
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
    setEngineType(null)
    setTransmission(null)
    setMinYear(null)
    setMaxYear(null)
    setMinCc(null)
    setMaxCc(null)
    setMaxKm(null)
  }

  const hasFilters =
    selectedCategory ||
    selectedBrand ||
    selectedCity ||
    maxPrice ||
    searchQuery ||
    engineType ||
    transmission ||
    minYear ||
    maxYear ||
    minCc ||
    maxCc ||
    maxKm

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <section className="bg-white py-10 sm:py-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
        {/* Heading */}
        <div className="text-center mb-8">
          <h1 className="text-[40px] font-bold text-[#1A1A1A] leading-tight mb-3">
            Pronađi <span className="text-[#E86517]">savršen</span> motor
          </h1>
          <p className="text-lg text-[#717171]">Kupuj i prodaj motocikle u Srbiji</p>
        </div>

        {/* Filter box */}
        <div className="bg-white border border-[#EBEBEB] rounded-2xl shadow-md p-6">
          {/* Category tabs */}
          <div className="flex items-center overflow-x-auto -mx-1 px-1 pb-4 mb-5 border-b border-[#EBEBEB]">
            {categories.map((cat) => {
              const Icon = ICON_MAP[cat.icon] ?? Package
              const isActive = selectedCategory?.id === cat.id
              return (
                <button
                  key={cat.id}
                  onClick={() => handleCategorySelect(cat)}
                  className={clsx(
                    'flex items-center gap-1.5 px-3 py-2 text-sm whitespace-nowrap transition-colors shrink-0 border-b-2 -mb-px',
                    isActive
                      ? 'font-bold text-[#1A1A1A] border-[#E86517]'
                      : 'font-medium text-[#717171] border-transparent hover:text-[#1A1A1A]',
                  )}
                >
                  <Icon size={14} />
                  {cat.name}
                </button>
              )
            })}
          </div>

          {/* Search bar */}
          <div className="relative mb-5">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#717171] pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Pretraži motocikle, opremu, delove..."
              className="w-full h-12 border border-[#EBEBEB] rounded-lg pl-10 pr-10 text-sm text-[#1A1A1A] placeholder:text-[#AAAAAA] focus:outline-none focus:border-[#E86517]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#717171] hover:text-[#1A1A1A] transition-colors"
                aria-label="Obriši pretragu"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Primary filters */}
          <div
            className={clsx(
              'grid gap-3',
              isMotocikli ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3',
            )}
          >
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

          {/* Collapsible extra filters */}
          <div
            className={clsx(
              'overflow-hidden transition-all duration-300 ease-in-out',
              showMoreFilters ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0',
            )}
          >
            <div className="pt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              <SelectField
                label="Vrsta motora"
                value={engineType ?? ''}
                onChange={(v) => setEngineType(v || null)}
              >
                <option value="">Sve vrste</option>
                {ENGINE_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </SelectField>

              <SelectField
                label="Menjač"
                value={transmission ?? ''}
                onChange={(v) => setTransmission(v || null)}
              >
                <option value="">Svi menjači</option>
                {TRANSMISSION_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </SelectField>

              <SelectField
                label="Kubikaža od"
                value={minCc ?? ''}
                onChange={(v) => setMinCc(v ? Number(v) : null)}
              >
                <option value="">Bez ograničenja</option>
                {CC_FROM_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </SelectField>

              <SelectField
                label="Kubikaža do"
                value={maxCc ?? ''}
                onChange={(v) => setMaxCc(v ? Number(v) : null)}
              >
                <option value="">Bez ograničenja</option>
                {CC_TO_OPTIONS.map((o) => (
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
                label="Godište do"
                value={maxYear ?? ''}
                onChange={(v) => setMaxYear(v ? Number(v) : null)}
              >
                <option value="">Sve godine</option>
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>

          {/* CTA row */}
          <div className="flex flex-wrap items-center gap-3 mt-5">
            <button
              onClick={handleSearch}
              className="flex-1 sm:flex-none sm:min-w-[220px] h-12 bg-[#E86517] hover:bg-[#C4530E] text-white font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {countLoading ? (
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                <Search size={16} />
              )}
              {countLoading ? 'Pretraži...' : `Pretraži ${formatCount(count)} oglasa`}
            </button>

            <button
              onClick={() => setShowMoreFilters((v) => !v)}
              className="flex items-center gap-1.5 text-sm text-[#717171] hover:text-[#E86517] transition-colors"
            >
              <SlidersHorizontal size={14} />
              {showMoreFilters ? 'Manje filtera' : 'Više filtera'}
              <ChevronDown
                size={13}
                className={clsx('transition-transform duration-200', showMoreFilters && 'rotate-180')}
              />
            </button>

            {hasFilters && (
              <button
                onClick={handleReset}
                className="flex items-center gap-1 text-sm text-[#717171] hover:text-[#1A1A1A] transition-colors"
              >
                <X size={13} />
                Resetuj
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
