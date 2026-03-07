'use client'

import { useEffect, useState } from 'react'
import { Info } from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'
import { FormField, fieldCls } from './shared'

type Brand = { id: number; name: string; slug: string }

export type KvadAttributes = Record<string, unknown>

const QUAD_TYPES = ['Sportski', 'Radni', 'Dečiji', 'Električni'] as const

const DRIVE_TYPES = ['2WD', '4WD', 'UTV']

const CURRENT_YEAR = new Date().getFullYear()

type Props = {
  value: KvadAttributes
  quadType: string
  onChange: (value: KvadAttributes) => void
  onQuadTypeChange: (type: string) => void
  brandId: string
  onBrandChange: (id: string) => void
  errors: Record<string, string>
}

export default function KvadForm({
  value, quadType, onChange, onQuadTypeChange,
  brandId, onBrandChange, errors,
}: Props) {
  const { supabase } = useSupabase()
  const [brands, setBrands] = useState<Brand[]>([])

  useEffect(() => {
    supabase
      .from('brands')
      .select('id, name, slug')
      .eq('category_id', 9)
      .eq('is_active', true)
      .order('sort_order')
      .then(({ data }) => setBrands(data ?? []))
  }, [supabase])

  function set(key: string, val: unknown) {
    onChange({ ...value, [key]: val })
  }

  const selectedBrand = brands.find((b) => String(b.id) === brandId)
  const isOstalo = selectedBrand?.slug === 'ostalo'
  const isElectric = quadType === 'Električni'
  const notRegistered = value.not_registered === true

  return (
    <div className="space-y-5">

      {/* Marka */}
      <FormField label="Marka" required error={errors.brand}>
        <select
          value={brandId}
          onChange={(e) => {
            const selected = brands.find((b) => String(b.id) === e.target.value)
            onBrandChange(e.target.value)
            onChange({
              ...value,
              brand: selected?.name ?? '',
              model: '',
              ...(selected?.slug !== 'ostalo' ? { brand_custom: '' } : {}),
            })
          }}
          className={fieldCls(!!errors.brand)}
        >
          <option value="">Odaberite marku</option>
          {brands.map((b) => (
            <option key={b.id} value={String(b.id)}>{b.name}</option>
          ))}
        </select>
      </FormField>

      {/* Ostalo — slobodan unos marke */}
      {isOstalo && (
        <FormField label="Unesite proizvođača" required error={errors.brand_custom}>
          <input
            type="text"
            placeholder="npr. Dinli, Bashan..."
            value={String(value.brand_custom ?? '')}
            onChange={(e) => set('brand_custom', e.target.value)}
            className={fieldCls(!!errors.brand_custom)}
          />
        </FormField>
      )}

      {/* Model */}
      <FormField label="Model" error={errors.model}>
        <input
          type="text"
          placeholder="Unesite model"
          value={String(value.model ?? '')}
          onChange={(e) => set('model', e.target.value)}
          className={fieldCls(!!errors.model)}
        />
      </FormField>

      {/* Godište */}
      <FormField label="Godište" required error={errors.year}>
        <input
          type="number"
          min={1990}
          max={CURRENT_YEAR}
          placeholder="npr. 2023"
          value={String(value.year ?? '')}
          onChange={(e) => set('year', e.target.value ? Number(e.target.value) : '')}
          className={fieldCls(!!errors.year)}
        />
      </FormField>

      {/* Kilometraža */}
      <FormField label="Kilometraža" error={errors.mileage}>
        <div className="relative">
          <input
            type="number"
            min={0}
            placeholder="npr. 5000"
            value={String(value.mileage ?? '')}
            onChange={(e) => set('mileage', e.target.value ? Number(e.target.value) : '')}
            className={fieldCls(!!errors.mileage)}
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none">km</span>
        </div>
      </FormField>

      {/* Tip kvada */}
      <FormField label="Tip kvada" required error={errors.quad_type}>
        <div className="grid grid-cols-2 gap-2">
          {QUAD_TYPES.map((t) => (
            <label
              key={t}
              className={`flex items-center gap-2 px-3 py-2.5 border rounded-lg cursor-pointer text-sm transition-colors ${
                quadType === t
                  ? 'border-primary bg-primary/5 text-primary font-medium'
                  : 'border-gray-300 text-gray-700 hover:border-gray-400'
              }`}
            >
              <input
                type="radio"
                name="quad_type"
                value={t}
                checked={quadType === t}
                onChange={() => onQuadTypeChange(t)}
                className="accent-primary w-4 h-4"
              />
              {t}
            </label>
          ))}
        </div>
      </FormField>

      {/* Kubikaža + Snaga */}
      {!isElectric && (
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Kubikaža (cc)" error={errors.engine_cc}>
            <input
              type="number" min="0" placeholder="npr. 450"
              value={String(value.engine_cc ?? '')}
              onChange={(e) => set('engine_cc', e.target.value ? Number(e.target.value) : '')}
              className={fieldCls(!!errors.engine_cc)}
            />
          </FormField>
          <FormField label="Snaga (kW)" error={errors.power_kw}>
            <input
              type="number" min="0" placeholder="npr. 30"
              value={String(value.power_kw ?? '')}
              onChange={(e) => set('power_kw', e.target.value ? Number(e.target.value) : '')}
              className={fieldCls(!!errors.power_kw)}
            />
          </FormField>
        </div>
      )}

      {isElectric && (
        <FormField label="Snaga (kW)" error={errors.power_kw}>
          <input
            type="number" min="0" placeholder="npr. 30"
            value={String(value.power_kw ?? '')}
            onChange={(e) => set('power_kw', e.target.value ? Number(e.target.value) : '')}
            className={fieldCls(!!errors.power_kw)}
          />
        </FormField>
      )}

      {/* EV polja */}
      {isElectric && (
        <>
          <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-blue-700">
              Oglas će biti vidljiv i u kategoriji Električna vozila
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Kapacitet baterije (kWh)" error={errors.battery_kwh}>
              <input
                type="number" min="0" step="0.1" placeholder="npr. 14.4"
                value={String(value.battery_kwh ?? '')}
                onChange={(e) => set('battery_kwh', e.target.value ? Number(e.target.value) : '')}
                className={fieldCls(!!errors.battery_kwh)}
              />
            </FormField>
            <FormField label="Domet (km)" error={errors.range_km}>
              <input
                type="number" min="0" placeholder="npr. 80"
                value={String(value.range_km ?? '')}
                onChange={(e) => set('range_km', e.target.value ? Number(e.target.value) : '')}
                className={fieldCls(!!errors.range_km)}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Vreme punjenja" error={errors.charging_time}>
              <input
                type="text" placeholder="npr. 4h"
                value={String(value.charging_time ?? '')}
                onChange={(e) => set('charging_time', e.target.value)}
                className={fieldCls(!!errors.charging_time)}
              />
            </FormField>
            <FormField label="Tip punjača" error={errors.charger_type}>
              <input
                type="text" placeholder="npr. Type 2"
                value={String(value.charger_type ?? '')}
                onChange={(e) => set('charger_type', e.target.value)}
                className={fieldCls(!!errors.charger_type)}
              />
            </FormField>
          </div>
        </>
      )}

      {/* Pogon */}
      <FormField label="Pogon" error={errors.drive_type}>
        <select
          value={String(value.drive_type ?? '')}
          onChange={(e) => set('drive_type', e.target.value)}
          className={fieldCls(!!errors.drive_type)}
        >
          <option value="">Odaberite pogon</option>
          {DRIVE_TYPES.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </FormField>

      {/* Boja */}
      <FormField label="Boja" error={errors.color}>
        <input
          type="text" placeholder="npr. Crvena"
          value={String(value.color ?? '')}
          onChange={(e) => set('color', e.target.value)}
          className={fieldCls(!!errors.color)}
        />
      </FormField>

      {/* Registracija */}
      <FormField label="Registrovan do" error={errors.registration_until}>
        <input
          type="month"
          value={notRegistered ? '' : String(value.registration_until ?? '')}
          onChange={(e) => set('registration_until', e.target.value)}
          disabled={notRegistered}
          className={`${fieldCls(!!errors.registration_until)} ${notRegistered ? 'opacity-50 cursor-not-allowed bg-gray-100' : ''}`}
        />
        <label className="flex items-center gap-2 mt-2 cursor-pointer w-fit select-none">
          <input
            type="checkbox"
            checked={notRegistered}
            onChange={(e) => {
              const checked = e.target.checked
              onChange({
                ...value,
                not_registered: checked,
                registration_until: checked ? '' : value.registration_until,
              })
            }}
            className="sr-only"
          />
          <span className={`w-5 h-5 flex items-center justify-center border-2 rounded transition-colors ${
            notRegistered ? 'bg-primary border-primary' : 'border-gray-300'
          }`}>
            {notRegistered && (
              <svg className="w-3 h-3 text-white" viewBox="0 0 12 10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 5.5L4.5 9L11 1" />
              </svg>
            )}
          </span>
          <span className="text-sm text-gray-600">Nije registrovan</span>
        </label>
      </FormField>

    </div>
  )
}
