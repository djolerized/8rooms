'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  ChevronDown,
  X,
  SlidersHorizontal,
} from 'lucide-react'
import { CategoryIcon } from '@/lib/category-icons'
import { createClient } from '@/lib/supabase/client'
import clsx from 'clsx'
import { TYPE_SUBCATEGORY_SLUGS, TYPE_SUBCATEGORIES } from '@/lib/constants'
import {
  CONDITION_OPTIONS,
  PRICE_OPTIONS,
  YEAR_OPTIONS,
  ENGINE_TYPE_OPTIONS,
  CC_FROM_OPTIONS,
  CC_TO_OPTIONS,
  KM_OPTIONS,
  EV_SUBCATEGORIES,
  RANGE_KM_OPTIONS,
  HELMET_TYPES,
  HELMET_SIZES,
  CLOTHING_TYPES,
  CLOTHING_SIZES,
  GENDERS,
  MATERIALS,
  BOOT_TYPES,
  SHOE_SIZES_EU,
  TIRE_WIDTHS,
  TIRE_ASPECT_RATIOS,
  TIRE_RIM_SIZES,
  TIRE_POSITIONS,
  EQUIPMENT_TYPES,
  QUAD_TYPES,
} from '@/lib/filter-constants'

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
  slug: string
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
  heroH1?: { line1: string; highlight: string; line2: string }
  tagline?: string
}

type HeroFilters = {
  condition: string
  motorcycle_type: string
  year_min: string
  year_max: string
  cc_min: string
  cc_max: string
  max_km: string
  ev_subcategory: string
  range_min: string
  range_max: string
  helmet_type: string
  helmet_size: string
  clothing_type: string
  clothing_size: string
  gender: string
  material: string
  boot_type: string
  shoe_size_eu: string
  tire_width: string
  tire_aspect_ratio: string
  tire_rim_size: string
  tire_position: string
  compatible_brand: string
  equipment_type: string
  quad_type: string
}

const INITIAL_FILTERS: HeroFilters = {
  condition: '',
  motorcycle_type: '',
  year_min: '',
  year_max: '',
  cc_min: '',
  cc_max: '',
  max_km: '',
  ev_subcategory: '',
  range_min: '',
  range_max: '',
  helmet_type: '',
  helmet_size: '',
  clothing_type: '',
  clothing_size: '',
  gender: '',
  material: '',
  boot_type: '',
  shoe_size_eu: '',
  tire_width: '',
  tire_aspect_ratio: '',
  tire_rim_size: '',
  tire_position: '',
  compatible_brand: '',
  equipment_type: '',
  quad_type: '',
}

// ─── Constants ────────────────────────────────────────────────────────────────


// Categories that have "Više filtera" collapsible section
const CATEGORIES_WITH_MORE_FILTERS = new Set([
  'motocikli',
  'skuteri',
  'elektricna-vozila',
  'kacige',
  'odeca',
  'obuca',
  'gume',
])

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

