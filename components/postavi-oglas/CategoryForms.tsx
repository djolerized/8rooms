'use client'

import { FormField, fieldCls } from './shared'

type Brand = { id: number; name: string }
type Attrs = Record<string, unknown>

// ─── KacigaForm ───────────────────────────────────────────────────────────────

const HELMET_TYPES = ['Integralna', 'Jet (Otvorena)', 'Modular (Preklopna)', 'Off-road/MX', 'Dual Sport']

type KacigaProps = {
  attrs: Attrs
  onChange: (attrs: Attrs) => void
  brandId: string
  onBrandChange: (id: string) => void
  brands: Brand[]
  errors: Record<string, string>
}

export function KacigaForm({ attrs, onChange, brandId, onBrandChange, brands, errors }: KacigaProps) {
  function set(key: string, value: unknown) {
    onChange({ ...attrs, [key]: value })
  }

  return (
    <div className="space-y-5">

      <FormField label="Marka" required error={errors.brand}>
        <select
          value={brandId}
          onChange={(e) => {
            const selected = brands.find((b) => String(b.id) === e.target.value)
            onBrandChange(e.target.value)
            onChange({ ...attrs, brand: selected?.name ?? '' })
          }}
          className={fieldCls(!!errors.brand)}
        >
          <option value="">Odaberite marku</option>
          {brands.map((b) => (
            <option key={b.id} value={String(b.id)}>{b.name}</option>
          ))}
        </select>
      </FormField>

      <FormField label="Model" error={errors.model}>
        <input
          type="text" placeholder="npr. Quantic (opciono)"
          value={String(attrs.model ?? '')}
          onChange={(e) => set('model', e.target.value)}
          className={fieldCls(!!errors.model)}
        />
      </FormField>

      <FormField label="Tip kacige" required error={errors.helmet_type}>
        <select
          value={String(attrs.helmet_type ?? '')}
          onChange={(e) => set('helmet_type', e.target.value)}
          className={fieldCls(!!errors.helmet_type)}
        >
          <option value="">Odaberite tip</option>
          {HELMET_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </FormField>

      <FormField label="Veličina" required error={errors.size}>
        <input
          type="text" placeholder="npr. L, XL, 59"
          value={String(attrs.size ?? '')}
          onChange={(e) => set('size', e.target.value)}
          className={fieldCls(!!errors.size)}
        />
      </FormField>

    </div>
  )
}

// ─── OdecaForm ────────────────────────────────────────────────────────────────

const CLOTHING_TYPES = ['Jakna', 'Pantalone', 'Pojas', 'Rukavice', 'Aktivni veš']
const GENDERS = ['Muško', 'Žensko', 'Unisex']
const MATERIALS = ['Koža', 'Tekstil', 'Kombinirano']

type SimpleProps = {
  attrs: Attrs
  onChange: (attrs: Attrs) => void
  errors: Record<string, string>
}

export function OdecaForm({ attrs, onChange, errors }: SimpleProps) {
  function set(key: string, value: unknown) {
    onChange({ ...attrs, [key]: value })
  }

  return (
    <div className="space-y-5">

      <FormField label="Tip odeće" required error={errors.clothing_type}>
        <select
          value={String(attrs.clothing_type ?? '')}
          onChange={(e) => set('clothing_type', e.target.value)}
          className={fieldCls(!!errors.clothing_type)}
        >
          <option value="">Odaberite tip</option>
          {CLOTHING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </FormField>

      <FormField label="Proizvođač" error={errors.brand}>
        <input
          type="text" placeholder="npr. Alpinestars"
          value={String(attrs.brand ?? '')}
          onChange={(e) => set('brand', e.target.value)}
          className={fieldCls(!!errors.brand)}
        />
      </FormField>

      <FormField label="Veličina" required error={errors.size}>
        <input
          type="text" placeholder="npr. XL, 52"
          value={String(attrs.size ?? '')}
          onChange={(e) => set('size', e.target.value)}
          className={fieldCls(!!errors.size)}
        />
      </FormField>

      <FormField label="Pol" required error={errors.gender}>
        <select
          value={String(attrs.gender ?? '')}
          onChange={(e) => set('gender', e.target.value)}
          className={fieldCls(!!errors.gender)}
        >
          <option value="">Odaberite pol</option>
          {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
      </FormField>

      <FormField label="Materijal" required error={errors.material}>
        <select
          value={String(attrs.material ?? '')}
          onChange={(e) => set('material', e.target.value)}
          className={fieldCls(!!errors.material)}
        >
          <option value="">Odaberite materijal</option>
          {MATERIALS.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </FormField>

    </div>
  )
}

// ─── ObucaForm ────────────────────────────────────────────────────────────────

const BOOT_TYPES = ['Touring', 'Sport/Racing', 'Adventure/Off-road', 'Urban/Casual', 'MX/Enduro']

export function ObucaForm({ attrs, onChange, errors }: SimpleProps) {
  function set(key: string, value: unknown) {
    onChange({ ...attrs, [key]: value })
  }

  return (
    <div className="space-y-5">

      <FormField label="Tip obuće" required error={errors.boot_type}>
        <select
          value={String(attrs.boot_type ?? '')}
          onChange={(e) => set('boot_type', e.target.value)}
          className={fieldCls(!!errors.boot_type)}
        >
          <option value="">Odaberite tip</option>
          {BOOT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </FormField>

      <FormField label="Proizvođač" error={errors.brand}>
        <input
          type="text" placeholder="npr. Sidi"
          value={String(attrs.brand ?? '')}
          onChange={(e) => set('brand', e.target.value)}
          className={fieldCls(!!errors.brand)}
        />
      </FormField>

      <FormField label="Veličina (EU)" required error={errors.size_eu}>
        <input
          type="number" min="30" max="55" placeholder="npr. 44"
          value={String(attrs.size_eu ?? '')}
          onChange={(e) => set('size_eu', e.target.value ? Number(e.target.value) : '')}
          className={fieldCls(!!errors.size_eu)}
        />
      </FormField>

      <FormField label="Pol" required error={errors.gender}>
        <select
          value={String(attrs.gender ?? '')}
          onChange={(e) => set('gender', e.target.value)}
          className={fieldCls(!!errors.gender)}
        >
          <option value="">Odaberite pol</option>
          {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
      </FormField>

    </div>
  )
}

// ─── GumaForm ─────────────────────────────────────────────────────────────────

const TIRE_POSITIONS = ['Prednja', 'Zadnja', 'Univerzalna']

type GumaProps = {
  attrs: Attrs
  onChange: (attrs: Attrs) => void
  brandId: string
  onBrandChange: (id: string) => void
  brands: Brand[]
  errors: Record<string, string>
}

export function GumaForm({ attrs, onChange, brandId, onBrandChange, brands, errors }: GumaProps) {
  function set(key: string, value: unknown) {
    onChange({ ...attrs, [key]: value })
  }

  return (
    <div className="space-y-5">

      <FormField label="Proizvođač" required error={errors.brand}>
        <select
          value={brandId}
          onChange={(e) => {
            const selected = brands.find((b) => String(b.id) === e.target.value)
            onBrandChange(e.target.value)
            onChange({ ...attrs, brand: selected?.name ?? '' })
          }}
          className={fieldCls(!!errors.brand)}
        >
          <option value="">Odaberite proizvođača</option>
          {brands.map((b) => (
            <option key={b.id} value={String(b.id)}>{b.name}</option>
          ))}
        </select>
      </FormField>

      {/* Dimenzije gume */}
      <div>
        <p className="block text-sm font-medium text-dark mb-1">
          Dimenzija gume <span className="text-red-500">*</span>
          <span className="text-gray-400 font-normal ml-1 text-xs">(prikazuje se kao 120/70 R17)</span>
        </p>
        <div className="grid grid-cols-3 gap-3">
          <FormField label="Širina" error={errors.width}>
            <input
              type="number" min="50" max="350" placeholder="120"
              value={String(attrs.width ?? '')}
              onChange={(e) => set('width', e.target.value ? Number(e.target.value) : '')}
              className={fieldCls(!!errors.width)}
            />
          </FormField>
          <FormField label="Visina profila" error={errors.aspect_ratio}>
            <input
              type="number" min="20" max="100" placeholder="70"
              value={String(attrs.aspect_ratio ?? '')}
              onChange={(e) => set('aspect_ratio', e.target.value ? Number(e.target.value) : '')}
              className={fieldCls(!!errors.aspect_ratio)}
            />
          </FormField>
          <FormField label="Prečnik (R)" error={errors.rim_size}>
            <input
              type="number" min="10" max="30" placeholder="17"
              value={String(attrs.rim_size ?? '')}
              onChange={(e) => set('rim_size', e.target.value ? Number(e.target.value) : '')}
              className={fieldCls(!!errors.rim_size)}
            />
          </FormField>
        </div>
      </div>

      <FormField label="Pozicija" required error={errors.position}>
        <select
          value={String(attrs.position ?? '')}
          onChange={(e) => set('position', e.target.value)}
          className={fieldCls(!!errors.position)}
        >
          <option value="">Odaberite poziciju</option>
          {TIRE_POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </FormField>

      <FormField label="DOT oznaka" error={errors.dot}>
        <input
          type="text" placeholder="npr. 1823 (opciono)"
          value={String(attrs.dot ?? '')}
          onChange={(e) => set('dot', e.target.value)}
          className={fieldCls(!!errors.dot)}
        />
      </FormField>

    </div>
  )
}

// ─── DeloviForm ───────────────────────────────────────────────────────────────

type DeloviProps = {
  attrs: Attrs
  onChange: (attrs: Attrs) => void
  brandId: string
  onBrandChange: (id: string) => void
  motoBrands: Brand[]
  errors: Record<string, string>
}

export function DeloviForm({ attrs, onChange, brandId, onBrandChange, motoBrands, errors }: DeloviProps) {
  return (
    <div className="space-y-5">
      <FormField
        label="Kompatibilna marka"
        error={errors.compatible_brand}
      >
        <select
          value={brandId}
          onChange={(e) => {
            const selected = motoBrands.find((b) => String(b.id) === e.target.value)
            onBrandChange(e.target.value)
            onChange({ ...attrs, compatible_brand: selected?.name ?? '' })
          }}
          className={fieldCls(!!errors.compatible_brand)}
        >
          <option value="">Universalni / Odaberite marku</option>
          {motoBrands.map((b) => (
            <option key={b.id} value={String(b.id)}>{b.name}</option>
          ))}
        </select>
      </FormField>
    </div>
  )
}

// ─── OpremaForm ───────────────────────────────────────────────────────────────

const EQUIPMENT_TYPES = [
  'GPS i navigacija',
  'Torbe i koferi',
  'Brave i sigurnost',
  'Komunikacija (Bluetooth)',
  'Zaštita za motor',
  'Ostala oprema',
]

export function OpremaForm({ attrs, onChange, errors }: SimpleProps) {
  return (
    <FormField label="Tip opreme" required error={errors.equipment_type}>
      <select
        value={String(attrs.equipment_type ?? '')}
        onChange={(e) => onChange({ ...attrs, equipment_type: e.target.value })}
        className={fieldCls(!!errors.equipment_type)}
      >
        <option value="">Odaberite tip opreme</option>
        {EQUIPMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
    </FormField>
  )
}
