'use client'

import { X } from 'lucide-react'

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type FilterState = {
  condition: string
  price_min: string
  price_max: string
  city: string
  motorcycle_type: string
  year_min: string
  year_max: string
  ev_subcategory: string
  helmet_type: string
  helmet_size: string
  clothing_type: string
  clothing_size: string
  gender: string
  material: string
  boot_type: string
  tire_position: string
  compatible_brand: string
  equipment_type: string
  quad_type: string
  scooter_type: string
}

export const INITIAL_FILTERS: FilterState = {
  condition: '',
  price_min: '',
  price_max: '',
  city: '',
  motorcycle_type: '',
  year_min: '',
  year_max: '',
  ev_subcategory: '',
  helmet_type: '',
  helmet_size: '',
  clothing_type: '',
  clothing_size: '',
  gender: '',
  material: '',
  boot_type: '',
  tire_position: '',
  compatible_brand: '',
  equipment_type: '',
  quad_type: '',
  scooter_type: '',
}

import { BRAND_SUBCATEGORY_SLUGS, TYPE_SUBCATEGORY_SLUGS } from '@/lib/constants'
import {
  YEAR_OPTIONS as YEARS,
  ENGINE_TYPE_OPTIONS,
  EV_SUBCATEGORIES,
  HELMET_TYPES,
  HELMET_SIZES,
  CLOTHING_TYPES,
  CLOTHING_SIZES,
  GENDERS,
  MATERIALS,
  BOOT_TYPES,
  TIRE_POSITIONS,
  EQUIPMENT_TYPES,
  QUAD_TYPES,
  SCOOTER_TYPES,
} from '@/lib/filter-constants'

const MOTORCYCLE_TYPES = ENGINE_TYPE_OPTIONS.map((o) => o.value)

// ─── Pomoćne komponente ───────────────────────────────────────────────────────

function FilterSelect({
  label,
  value,
  onChange,
  options,
  placeholder = 'Sve',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: string[] | { value: string; label: string }[]
  placeholder?: string
}) {
  return (
    <div>
      <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-[#EBEBEB] rounded-lg px-4 py-3 text-sm focus:border-[#E86517] focus:outline-none focus:ring-0 bg-white appearance-none"
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => {
          if (typeof opt === 'string') {
            return <option key={opt} value={opt}>{opt}</option>
          }
          return <option key={opt.value} value={opt.value}>{opt.label}</option>
        })}
      </select>
    </div>
  )
}

function PriceRange({
  min,
  max,
  onMinChange,
  onMaxChange,
}: {
  min: string
  max: string
  onMinChange: (v: string) => void
  onMaxChange: (v: string) => void
}) {
  return (
    <div>
      <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">Cena (€)</label>
      <div className="flex gap-2">
        <input
          type="number"
          placeholder="Od"
          value={min}
          onChange={(e) => onMinChange(e.target.value)}
          className="w-1/2 border border-[#EBEBEB] rounded-lg px-4 py-3 text-sm focus:border-[#E86517] focus:outline-none focus:ring-0 placeholder:text-[#AAAAAA]"
          min={0}
        />
        <input
          type="number"
          placeholder="Do"
          value={max}
          onChange={(e) => onMaxChange(e.target.value)}
          className="w-1/2 border border-[#EBEBEB] rounded-lg px-4 py-3 text-sm focus:border-[#E86517] focus:outline-none focus:ring-0 placeholder:text-[#AAAAAA]"
          min={0}
        />
      </div>
    </div>
  )
}

// ─── Interfejs ────────────────────────────────────────────────────────────────

interface CategoryFiltersProps {
  categorySlug: string
  // Za kategorije sa URL stranicama marki: marke te kategorije
  // Za Delovi: marke motocikala (za compatible_brand)
  // Za Oprema: prazno
  brands: { id: number; name: string; slug: string }[]
  cities: { id: number; name: string; slug: string }[]
  filters: FilterState
  selectedBrandSlug: string | null
  onFilterChange: (key: keyof FilterState, value: string) => void
  onBrandNavigate: (brandSlug: string | null) => void
  onApply: () => void
  onReset: () => void
  onClose?: () => void
  typeSubcategories?: { name: string; slug: string }[]
}

