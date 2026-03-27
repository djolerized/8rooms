'use client'

import { useEffect, useState } from 'react'
import { useSupabase } from '@/components/providers/SupabaseProvider'
import { FormField, fieldCls } from './shared'

type Brand = { id: number; name: string; slug: string }

export type SkuteriAttributes = Record<string, unknown>

const SCOOTER_TYPES = ['Gradski', 'GT (Gran Turismo)', 'Sportski', 'Električni'] as const

const TRANSMISSIONS = ['Automatski', 'Semi-automatski']

const EXTRA_EQUIPMENT = [
  'ABS', 'TCS', 'Grejači ruku', 'GPS', 'Koferi',
  'USB punjač', 'LED svetla', 'Tempomat', 'Alarm', 'Centralno zaključavanje',
]

const CURRENT_YEAR = new Date().getFullYear()

type Props = {
  value: SkuteriAttributes
  onChange: (value: SkuteriAttributes) => void
  brandId: string
  onBrandChange: (id: string) => void
  errors: Record<string, string>
}

export default function SkuteriForm({
  value, onChange, brandId, onBrandChange, errors,
}: Props) {
  const { supabase } = useSupabase()
  const [brands, setBrands] = useState<Brand[]>([])

  useEffect(() => {
    supabase
      .from('brands')
      .select('id, name, slug')
      .eq('category_id', 10)
      .eq('is_active', true)
      .order('sort_order')
      .then(({ data }) => setBrands(data ?? []))
  }, [supabase])

  function set(key: string, val: unknown) {
    onChange({ ...value, [key]: val })
  }

  const selectedBrand = brands.find((b) => String(b.id) === brandId)
  const isOstalo = selectedBrand?.slug === 'ostalo'
  const isElectric = value.scooter_type === 'Električni'
  const notRegistered = value.not_registered === true
  const extraEquipment = (value.extra_equipment as string[]) ?? []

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
            placeholder="npr. Daelim, Keeway..."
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

      {/* Tip skutera */}
      <FormField label="Tip skutera" required error={errors.scooter_type}>
        <div className="grid grid-cols-2 gap-2">
          {SCOOTER_TYPES.map((t) => (
            <label
              key={t}
              className={`flex items-center gap-2 px-3 py-2.5 border rounded-lg cursor-pointer text-sm transition-colors ${
                value.scooter_type === t
                  ? 'border-primary bg-primary/5 text-primary font-medium'
                  : 'border-gray-300 text-gray-700 hover:border-gray-400'
              }`}
            >
              <input
                type="radio"
                name="scooter_type"
                value={t}
                checked={value.scooter_type === t}
                onChange={() => set('scooter_type', t)}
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
              type="number" min="0" placeholder="npr. 125"
              value={String(value.engine_cc ?? '')}
              onChange={(e) => set('engine_cc', e.target.value ? Number(e.target.value) : '')}
              className={fieldCls(!!errors.engine_cc)}
            />
          </FormField>
          <FormField label="Snaga (kW)" error={errors.power_kw}>
            <input
              type="number" min="0" placeholder="npr. 11"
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
            type="number" min="0" placeholder="npr. 4"
            value={String(value.power_kw ?? '')}
            onChange={(e) => set('power_kw', e.target.value ? Number(e.target.value) : '')}
            className={fieldCls(!!errors.power_kw)}
          />
        </FormField>
      )}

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

      {/* Menjač */}
      <FormField label="Menjač" error={errors.transmission}>
        <select
          value={String(value.transmission ?? '')}
          onChange={(e) => set('transmission', e.target.value)}
          className={fieldCls(!!errors.transmission)}
        >
          <option value="">Odaberite tip menjača</option>
          {TRANSMISSIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </FormField>

      {/* Boja */}
      <FormField label="Boja" error={errors.color}>
        <input
          type="text" placeholder="npr. Bela"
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

      {/* Dodatna oprema */}
      <FormField label="Dodatna oprema">
        <div className="grid grid-cols-2 gap-2">
          {EXTRA_EQUIPMENT.map((eq) => {
            const checked = extraEquipment.includes(eq)
            return (
              <label key={eq} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    set('extra_equipment',
                      checked
                        ? extraEquipment.filter((x: string) => x !== eq)
                        : [...extraEquipment, eq]
                    )
                  }
                  className="accent-primary w-4 h-4 flex-shrink-0"
                />
                <span className="text-sm text-gray-700">{eq}</span>
              </label>
            )
          })}
        </div>
      </FormField>

    </div>
  )
}
