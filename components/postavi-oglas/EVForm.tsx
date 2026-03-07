'use client'

import { Info } from 'lucide-react'
import { FormField, fieldCls } from './shared'

type Brand = { id: number; name: string }

const EV_SUBCATEGORIES = [
  { value: 'elektricni-motor',    label: 'Električni motor' },
  { value: 'elektricni-tricikl',  label: 'Električni tricikl' },
  { value: 'elektricni-kvad',     label: 'Električni kvad' },
  { value: 'elektricni-trotinet', label: 'Električni trotinet' },
  { value: 'elektricni-bicikl',   label: 'Električni bicikl' },
]

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: CURRENT_YEAR - 1999 }, (_, i) => CURRENT_YEAR - i)

type Props = {
  attrs: Record<string, unknown>
  onChange: (attrs: Record<string, unknown>) => void
  evSubcategory: string
  onEvSubcategoryChange: (val: string) => void
  brandId: string
  onBrandChange: (id: string) => void
  evBrands: Brand[]
  errors: Record<string, string>
}

export default function EVForm({
  attrs, onChange,
  evSubcategory, onEvSubcategoryChange,
  brandId, onBrandChange,
  evBrands, errors,
}: Props) {
  function set(key: string, value: unknown) {
    onChange({ ...attrs, [key]: value })
  }

  const isMoto = evSubcategory === 'elektricni-motor'

  return (
    <div className="space-y-5">

      {/* Podkategorija */}
      <FormField label="Podkategorija" required error={errors.evSubcategory}>
        <select
          value={evSubcategory}
          onChange={(e) => {
            onEvSubcategoryChange(e.target.value)
            onBrandChange('')
            onChange({ ...attrs, brand: '' })
          }}
          className={fieldCls(!!errors.evSubcategory)}
        >
          <option value="">Odaberite podkategoriju</option>
          {EV_SUBCATEGORIES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </FormField>

      {evSubcategory === 'elektricni-kvad' && (
        <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-blue-700">
            Oglas će biti vidljiv i u kategoriji Kvadovi
          </p>
        </div>
      )}

      {/* Marka */}
      <FormField label="Marka" required error={errors.brand}>
        {isMoto ? (
          <select
            value={brandId}
            onChange={(e) => {
              const selected = evBrands.find((b) => String(b.id) === e.target.value)
              onBrandChange(e.target.value)
              onChange({ ...attrs, brand: selected?.name ?? '' })
            }}
            className={fieldCls(!!errors.brand)}
          >
            <option value="">Odaberite marku</option>
            {evBrands.map((b) => (
              <option key={b.id} value={String(b.id)}>{b.name}</option>
            ))}
          </select>
        ) : (
          <input
            type="text"
            placeholder="Unesite naziv marke"
            value={String(attrs.brand ?? '')}
            onChange={(e) => set('brand', e.target.value)}
            className={fieldCls(!!errors.brand)}
          />
        )}
      </FormField>

      {/* Model */}
      <FormField label="Model" error={errors.model}>
        <input
          type="text" placeholder="npr. SR/F"
          value={String(attrs.model ?? '')}
          onChange={(e) => set('model', e.target.value)}
          className={fieldCls(!!errors.model)}
        />
      </FormField>

      {/* Godište */}
      <FormField label="Godište" required error={errors.year}>
        <select
          value={String(attrs.year ?? '')}
          onChange={(e) => set('year', e.target.value ? Number(e.target.value) : '')}
          className={fieldCls(!!errors.year)}
        >
          <option value="">Odaberite godište</option>
          {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </FormField>

      {/* Kapacitet baterije + Domet */}
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Kapacitet baterije (kWh)" error={errors.battery_kwh}>
          <input
            type="number" min="0" step="0.1" placeholder="npr. 14.4"
            value={String(attrs.battery_kwh ?? '')}
            onChange={(e) => set('battery_kwh', e.target.value ? Number(e.target.value) : '')}
            className={fieldCls(!!errors.battery_kwh)}
          />
        </FormField>
        <FormField label="Domet (km)" error={errors.range_km}>
          <input
            type="number" min="0" placeholder="npr. 200"
            value={String(attrs.range_km ?? '')}
            onChange={(e) => set('range_km', e.target.value ? Number(e.target.value) : '')}
            className={fieldCls(!!errors.range_km)}
          />
        </FormField>
      </div>

      {/* Vreme punjenja + Tip punjača */}
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Vreme punjenja" error={errors.charging_time}>
          <input
            type="text" placeholder="npr. 4h"
            value={String(attrs.charging_time ?? '')}
            onChange={(e) => set('charging_time', e.target.value)}
            className={fieldCls(!!errors.charging_time)}
          />
        </FormField>
        <FormField label="Tip punjača" error={errors.charger_type}>
          <input
            type="text" placeholder="npr. Type 2"
            value={String(attrs.charger_type ?? '')}
            onChange={(e) => set('charger_type', e.target.value)}
            className={fieldCls(!!errors.charger_type)}
          />
        </FormField>
      </div>

      {/* Max brzina + Snaga */}
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Max brzina (km/h)" error={errors.max_speed_kmh}>
          <input
            type="number" min="0" placeholder="npr. 200"
            value={String(attrs.max_speed_kmh ?? '')}
            onChange={(e) => set('max_speed_kmh', e.target.value ? Number(e.target.value) : '')}
            className={fieldCls(!!errors.max_speed_kmh)}
          />
        </FormField>
        <FormField label="Snaga (kW)" error={errors.power_kw}>
          <input
            type="number" min="0" placeholder="npr. 82"
            value={String(attrs.power_kw ?? '')}
            onChange={(e) => set('power_kw', e.target.value ? Number(e.target.value) : '')}
            className={fieldCls(!!errors.power_kw)}
          />
        </FormField>
      </div>

      {/* Garancija na bateriju */}
      <FormField label="Garancija na bateriju" error={errors.battery_warranty}>
        <input
          type="text" placeholder="npr. 5 godina"
          value={String(attrs.battery_warranty ?? '')}
          onChange={(e) => set('battery_warranty', e.target.value)}
          className={fieldCls(!!errors.battery_warranty)}
        />
      </FormField>

      {/* Broj ciklusa punjenja (opciono) */}
      <FormField label="Broj ciklusa punjenja" error={errors.charge_cycles}>
        <input
          type="number" min="0" placeholder="npr. 1500 (opciono)"
          value={String(attrs.charge_cycles ?? '')}
          onChange={(e) => set('charge_cycles', e.target.value ? Number(e.target.value) : '')}
          className={fieldCls(!!errors.charge_cycles)}
        />
      </FormField>

    </div>
  )
}
