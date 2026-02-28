'use client'

import { X } from 'lucide-react'

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type FilterState = {
  condition: string
  price_min: string
  price_max: string
  city_id: string
  motorcycle_type: string
  year_min: string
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
}

export const INITIAL_FILTERS: FilterState = {
  condition: '',
  price_min: '',
  price_max: '',
  city_id: '',
  motorcycle_type: '',
  year_min: '',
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
}

// Kategorije koje imaju stranice po marki (menjaju URL)
export const CATEGORIES_WITH_BRAND_PAGES = [
  'motocikli',
  'elektricna-vozila',
  'kacige',
  'odeca',
  'obuca',
  'gume',
]

// ─── Konstante za select opcije ───────────────────────────────────────────────

const YEARS = Array.from({ length: 2026 - 1990 }, (_, i) => 2025 - i)

const MOTORCYCLE_TYPES = [
  'Naked', 'Sport', 'Touring', 'Enduro', 'Cross',
  'Scooter', 'Chopper/Cruiser', 'Adventure', 'Café Racer', 'Klasični',
]

const EV_SUBCATEGORIES: { value: string; label: string }[] = [
  { value: 'elektricni-motor', label: 'Električni motor' },
  { value: 'elektricni-tricikl', label: 'Električni tricikl' },
  { value: 'elektricni-kvad', label: 'Električni kvad' },
  { value: 'elektricni-trotinet', label: 'Električni trotinet' },
  { value: 'elektricni-bicikl', label: 'Električni bicikl' },
]

const HELMET_TYPES = ['Integralna', 'Jet (Otvorena)', 'Modular (Preklopna)', 'Off-road/MX', 'Dual Sport']
const HELMET_SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']

const CLOTHING_TYPES = ['Jakna', 'Pantalone', 'Pojas', 'Rukavice', 'Aktivni veš']
const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']
const GENDERS = ['Muško', 'Žensko', 'Unisex']
const MATERIALS = ['Koža', 'Tekstil', 'Kombinirano']

const BOOT_TYPES = ['Touring', 'Sport/Racing', 'Adventure/Off-road', 'Urban/Casual', 'MX/Enduro']

const TIRE_POSITIONS = ['Prednja', 'Zadnja', 'Univerzalna']

const EQUIPMENT_TYPES = [
  'GPS i navigacija', 'Torbe i kofera', 'Brave i sigurnost',
  'Komunikacija (Bluetooth)', 'Zaštita za motor', 'Ostala oprema',
]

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
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-white"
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
      <label className="block text-xs font-medium text-gray-600 mb-1">Cena (€)</label>
      <div className="flex gap-2">
        <input
          type="number"
          placeholder="Od"
          value={min}
          onChange={(e) => onMinChange(e.target.value)}
          className="w-1/2 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
          min={0}
        />
        <input
          type="number"
          placeholder="Do"
          value={max}
          onChange={(e) => onMaxChange(e.target.value)}
          className="w-1/2 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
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
  cities: { id: number; name: string }[]
  filters: FilterState
  selectedBrandSlug: string | null
  onFilterChange: (key: keyof FilterState, value: string) => void
  onBrandNavigate: (brandSlug: string | null) => void
  onApply: () => void
  onReset: () => void
  onClose?: () => void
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
}: CategoryFiltersProps) {
  const hasBrandUrlPages = CATEGORIES_WITH_BRAND_PAGES.includes(categorySlug)

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Zaglavlje */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <span className="font-semibold text-sm text-dark">Filteri</span>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-dark rounded"
            aria-label="Zatvori filtere"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="p-4 space-y-4">

        {/* ── Marka (kategorije sa URL stranicama) ── */}
        {hasBrandUrlPages && brands.length > 0 && (
          <FilterSelect
            label="Marka"
            value={selectedBrandSlug ?? ''}
            onChange={(v) => onBrandNavigate(v || null)}
            options={brands.map((b) => ({ value: b.slug, label: b.name }))}
            placeholder="Sve marke"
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
          value={filters.city_id}
          onChange={(v) => onFilterChange('city_id', v)}
          options={cities.map((c) => ({ value: String(c.id), label: c.name }))}
        />

        {/* ── Dugmad ── */}
        <div className="flex gap-2 pt-2 border-t border-gray-100">
          <button
            onClick={onReset}
            className="flex-1 px-4 py-2 border border-gray-300 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
          >
            Resetuj
          </button>
          <button
            onClick={onApply}
            className="flex-1 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors"
          >
            Primeni
          </button>
        </div>
      </div>
    </div>
  )
}
