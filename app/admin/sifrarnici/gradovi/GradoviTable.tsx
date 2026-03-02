'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Pencil, Search, Check, AlertTriangle, X, Star } from 'lucide-react'
import clsx from 'clsx'
import type { AdminCity } from './page'
import {
  adminAddCity,
  adminUpdateCity,
  adminToggleCityPopular,
  adminToggleCityActive,
} from './actions'

// ─── Tipovi ───────────────────────────────────────────────────────────────────

type ModalState = null | { type: 'add' } | { type: 'edit'; city: AdminCity }

// ─── Toggle switch ────────────────────────────────────────────────────────────

function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onChange}
      disabled={disabled}
      className={clsx(
        'relative inline-flex h-5 w-9 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none disabled:opacity-50',
        checked ? 'bg-primary' : 'bg-gray-300'
      )}
    >
      <span
        className={clsx(
          'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-4' : 'translate-x-0.5'
        )}
      />
    </button>
  )
}

// ─── Modal ────────────────────────────────────────────────────────────────────

function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="font-semibold text-dark">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

// ─── CityModal (Dodaj/Uredi) ──────────────────────────────────────────────────

function CityModal({
  city,
  onClose,
  onSubmit,
}: {
  city?: AdminCity
  onClose: () => void
  onSubmit: (data: {
    name: string
    region: string | null
    is_popular: boolean
    is_active: boolean
  }) => Promise<void>
}) {
  const isEdit = !!city
  const [name, setName] = useState(city?.name ?? '')
  const [region, setRegion] = useState(city?.region ?? '')
  const [isPopular, setIsPopular] = useState(city?.is_popular ?? false)
  const [isActive, setIsActive] = useState(city?.is_active ?? true)
  const [loading, setLoading] = useState(false)
  const [nameError, setNameError] = useState('')

  const inputClass =
    'w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setNameError('Naziv je obavezan.')
      return
    }
    setNameError('')
    setLoading(true)
    await onSubmit({
      name: name.trim(),
      region: region.trim() || null,
      is_popular: isPopular,
      is_active: isActive,
    })
    setLoading(false)
  }

  return (
    <Modal title={isEdit ? 'Uredi grad' : 'Dodaj grad'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Naziv <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="npr. Beograd"
            className={clsx(inputClass, nameError && 'border-red-400')}
          />
          {nameError && <p className="text-xs text-red-500 mt-1">{nameError}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Region</label>
          <input
            type="text"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            placeholder="npr. Vojvodina"
            className={inputClass}
          />
        </div>

        <div className="flex items-center justify-between py-1">
          <div>
            <p className="text-sm font-medium text-gray-700">Popularan grad</p>
            <p className="text-xs text-gray-400 mt-0.5">Prikazuje se na vrhu dropdown liste</p>
          </div>
          <Toggle checked={isPopular} onChange={() => setIsPopular((p) => !p)} />
        </div>

        <div className="flex items-center justify-between py-1">
          <div>
            <p className="text-sm font-medium text-gray-700">Aktivan</p>
            <p className="text-xs text-gray-400 mt-0.5">Vidljiv korisnicima u dropdownima</p>
          </div>
          <Toggle checked={isActive} onChange={() => setIsActive((a) => !a)} />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Otkaži
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark disabled:opacity-60 transition-colors"
          >
            {loading ? 'Čuvanje...' : isEdit ? 'Sačuvaj' : 'Dodaj grad'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ type, message }: { type: 'success' | 'error'; message: string }) {
  return (
    <div
      className={clsx(
        'fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-sm font-medium animate-in slide-in-from-bottom-2',
        type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
      )}
    >
      {type === 'success' ? <Check size={15} /> : <AlertTriangle size={15} />}
      {message}
    </div>
  )
}

// ─── Glavna komponenta ────────────────────────────────────────────────────────

export default function GradoviTable({ cities }: { cities: AdminCity[] }) {
  const router = useRouter()
  const [modal, setModal] = useState<ModalState>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [search, setSearch] = useState('')
  const [pending, startTransition] = useTransition()

  function showToast(type: 'success' | 'error', message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  function refresh() {
    startTransition(() => router.refresh())
  }

  // ─── Lokalni filter ───────────────────────────────────────────────────────

  const filtered = search.trim()
    ? cities.filter((c) =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        (c.region ?? '').toLowerCase().includes(search.toLowerCase())
      )
    : cities

  // ─── Akcije ───────────────────────────────────────────────────────────────

  async function handleAdd(data: {
    name: string
    region: string | null
    is_popular: boolean
    is_active: boolean
  }) {
    const result = await adminAddCity(data)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Grad dodat.')
      refresh()
    }
  }

  async function handleEdit(
    id: number,
    data: { name: string; region: string | null; is_popular: boolean; is_active: boolean }
  ) {
    const result = await adminUpdateCity(id, data)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Grad ažuriran.')
      refresh()
    }
  }

  async function handleTogglePopular(id: number, value: boolean) {
    const result = await adminToggleCityPopular(id, value)
    if (result.error) showToast('error', result.error)
    else refresh()
  }

  async function handleToggleActive(id: number, value: boolean) {
    const result = await adminToggleCityActive(id, value)
    if (result.error) showToast('error', result.error)
    else refresh()
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <>
      {/* Toolbar */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pretraži po nazivu ili regionu..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>
        <span className="text-sm text-gray-500 whitespace-nowrap">
          Ukupno:{' '}
          <strong className="text-dark">{filtered.length}</strong>{' '}
          {cities.length !== filtered.length && `/ ${cities.length}`} gradova
        </span>
        <button
          onClick={() => setModal({ type: 'add' })}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark transition-colors whitespace-nowrap"
        >
          <Plus size={16} />
          Dodaj grad
        </button>
      </div>

      {/* Tabela */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-16">
            {search ? 'Nema rezultata za datu pretragu.' : 'Nema gradova.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">
                  <th className="px-4 py-3 font-semibold">Naziv</th>
                  <th className="px-4 py-3 font-semibold">Region</th>
                  <th className="px-4 py-3 font-semibold">Popularan</th>
                  <th className="px-4 py-3 font-semibold">Aktivan</th>
                  <th className="px-4 py-3 font-semibold text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((city) => (
                  <tr key={city.id} className="hover:bg-gray-50/70 transition-colors">
                    {/* Naziv */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-dark">{city.name}</span>
                        {city.is_popular && (
                          <Star size={12} className="text-primary fill-primary flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-[10px] text-gray-400 font-mono mt-0.5">{city.slug}</p>
                    </td>

                    {/* Region */}
                    <td className="px-4 py-3 text-gray-500">
                      {city.region ?? <span className="text-gray-300">—</span>}
                    </td>

                    {/* Popularan toggle */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Toggle
                          checked={city.is_popular}
                          onChange={() => handleTogglePopular(city.id, !city.is_popular)}
                          disabled={pending}
                        />
                        <span className="text-xs text-gray-500">
                          {city.is_popular ? 'Da' : 'Ne'}
                        </span>
                      </div>
                    </td>

                    {/* Aktivan toggle */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Toggle
                          checked={city.is_active}
                          onChange={() => handleToggleActive(city.id, !city.is_active)}
                          disabled={pending}
                        />
                        <span
                          className={clsx(
                            'text-xs',
                            city.is_active ? 'text-green-600' : 'text-red-500'
                          )}
                        >
                          {city.is_active ? 'Aktivan' : 'Neaktivan'}
                        </span>
                      </div>
                    </td>

                    {/* Akcije */}
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setModal({ type: 'edit', city })}
                        title="Uredi grad"
                        className="p-2 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/10 transition-colors"
                      >
                        <Pencil size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ─── Modali ─────────────────────────────────────────────────────────────── */}

      {modal?.type === 'add' && (
        <CityModal onClose={() => setModal(null)} onSubmit={handleAdd} />
      )}

      {modal?.type === 'edit' && (
        <CityModal
          city={modal.city}
          onClose={() => setModal(null)}
          onSubmit={(data) => handleEdit(modal.city.id, data)}
        />
      )}

      {/* Toast */}
      {toast && <Toast type={toast.type} message={toast.message} />}
    </>
  )
}
