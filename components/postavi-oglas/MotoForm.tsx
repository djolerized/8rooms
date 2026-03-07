'use client'

import { useState, useEffect } from 'react'
import { useSupabase } from '@/components/providers/SupabaseProvider'
import { FormField, fieldCls } from './shared'

type Brand = { id: number; name: string }
type Model = { id: number; name: string }

const MOTORCYCLE_TYPES = [
  'Naked', 'Sport', 'Touring', 'Enduro', 'Cross',
  'Scooter', 'Chopper/Cruiser', 'Adventure', 'Café Racer', 'Klasični',
]

const TRANSMISSIONS = ['Manuelni', 'Automatski', 'Semi-automatski']

const EXTRA_EQUIPMENT = [
  'ABS', 'TCS', 'Grejači ruku', 'GPS', 'Koferi',
  'Quickshifter', 'Riding modovi', 'Tempomat', 'USB punjač', 'LED svetla',
]

const CURRENT_YEAR = new Date().getFullYear()

type Props = {
  attrs: Record<string, unknown>
  onChange: (attrs: Record<string, unknown>) => void
  brandId: string
  onBrandChange: (id: string) => void
  brands: Brand[]
  condition: string
  errors: Record<string, string>
}

export default function MotoForm({ attrs, onChange, brandId, onBrandChange, brands, condition, errors }: Props) {
  const { supabase } = useSupabase()
  const [models, setModels] = useState<Model[]>([])

  useEffect(() => {
    if (!brandId) { setModels([]); return }
    supabase
      .from('models')
      .select('id, name')
      .eq('brand_id', Number(brandId))
      .eq('is_active', true)
      .order('name')
      .then(({ data }) => setModels(data ?? []))
  }, [brandId, supabase])

  function set(key: string, value: unknown) {
    onChange({ ...attrs, [key]: value })
  }

  const notRegistered = attrs.not_registered === true
  const extraEquipment = (attrs.extra_equipment as string[]) ?? []

  return (
    <div className="space-y-5">

      {/* Marka */}
      <FormField label="Marka" required error={errors.brand}>
        <select
          value={brandId}
          onChange={(e) => {
            const selected = brands.find((b) => String(b.id) === e.target.value)
            onBrandChange(e.target.value)
            onChange({ ...attrs, brand: selected?.name ?? '', model: '' })
          }}
          className={fieldCls(!!errors.brand)}
        >
          <option value="">Odaberite marku</option>
          {brands.map((b) => (
            <option key={b.id} value={String(b.id)}>{b.name}</option>
          ))}
        </select>
      </FormField>

      {/* Model */}
      <FormField label="Model" required error={errors.model}>
        {models.length > 0 ? (
          <select
            value={String(attrs.model ?? '')}
            onChange={(e) => set('model', e.target.value)}
            className={fieldCls(!!errors.model)}
          >
            <option value="">Odaberite model</option>
            {models.map((m) => (
              <option key={m.id} value={m.name}>{m.name}</option>
            ))}
          </select>
        ) : (
          <input
            type="text"
            placeholder={brandId ? 'Unesite model' : 'Prvo odaberite marku'}
            value={String(attrs.model ?? '')}
            onChange={(e) => set('model', e.target.value)}
            className={fieldCls(!!errors.model)}
          />
        )}
      </FormField>

      {/* Godište */}
      <FormField label="Godište" required error={errors.year}>
        <input
          type="number"
          min={1900}
          max={condition === 'novo' ? CURRENT_YEAR + 1 : CURRENT_YEAR}
          placeholder="npr. 2022"
          value={String(attrs.year ?? '')}
          onChange={(e) => set('year', e.target.value ? Number(e.target.value) : '')}
          className={fieldCls(!!errors.year)}
        />
      </FormField>

      {/* Tip motocikla */}
      <FormField label="Tip motocikla" required error={errors.motorcycle_type}>
        <select
          value={String(attrs.motorcycle_type ?? '')}
          onChange={(e) => set('motorcycle_type', e.target.value)}
          className={fieldCls(!!errors.motorcycle_type)}
        >
          <option value="">Odaberite tip</option>
          {MOTORCYCLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </FormField>

      {/* Snaga + Kubikaža */}
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Snaga (kW)" error={errors.power_kw}>
          <input
            type="number" min="0" placeholder="npr. 95"
            value={String(attrs.power_kw ?? '')}
            onChange={(e) => set('power_kw', e.target.value ? Number(e.target.value) : '')}
            className={fieldCls(!!errors.power_kw)}
          />
        </FormField>
        <FormField label="Kubikaža (cc)" error={errors.engine_cc}>
          <input
            type="number" min="0" placeholder="npr. 1254"
            value={String(attrs.engine_cc ?? '')}
            onChange={(e) => set('engine_cc', e.target.value ? Number(e.target.value) : '')}
            className={fieldCls(!!errors.engine_cc)}
          />
        </FormField>
      </div>

      {/* Kilometraža */}
      <FormField label="Kilometraža (km)" required error={errors.mileage}>
        <input
          type="number" min="0" placeholder="npr. 15000"
          value={String(attrs.mileage ?? '')}
          onChange={(e) => set('mileage', e.target.value ? Number(e.target.value) : '')}
          className={fieldCls(!!errors.mileage)}
        />
      </FormField>

      {/* Tip menjača */}
      <FormField label="Tip menjača" required error={errors.transmission}>
        <select
          value={String(attrs.transmission ?? '')}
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
          type="text" placeholder="npr. Crna"
          value={String(attrs.color ?? '')}
          onChange={(e) => set('color', e.target.value)}
          className={fieldCls(!!errors.color)}
        />
      </FormField>

      {/* Registracija */}
      <FormField label="Registrovan do" error={errors.registration_until}>
        <input
          type="month"
          value={notRegistered ? '' : String(attrs.registration_until ?? '')}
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
                ...attrs,
                not_registered: checked,
                registration_until: checked ? '' : attrs.registration_until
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
                        ? extraEquipment.filter((x) => x !== eq)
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