// ─── Komponenta ───────────────────────────────────────────────────────────────

export default function CategoryFilters({
  categorySlug,
  brands,
  cities,
  filters,
  selectedBrandSlug,
  onFilterChange,
  onBrandNavigate,
  onApply,
  onReset,
  onClose,
  typeSubcategories,
}: CategoryFiltersProps) {
  const hasBrandUrlPages = BRAND_SUBCATEGORY_SLUGS.includes(categorySlug)
  const hasTypeUrlPages = TYPE_SUBCATEGORY_SLUGS.includes(categorySlug)

  return (
    <div className="bg-white overflow-hidden">
      {/* Zaglavlje */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#EBEBEB]">
        <span className="font-semibold text-[15px] text-[#1A1A1A]">Filteri</span>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 text-[#717171] hover:text-[#1A1A1A] rounded transition-colors"
            aria-label="Zatvori filtere"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="p-5 space-y-5">

        {/* ── Marka (brand-based kategorije) ── */}
        {hasBrandUrlPages && brands.length > 0 && (
          <FilterSelect
            label="Marka"
            value={selectedBrandSlug ?? ''}
            onChange={(v) => onBrandNavigate(v || null)}
            options={brands.map((b) => ({ value: b.slug, label: b.name }))}
            placeholder="Sve marke"
          />
        )}

        {/* ── Tip (type-based kategorije) ── */}
        {hasTypeUrlPages && typeSubcategories && typeSubcategories.length > 0 && (
          <FilterSelect
            label="Tip"
            value={selectedBrandSlug ?? ''}
            onChange={(v) => onBrandNavigate(v || null)}
            options={typeSubcategories.map((t) => ({ value: t.slug, label: t.name }))}
            placeholder="Svi tipovi"
          />
        )}

        {/* ── Specifični filteri po kategoriji ── */}

        {categorySlug === 'motocikli' && (
          <>
            <FilterSelect
              label="Tip motocikla"
              value={filters.motorcycle_type}
              onChange={(v) => onFilterChange('motorcycle_type', v)}
              options={MOTORCYCLE_TYPES}
            />
            <FilterSelect
              label="Godište od"
              value={filters.year_min}
              onChange={(v) => onFilterChange('year_min', v)}
              options={YEARS.map((y) => ({ value: String(y), label: String(y) }))}
              placeholder="Sve"
            />
            <FilterSelect
              label="Godište do"
              value={filters.year_max}
              onChange={(v) => onFilterChange('year_max', v)}
              options={YEARS.map((y) => ({ value: String(y), label: String(y) }))}
              placeholder="Sve"
            />
          </>
        )}

        {categorySlug === 'elektricna-vozila' && (
          <FilterSelect
            label="Podkategorija"
            value={filters.ev_subcategory}
            onChange={(v) => onFilterChange('ev_subcategory', v)}
            options={EV_SUBCATEGORIES}
          />
        )}

        {categorySlug === 'kacige' && (
          <>
            <FilterSelect
              label="Tip kacige"
              value={filters.helmet_type}
              onChange={(v) => onFilterChange('helmet_type', v)}
              options={HELMET_TYPES}
            />
            <FilterSelect
              label="Veličina"
              value={filters.helmet_size}
              onChange={(v) => onFilterChange('helmet_size', v)}
              options={HELMET_SIZES}
            />
          </>
        )}

        {categorySlug === 'odeca' && (
          <>
            <FilterSelect
              label="Tip odeće"
              value={filters.clothing_type}
              onChange={(v) => onFilterChange('clothing_type', v)}
              options={CLOTHING_TYPES}
            />
            <FilterSelect
              label="Pol"
              value={filters.gender}
              onChange={(v) => onFilterChange('gender', v)}
              options={GENDERS}
            />
            <FilterSelect
              label="Veličina"
              value={filters.clothing_size}
              onChange={(v) => onFilterChange('clothing_size', v)}
              options={CLOTHING_SIZES}
            />
            <FilterSelect
              label="Materijal"
              value={filters.material}
              onChange={(v) => onFilterChange('material', v)}
              options={MATERIALS}
            />
          </>
        )}

        {categorySlug === 'obuca' && (
          <>
            <FilterSelect
              label="Tip obuće"
              value={filters.boot_type}
              onChange={(v) => onFilterChange('boot_type', v)}
              options={BOOT_TYPES}
            />
            <FilterSelect
              label="Pol"
              value={filters.gender}
              onChange={(v) => onFilterChange('gender', v)}
              options={GENDERS.slice(0, 2)} // Muško, Žensko
            />
          </>
        )}

        {categorySlug === 'gume' && (
          <FilterSelect
            label="Pozicija"
            value={filters.tire_position}
            onChange={(v) => onFilterChange('tire_position', v)}
            options={TIRE_POSITIONS}
          />
        )}

        {categorySlug === 'delovi' && brands.length > 0 && (
          <FilterSelect
            label="Kompatibilna marka"
            value={filters.compatible_brand}
            onChange={(v) => onFilterChange('compatible_brand', v)}
            options={brands.map((b) => ({ value: b.name, label: b.name }))}
          />
        )}

        {categorySlug === 'kvadovi' && (
          <FilterSelect
            label="Tip kvada"
            value={filters.quad_type}
            onChange={(v) => onFilterChange('quad_type', v)}
            options={QUAD_TYPES}
          />
        )}

        {categorySlug === 'skuteri' && (
          <>
            <FilterSelect
              label="Tip skutera"
              value={filters.scooter_type}
              onChange={(v) => onFilterChange('scooter_type', v)}
              options={SCOOTER_TYPES}
            />
            <FilterSelect
              label="Godište od"
              value={filters.year_min}
              onChange={(v) => onFilterChange('year_min', v)}
              options={YEARS.map((y) => ({ value: String(y), label: String(y) }))}
              placeholder="Sve"
            />
            <FilterSelect
              label="Godište do"
              value={filters.year_max}
              onChange={(v) => onFilterChange('year_max', v)}
              options={YEARS.map((y) => ({ value: String(y), label: String(y) }))}
              placeholder="Sve"
            />
          </>
        )}

        {categorySlug === 'oprema' && (
          <FilterSelect
            label="Tip opreme"
            value={filters.equipment_type}
            onChange={(v) => onFilterChange('equipment_type', v)}
            options={EQUIPMENT_TYPES}
          />
        )}

        {/* ── Zajednički filteri ── */}

        <FilterSelect
          label="Stanje"
          value={filters.condition}
          onChange={(v) => onFilterChange('condition', v)}
          options={[
            { value: 'novo', label: 'Novo' },
            { value: 'polovno_garancija', label: 'Polovno sa garancijom' },
            { value: 'polovno', label: 'Polovno' },
          ]}
        />

        <PriceRange
          min={filters.price_min}
          max={filters.price_max}
          onMinChange={(v) => onFilterChange('price_min', v)}
          onMaxChange={(v) => onFilterChange('price_max', v)}
        />

        <FilterSelect
          label="Grad"
          value={filters.city}
          onChange={(v) => onFilterChange('city', v)}
          options={cities.map((c) => ({ value: c.slug, label: c.name }))}
        />

        {/* ── Dugmad ── */}
        <div className="pt-4 border-t border-[#EBEBEB] space-y-3">
          <button
            onClick={onApply}
            className="w-full px-6 py-3 bg-[#E86517] text-white text-sm font-semibold rounded-lg hover:bg-[#C4530E] transition-colors"
          >
            Primeni
          </button>
          <button
            onClick={onReset}
            className="w-full text-sm text-[#717171] hover:text-[#1A1A1A] transition-colors"
          >
            Resetuj filtere
          </button>
        </div>
      </div>
    </div>
  )
}