export default function HeroSearch({ categories, cities, initialCount, onCategoryChange, heroH1, tagline }: HeroSearchProps) {
  const router = useRouter()

  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [brands, setBrands] = useState<Brand[]>([])
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null)
  const [models, setModels] = useState<Model[]>([])
  const [selectedModel, setSelectedModel] = useState<Model | null>(null)
  const [selectedCity, setSelectedCity] = useState<City | null>(null)
  const [maxPrice, setMaxPrice] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<HeroFilters>(INITIAL_FILTERS)
  const [showMoreFilters, setShowMoreFilters] = useState(false)


  const [count, setCount] = useState(initialCount)
  const [countLoading, setCountLoading] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  const catSlug = selectedCategory?.slug ?? ''
  const isMotocikli = catSlug === 'motocikli'
  const isEV = catSlug === 'elektricna-vozila'
  const hasMoreFilters = CATEGORIES_WITH_MORE_FILTERS.has(catSlug)

  const setFilter = useCallback((key: keyof HeroFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }, [])

  // ── Load brands when category changes ──────────────────────────────────────
  useEffect(() => {
    setSelectedBrand(null)
    setBrands([])
    setSelectedModel(null)
    setModels([])

    if (!selectedCategory) return

    // Type-based kategorije nemaju brendove
    if (TYPE_SUBCATEGORY_SLUGS.includes(selectedCategory.slug)) return
    // For "Delovi" load motocikli brands (cat_id=1)

    const supabase = createClient()
    const catIdForBrands = selectedCategory.slug === 'delovi'
      ? categories.find((c) => c.slug === 'motocikli')?.id ?? selectedCategory.id
      : selectedCategory.id

    supabase
      .rpc('get_active_brands', { p_category_id: catIdForBrands })
      .then(({ data }) => setBrands(data ?? []))
  }, [selectedCategory, categories])

  // ── Load models when brand changes (only for motocikli / EV) ───────────────
  useEffect(() => {
    setSelectedModel(null)
    setModels([])

    if (!selectedBrand || !(isMotocikli || isEV)) return

    const supabase = createClient()
    supabase
      .from('models')
      .select('id, name, slug')
      .eq('brand_id', selectedBrand.id)
      .eq('is_active', true)
      .order('name')
      .then(({ data }) => setModels(data ?? []))
  }, [selectedBrand, isMotocikli, isEV])

  // ── Debounced count fetch ──────────────────────────────────────────────────
  useEffect(() => {
    clearTimeout(debounceRef.current)
    setCountLoading(true)

    debounceRef.current = setTimeout(async () => {
      try {
        const params = new URLSearchParams()
        if (selectedCategory) params.set('category_id', String(selectedCategory.id))
        if (selectedBrand) params.set('brand_id', String(selectedBrand.id))
        if (selectedCity) params.set('city', selectedCity.slug)
        if (maxPrice) params.set('max_price', String(maxPrice))
        if (searchQuery.trim()) params.set('q', searchQuery.trim())
        if (selectedModel) params.set('model', selectedModel.name)

        // Pass all active filters
        for (const [key, val] of Object.entries(filters)) {
          if (val) params.set(key, val)
        }

        const res = await fetch(`/api/listings/count?${params}`)
        const json = await res.json()
        setCount(json.count ?? 0)
      } catch {
        // silently keep previous count
      } finally {
        setCountLoading(false)
      }
    }, 300)

    return () => clearTimeout(debounceRef.current)
  }, [selectedCategory, selectedBrand, selectedModel, selectedCity, maxPrice, searchQuery, filters])

  // ── Handlers ───────────────────────────────────────────────────────────────

  function handleCategorySelect(cat: Category) {
    const isDeselecting = selectedCategory?.id === cat.id
    const next = isDeselecting ? null : cat
    setSelectedCategory(next)
    setFilters(INITIAL_FILTERS)
    setSelectedBrand(null)
    setSelectedModel(null)
    setSelectedCity(null)
    setMaxPrice(null)
    setShowMoreFilters(false)

    onCategoryChange?.(next)
  }

  // Helper: za type-based kategoriju, izvuci slug tipa iz filtera
  function getTypeSlugForCategory(catSlug: string, f: HeroFilters): string | null {
    if (catSlug === 'elektricna-vozila' && f.ev_subcategory) {
      // ev_subcategory filter values match URL slugs directly
      return f.ev_subcategory
    }
    if (catSlug === 'odeca' && f.clothing_type) {
      const match = TYPE_SUBCATEGORIES['odeca']?.find(
        (t) => t.name.toLowerCase() === f.clothing_type.toLowerCase()
      )
      return match?.slug ?? null
    }
    if (catSlug === 'obuca' && f.boot_type) {
      const match = TYPE_SUBCATEGORIES['obuca']?.find(
        (t) => t.name.toLowerCase() === f.boot_type.toLowerCase()
      )
      return match?.slug ?? null
    }
    if (catSlug === 'oprema' && f.equipment_type) {
      const match = TYPE_SUBCATEGORIES['oprema']?.find(
        (t) => t.name.toLowerCase() === f.equipment_type.toLowerCase()
      )
      return match?.slug ?? null
    }
    return null
  }

  function removeTypeFilterFromParams(catSlug: string, p: URLSearchParams) {
    if (catSlug === 'elektricna-vozila') p.delete('ev_subcategory')
    if (catSlug === 'odeca') p.delete('clothing_type')
    if (catSlug === 'obuca') p.delete('boot_type')
    if (catSlug === 'oprema') p.delete('equipment_type')
  }

  function handleSearch() {
    const slug = selectedCategory?.slug
    const brandSlug = selectedBrand?.slug

    const params = new URLSearchParams()

    // Add common filters
    if (selectedCity) params.set('city', selectedCity.slug)
    if (maxPrice) params.set('max_price', String(maxPrice))
    if (searchQuery.trim()) params.set('q', searchQuery.trim())
    if (selectedModel) params.set('model', selectedModel.name)

    // Add category-specific filters
    for (const [key, val] of Object.entries(filters)) {
      if (val) params.set(key, val)
    }

    const qs = params.toString()
    const qsSuffix = qs ? `?${qs}` : ''

    // Type-based categories: navigate to /{slug}/{typeSlug}
    if (slug && TYPE_SUBCATEGORY_SLUGS.includes(slug)) {
      const typeSlug = getTypeSlugForCategory(slug, filters)
      if (typeSlug) {
        // Remove the type filter from query params since it's in the URL
        removeTypeFilterFromParams(slug, params)
        const qs2 = params.toString()
        const qs2Suffix = qs2 ? `?${qs2}` : ''
        router.push(`/${slug}/${typeSlug}${qs2Suffix}`)
      } else {
        router.push(`/${slug}${qsSuffix}`)
      }
    } else if (slug && brandSlug) {
      router.push(`/${slug}/${brandSlug}${qsSuffix}`)
    } else if (slug === 'kvadovi' && filters.quad_type) {
      // Quad type becomes URL segment when no brand is selected
      params.delete('quad_type')
      const qs2 = params.toString()
      const qs2Suffix = qs2 ? `?${qs2}` : ''
      router.push(`/kvadovi/${filters.quad_type}${qs2Suffix}`)
    } else if (slug) {
      router.push(`/${slug}${qsSuffix}`)
    } else {
      router.push(`/motocikli${qsSuffix}`)
    }
  }

  function handleReset() {
    setSelectedCategory(null)
    setSelectedBrand(null)
    setSelectedModel(null)
    setSelectedCity(null)
    setMaxPrice(null)
    setSearchQuery('')
    setFilters(INITIAL_FILTERS)
    setShowMoreFilters(false)
    window.history.pushState(null, '', '/')
    onCategoryChange?.(null)
  }

  const hasFilters =
    selectedCategory ||
    selectedBrand ||
    selectedCity ||
    maxPrice ||
    searchQuery ||
    Object.values(filters).some(Boolean)

  // ── Determine grid columns for primary row ─────────────────────────────────
  function getPrimaryColCount(): number {
    // Count how many primary fields are visible
    switch (catSlug) {
      case 'motocikli': return 4 // Marka, Model, Cena, Grad
      case 'elektricna-vozila': return 4 // Marka, Podkategorija, Cena, Grad
      case 'kacige': return 4 // Marka, Tip kacige, Cena, Grad
      case 'odeca': return 4 // Tip odeće, Marka, Cena, Grad
      case 'obuca': return 4 // Tip obuće, Marka, Cena, Grad
      case 'gume': return 4 // Marka, Pozicija, Cena, Grad
      case 'delovi': return 4 // Kompatibilna marka, Stanje, Cena, Grad
      case 'kvadovi': return 4 // Marka, Tip, Cena, Grad
      case 'oprema': return 4 // Tip opreme, Stanje, Cena, Grad
      default: return 2 // Cena, Grad (no category selected)
    }
  }

  const primaryCols = getPrimaryColCount()

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <section className="bg-white py-10 sm:py-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
        {/* Heading */}
        <div className="text-center mb-8">
          <h1 className="text-[40px] font-bold text-[#1A1A1A] leading-tight mb-3">
            {heroH1?.line1 ?? 'Kupi ili prodaj'}{' '}
            <span className="text-[#E86517]">{heroH1?.highlight ?? 'savršen motocikl'}</span>{' '}
            {heroH1?.line2 ?? 'u Srbiji'}
          </h1>
          <p className="text-lg text-[#717171]">{tagline ?? 'Oglasnik za motore, skutere, kvadove, električna vozila i prateću opremu.'}</p>
        </div>

        {/* Filter box */}
        <div className="bg-white border border-[#EBEBEB] rounded-2xl shadow-md p-6">
          {/* Category tabs */}
          <div className="flex items-center overflow-x-auto -mx-1 px-1 pb-4 mb-5 border-b border-[#EBEBEB]">
            {categories.map((cat) => {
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
                  <CategoryIcon slug={cat.slug} size={24} active={isActive} className={isActive ? 'text-[#E86517]' : ''} />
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
              primaryCols === 4
                ? 'grid-cols-2 sm:grid-cols-4'
                : 'grid-cols-2',
            )}
          >
            {/* ── No category selected ── */}
            {!selectedCategory && (
              <>
                <SelectField
                  label="Cena do"
                  value={maxPrice ?? ''}
                  onChange={(v) => setMaxPrice(v ? Number(v) : null)}
                >
                  <option value="">Bez ograničenja</option>
                  {PRICE_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Grad"
                  value={selectedCity?.slug ?? ''}
                  onChange={(v) => {
                    const city = cities.find((c) => c.slug === v) ?? null
                    setSelectedCity(city)
                  }}
                >
                  <option value="">Svi gradovi</option>
                  {cities.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </SelectField>
              </>
            )}

            {/* ── Motocikli ── */}
            {catSlug === 'motocikli' && (
              <>
                <SelectField
                  label="Marka"
                  value={selectedBrand?.id ?? ''}
                  onChange={(v) => {
                    setSelectedBrand(brands.find((b) => b.id === Number(v)) ?? null)
                  }}
                  disabled={brands.length === 0}
                >
                  <option value="">Sve marke</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Model"
                  value={selectedModel?.id ?? ''}
                  onChange={(v) => {
                    setSelectedModel(models.find((m) => m.id === Number(v)) ?? null)
                  }}
                  disabled={models.length === 0}
                >
                  <option value="">Svi modeli</option>
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Cena do"
                  value={maxPrice ?? ''}
                  onChange={(v) => setMaxPrice(v ? Number(v) : null)}
                >
                  <option value="">Bez ograničenja</option>
                  {PRICE_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Grad"
                  value={selectedCity?.slug ?? ''}
                  onChange={(v) => setSelectedCity(cities.find((c) => c.slug === v) ?? null)}
                >
                  <option value="">Svi gradovi</option>
                  {cities.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </SelectField>
              </>
            )}

            {/* ── Električna vozila ── */}
            {catSlug === 'elektricna-vozila' && (
              <>
                <SelectField
                  label="Marka"
                  value={selectedBrand?.id ?? ''}
                  onChange={(v) => setSelectedBrand(brands.find((b) => b.id === Number(v)) ?? null)}
                  disabled={brands.length === 0}
                >
                  <option value="">Sve marke</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Podkategorija"
                  value={filters.ev_subcategory}
                  onChange={(v) => setFilter('ev_subcategory', v)}
                >
                  <option value="">Sve</option>
                  {EV_SUBCATEGORIES.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Cena do"
                  value={maxPrice ?? ''}
                  onChange={(v) => setMaxPrice(v ? Number(v) : null)}
                >
                  <option value="">Bez ograničenja</option>
                  {PRICE_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Grad"
                  value={selectedCity?.slug ?? ''}
                  onChange={(v) => setSelectedCity(cities.find((c) => c.slug === v) ?? null)}
                >
                  <option value="">Svi gradovi</option>
                  {cities.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </SelectField>
              </>
            )}

            {/* ── Kacige ── */}
            {catSlug === 'kacige' && (
              <>
                <SelectField
                  label="Marka"
                  value={selectedBrand?.id ?? ''}
                  onChange={(v) => setSelectedBrand(brands.find((b) => b.id === Number(v)) ?? null)}
                  disabled={brands.length === 0}
                >
                  <option value="">Sve marke</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Tip kacige"
                  value={filters.helmet_type}
                  onChange={(v) => setFilter('helmet_type', v)}
                >
                  <option value="">Sve</option>
                  {HELMET_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Cena do"
                  value={maxPrice ?? ''}
                  onChange={(v) => setMaxPrice(v ? Number(v) : null)}
                >
                  <option value="">Bez ograničenja</option>
                  {PRICE_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Grad"
                  value={selectedCity?.slug ?? ''}
                  onChange={(v) => setSelectedCity(cities.find((c) => c.slug === v) ?? null)}
                >
                  <option value="">Svi gradovi</option>
                  {cities.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </SelectField>
              </>
            )}

            {/* ── Odeća ── */}
            {catSlug === 'odeca' && (
              <>
                <SelectField
                  label="Tip odeće"
                  value={filters.clothing_type}
                  onChange={(v) => setFilter('clothing_type', v)}
                >
                  <option value="">Sve</option>
                  {CLOTHING_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Marka"
                  value={selectedBrand?.id ?? ''}
                  onChange={(v) => setSelectedBrand(brands.find((b) => b.id === Number(v)) ?? null)}
                  disabled={brands.length === 0}
                >
                  <option value="">Sve marke</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Cena do"
                  value={maxPrice ?? ''}
                  onChange={(v) => setMaxPrice(v ? Number(v) : null)}
                >
                  <option value="">Bez ograničenja</option>
                  {PRICE_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Grad"
                  value={selectedCity?.slug ?? ''}
                  onChange={(v) => setSelectedCity(cities.find((c) => c.slug === v) ?? null)}
                >
                  <option value="">Svi gradovi</option>
                  {cities.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </SelectField>
              </>
            )}

            {/* ── Obuća ── */}
            {catSlug === 'obuca' && (
              <>
                <SelectField
                  label="Tip obuće"
                  value={filters.boot_type}
                  onChange={(v) => setFilter('boot_type', v)}
                >
                  <option value="">Sve</option>
                  {BOOT_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Marka"
                  value={selectedBrand?.id ?? ''}
                  onChange={(v) => setSelectedBrand(brands.find((b) => b.id === Number(v)) ?? null)}
                  disabled={brands.length === 0}
                >
                  <option value="">Sve marke</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Cena do"
                  value={maxPrice ?? ''}
                  onChange={(v) => setMaxPrice(v ? Number(v) : null)}
                >
                  <option value="">Bez ograničenja</option>
                  {PRICE_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Grad"
                  value={selectedCity?.slug ?? ''}
                  onChange={(v) => setSelectedCity(cities.find((c) => c.slug === v) ?? null)}
                >
                  <option value="">Svi gradovi</option>
                  {cities.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </SelectField>
              </>
            )}

            {/* ── Gume ── */}
            {catSlug === 'gume' && (
              <>
                <SelectField
                  label="Marka"
                  value={selectedBrand?.id ?? ''}
                  onChange={(v) => setSelectedBrand(brands.find((b) => b.id === Number(v)) ?? null)}
                  disabled={brands.length === 0}
                >
                  <option value="">Sve marke</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Pozicija"
                  value={filters.tire_position}
                  onChange={(v) => setFilter('tire_position', v)}
                >
                  <option value="">Sve</option>
                  {TIRE_POSITIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Cena do"
                  value={maxPrice ?? ''}
                  onChange={(v) => setMaxPrice(v ? Number(v) : null)}
                >
                  <option value="">Bez ograničenja</option>
                  {PRICE_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Grad"
                  value={selectedCity?.slug ?? ''}
                  onChange={(v) => setSelectedCity(cities.find((c) => c.slug === v) ?? null)}
                >
                  <option value="">Svi gradovi</option>
                  {cities.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </SelectField>
              </>
            )}

            {/* ── Delovi ── */}
            {catSlug === 'delovi' && (
              <>
                <SelectField
                  label="Kompatibilna marka"
                  value={filters.compatible_brand}
                  onChange={(v) => setFilter('compatible_brand', v)}
                  disabled={brands.length === 0}
                >
                  <option value="">Sve marke</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.name}>{b.name}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Stanje"
                  value={filters.condition}
                  onChange={(v) => setFilter('condition', v)}
                >
                  <option value="">Sve</option>
                  {CONDITION_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Cena do"
                  value={maxPrice ?? ''}
                  onChange={(v) => setMaxPrice(v ? Number(v) : null)}
                >
                  <option value="">Bez ograničenja</option>
                  {PRICE_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Grad"
                  value={selectedCity?.slug ?? ''}
                  onChange={(v) => setSelectedCity(cities.find((c) => c.slug === v) ?? null)}
                >
                  <option value="">Svi gradovi</option>
                  {cities.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </SelectField>
              </>
            )}

            {/* ── Kvadovi ── */}
            {catSlug === 'kvadovi' && (
              <>
                <SelectField
                  label="Marka"
                  value={selectedBrand?.id ?? ''}
                  onChange={(v) => setSelectedBrand(brands.find((b) => b.id === Number(v)) ?? null)}
                  disabled={brands.length === 0}
                >
                  <option value="">Sve marke</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Tip"
                  value={filters.quad_type}
                  onChange={(v) => setFilter('quad_type', v)}
                >
                  <option value="">Sve</option>
                  {QUAD_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Cena do"
                  value={maxPrice ?? ''}
                  onChange={(v) => setMaxPrice(v ? Number(v) : null)}
                >
                  <option value="">Bez ograničenja</option>
                  {PRICE_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Grad"
                  value={selectedCity?.slug ?? ''}
                  onChange={(v) => setSelectedCity(cities.find((c) => c.slug === v) ?? null)}
                >
                  <option value="">Svi gradovi</option>
                  {cities.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </SelectField>
              </>
            )}

            {/* ── Oprema ── */}
            {catSlug === 'oprema' && (
              <>
                <SelectField
                  label="Tip opreme"
                  value={filters.equipment_type}
                  onChange={(v) => setFilter('equipment_type', v)}
                >
                  <option value="">Sve</option>
                  {EQUIPMENT_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Stanje"
                  value={filters.condition}
                  onChange={(v) => setFilter('condition', v)}
                >
                  <option value="">Sve</option>
                  {CONDITION_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Cena do"
                  value={maxPrice ?? ''}
                  onChange={(v) => setMaxPrice(v ? Number(v) : null)}
                >
                  <option value="">Bez ograničenja</option>
                  {PRICE_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </SelectField>

                <SelectField
                  label="Grad"
                  value={selectedCity?.slug ?? ''}
                  onChange={(v) => setSelectedCity(cities.find((c) => c.slug === v) ?? null)}
                >
                  <option value="">Svi gradovi</option>
                  {cities.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </SelectField>
              </>
            )}
          </div>

          {/* Collapsible extra filters */}
          {hasMoreFilters && (
            <div
              className={clsx(
                'overflow-hidden transition-all duration-300 ease-in-out',
                showMoreFilters ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0',
              )}
            >
              <div className="pt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">

                {/* ── Motocikli extra ── */}
                {catSlug === 'motocikli' && (
                  <>
                    <SelectField
                      label="Godište od"
                      value={filters.year_min}
                      onChange={(v) => setFilter('year_min', v)}
                    >
                      <option value="">Sve godine</option>
                      {YEAR_OPTIONS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Godište do"
                      value={filters.year_max}
                      onChange={(v) => setFilter('year_max', v)}
                    >
                      <option value="">Sve godine</option>
                      {YEAR_OPTIONS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Vrsta motora"
                      value={filters.motorcycle_type}
                      onChange={(v) => setFilter('motorcycle_type', v)}
                    >
                      <option value="">Sve vrste</option>
                      {ENGINE_TYPE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Kubikaža od"
                      value={filters.cc_min}
                      onChange={(v) => setFilter('cc_min', v)}
                    >
                      <option value="">Bez ograničenja</option>
                      {CC_FROM_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Kubikaža do"
                      value={filters.cc_max}
                      onChange={(v) => setFilter('cc_max', v)}
                    >
                      <option value="">Bez ograničenja</option>
                      {CC_TO_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Kilometraža do"
                      value={filters.max_km}
                      onChange={(v) => setFilter('max_km', v)}
                    >
                      <option value="">Bez ograničenja</option>
                      {KM_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Stanje"
                      value={filters.condition}
                      onChange={(v) => setFilter('condition', v)}
                    >
                      <option value="">Sve</option>
                      {CONDITION_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </SelectField>
                  </>
                )}

                {/* ── EV extra ── */}
                {catSlug === 'elektricna-vozila' && (
                  <>
                    <SelectField
                      label="Godište od"
                      value={filters.year_min}
                      onChange={(v) => setFilter('year_min', v)}
                    >
                      <option value="">Sve godine</option>
                      {YEAR_OPTIONS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Godište do"
                      value={filters.year_max}
                      onChange={(v) => setFilter('year_max', v)}
                    >
                      <option value="">Sve godine</option>
                      {YEAR_OPTIONS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Domet od"
                      value={filters.range_min}
                      onChange={(v) => setFilter('range_min', v)}
                    >
                      <option value="">Bez ograničenja</option>
                      {RANGE_KM_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Domet do"
                      value={filters.range_max}
                      onChange={(v) => setFilter('range_max', v)}
                    >
                      <option value="">Bez ograničenja</option>
                      {RANGE_KM_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Stanje"
                      value={filters.condition}
                      onChange={(v) => setFilter('condition', v)}
                    >
                      <option value="">Sve</option>
                      {CONDITION_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </SelectField>
                  </>
                )}

                {/* ── Kacige extra ── */}
                {catSlug === 'kacige' && (
                  <>
                    <SelectField
                      label="Veličina"
                      value={filters.helmet_size}
                      onChange={(v) => setFilter('helmet_size', v)}
                    >
                      <option value="">Sve</option>
                      {HELMET_SIZES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Stanje"
                      value={filters.condition}
                      onChange={(v) => setFilter('condition', v)}
                    >
                      <option value="">Sve</option>
                      {CONDITION_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </SelectField>
                  </>
                )}

                {/* ── Odeća extra ── */}
                {catSlug === 'odeca' && (
                  <>
                    <SelectField
                      label="Veličina"
                      value={filters.clothing_size}
                      onChange={(v) => setFilter('clothing_size', v)}
                    >
                      <option value="">Sve</option>
                      {CLOTHING_SIZES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Pol"
                      value={filters.gender}
                      onChange={(v) => setFilter('gender', v)}
                    >
                      <option value="">Sve</option>
                      {GENDERS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Materijal"
                      value={filters.material}
                      onChange={(v) => setFilter('material', v)}
                    >
                      <option value="">Sve</option>
                      {MATERIALS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Stanje"
                      value={filters.condition}
                      onChange={(v) => setFilter('condition', v)}
                    >
                      <option value="">Sve</option>
                      {CONDITION_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </SelectField>
                  </>
                )}

                {/* ── Obuća extra ── */}
                {catSlug === 'obuca' && (
                  <>
                    <SelectField
                      label="Veličina EU"
                      value={filters.shoe_size_eu}
                      onChange={(v) => setFilter('shoe_size_eu', v)}
                    >
                      <option value="">Sve</option>
                      {SHOE_SIZES_EU.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Pol"
                      value={filters.gender}
                      onChange={(v) => setFilter('gender', v)}
                    >
                      <option value="">Sve</option>
                      {GENDERS.slice(0, 2).map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Stanje"
                      value={filters.condition}
                      onChange={(v) => setFilter('condition', v)}
                    >
                      <option value="">Sve</option>
                      {CONDITION_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </SelectField>
                  </>
                )}

                {/* ── Gume extra ── */}
                {catSlug === 'gume' && (
                  <>
                    <SelectField
                      label="Širina"
                      value={filters.tire_width}
                      onChange={(v) => setFilter('tire_width', v)}
                    >
                      <option value="">Sve</option>
                      {TIRE_WIDTHS.map((w) => (
                        <option key={w} value={w}>{w} mm</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Visina profila"
                      value={filters.tire_aspect_ratio}
                      onChange={(v) => setFilter('tire_aspect_ratio', v)}
                    >
                      <option value="">Sve</option>
                      {TIRE_ASPECT_RATIOS.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Prečnik felge"
                      value={filters.tire_rim_size}
                      onChange={(v) => setFilter('tire_rim_size', v)}
                    >
                      <option value="">Sve</option>
                      {TIRE_RIM_SIZES.map((r) => (
                        <option key={r} value={r}>{r}&quot;</option>
                      ))}
                    </SelectField>

                    <SelectField
                      label="Stanje"
                      value={filters.condition}
                      onChange={(v) => setFilter('condition', v)}
                    >
                      <option value="">Sve</option>
                      {CONDITION_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </SelectField>
                  </>
                )}
              </div>
            </div>
          )}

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

            {hasMoreFilters && (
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
            )}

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
