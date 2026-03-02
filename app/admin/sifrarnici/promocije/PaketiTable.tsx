'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Pencil, Check, AlertTriangle, X } from 'lucide-react'
import clsx from 'clsx'
import type { AdminPromoPackage } from './page'
import {
  adminAddPromoPackage,
  adminUpdatePromoPackage,
  adminTogglePromoPackageActive,
} from './actions'

// ─── Tipovi ───────────────────────────────────────────────────────────────────

type ModalState = null | { type: 'add' } | { type: 'edit'; pkg: AdminPromoPackage }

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

// ─── PaketModal (Dodaj/Uredi) ─────────────────────────────────────────────────

function PaketModal({
  pkg,
  onClose,
  onSubmit,
}: {
  pkg?: AdminPromoPackage
  onClose: () => void
  onSubmit: (data: {
    name: string
    type: 'featured' | 'bump'
    duration_days: number | null
    price: number
    is_active: boolean
  }) => Promise<void>
}) {
  const isEdit = !!pkg
  const [name, setName] = useState(pkg?.name ?? '')
  const [type, setType] = useState<'featured' | 'bump'>(pkg?.type ?? 'featured')
  const [durationDays, setDurationDays] = useState<string>(
    pkg?.duration_days != null ? String(pkg.duration_days) : ''
  )
  const [price, setPrice] = useState<string>(pkg?.price != null ? String(pkg.price) : '')
  const [isActive, setIsActive] = useState(pkg?.is_active ?? true)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{ name?: string; price?: string }>({})

  const inputClass =
    'w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const newErrors: { name?: string; price?: string } = {}
    if (!name.trim()) newErrors.name = 'Naziv je obavezan.'
    const parsedPrice = parseFloat(price)
    if (!price || isNaN(parsedPrice) || parsedPrice < 0) newErrors.price = 'Cena mora biti pozitivan broj.'
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }
    setErrors({})
    setLoading(true)
    await onSubmit({
      name: name.trim(),
      type,
      duration_days: type === 'bump' ? null : (durationDays ? parseInt(durationDays, 10) : null),
      price: parsedPrice,
      is_active: isActive,
    })
    setLoading(false)
  }

  return (
    <Modal title={isEdit ? 'Uredi paket' : 'Dodaj paket'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Naziv <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="npr. Istaknuti oglas 7 dana"
            className={clsx(inputClass, errors.name && 'border-red-400')}
          />
          {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tip <span className="text-red-500">*</span>
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'featured' | 'bump')}
            className={inputClass}
          >
            <option value="featured">Featured (istaknuti oglas)</option>
            <option value="bump">Bump (podizanje na vrh)</option>
          </select>
          <p className="text-xs text-gray-400 mt-1">
            {type === 'featured'
              ? 'Oglas se prikazuje u sekciji istaknutih oglasa.'
              : 'Oglas se jednokratno pomera na vrh liste.'}
          </p>
        </div>

        {type === 'featured' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Trajanje (dani)
            </label>
            <input
              type="number"
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              min={1}
              max={365}
              placeholder="npr. 7"
              className={inputClass}
            />
            <p className="text-xs text-gray-400 mt-1">Ostavite prazno ako trajanje nije ograničeno.</p>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Cena (RSD) <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            min={0}
            step="0.01"
            placeholder="npr. 500"
            className={clsx(inputClass, errors.price && 'border-red-400')}
          />
          {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
        </div>

        <div className="flex items-center justify-between py-1">
          <div>
            <p className="text-sm font-medium text-gray-700">Aktivan</p>
            <p className="text-xs text-gray-400 mt-0.5">Vidljiv korisnicima pri kupovini</p>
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
            {loading ? 'Čuvanje...' : isEdit ? 'Sačuvaj' : 'Dodaj paket'}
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

// ─── Helper prikaz ────────────────────────────────────────────────────────────

function formatDuration(pkg: AdminPromoPackage): string {
  if (pkg.type === 'bump') return 'Jednokratno'
  if (pkg.duration_days == null) return '—'
  return `${pkg.duration_days} ${pkg.duration_days === 1 ? 'dan' : pkg.duration_days < 5 ? 'dana' : 'dana'}`
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat('sr-RS', { style: 'currency', currency: 'RSD', maximumFractionDigits: 0 }).format(price)
}

// ─── Glavna komponenta ────────────────────────────────────────────────────────

export default function PaketiTable({ packages }: { packages: AdminPromoPackage[] }) {
  const router = useRouter()
  const [modal, setModal] = useState<ModalState>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [pending, startTransition] = useTransition()

  function showToast(type: 'success' | 'error', message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  function refresh() {
    startTransition(() => router.refresh())
  }

  // ─── Akcije ───────────────────────────────────────────────────────────────

  async function handleAdd(data: {
    name: string
    type: 'featured' | 'bump'
    duration_days: number | null
    price: number
    is_active: boolean
  }) {
    const result = await adminAddPromoPackage(data)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Paket dodat.')
      refresh()
    }
  }

  async function handleEdit(
    id: number,
    data: {
      name: string
      type: 'featured' | 'bump'
      duration_days: number | null
      price: number
      is_active: boolean
    }
  ) {
    const result = await adminUpdatePromoPackage(id, data)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Paket ažuriran.')
      refresh()
    }
  }

  async function handleToggleActive(id: number, value: boolean) {
    const result = await adminTogglePromoPackageActive(id, value)
    if (result.error) showToast('error', result.error)
    else refresh()
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <>
      {/* Toolbar */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <span className="text-sm text-gray-500">
          Ukupno: <strong className="text-dark">{packages.length}</strong> paketa
        </span>
        <button
          onClick={() => setModal({ type: 'add' })}
          className="sm:ml-auto flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark transition-colors whitespace-nowrap"
        >
          <Plus size={16} />
          Dodaj paket
        </button>
      </div>

      {/* Tabela */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {packages.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-16">Nema paketa promocija.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">
                  <th className="px-4 py-3 font-semibold">Naziv</th>
                  <th className="px-4 py-3 font-semibold">Tip</th>
                  <th className="px-4 py-3 font-semibold">Trajanje</th>
                  <th className="px-4 py-3 font-semibold">Cena</th>
                  <th className="px-4 py-3 font-semibold">Aktivan</th>
                  <th className="px-4 py-3 font-semibold text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {packages.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-gray-50/70 transition-colors">
                    {/* Naziv */}
                    <td className="px-4 py-3">
                      <span className="font-medium text-dark">{pkg.name}</span>
                    </td>

                    {/* Tip */}
                    <td className="px-4 py-3">
                      <span
                        className={clsx(
                          'inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full',
                          pkg.type === 'featured'
                            ? 'bg-primary/10 text-primary'
                            : 'bg-blue-50 text-blue-600'
                        )}
                      >
                        {pkg.type === 'featured' ? 'Featured' : 'Bump'}
                      </span>
                    </td>

                    {/* Trajanje */}
                    <td className="px-4 py-3 text-gray-600">
                      {formatDuration(pkg)}
                    </td>

                    {/* Cena */}
                    <td className="px-4 py-3 font-medium text-dark">
                      {formatPrice(pkg.price)}
                    </td>

                    {/* Aktivan toggle */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Toggle
                          checked={pkg.is_active}
                          onChange={() => handleToggleActive(pkg.id, !pkg.is_active)}
                          disabled={pending}
                        />
                        <span
                          className={clsx(
                            'text-xs',
                            pkg.is_active ? 'text-green-600' : 'text-red-500'
                          )}
                        >
                          {pkg.is_active ? 'Aktivan' : 'Neaktivan'}
                        </span>
                      </div>
                    </td>

                    {/* Akcije */}
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setModal({ type: 'edit', pkg })}
                        title="Uredi paket"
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
        <PaketModal
          onClose={() => setModal(null)}
          onSubmit={handleAdd}
        />
      )}

      {modal?.type === 'edit' && (
        <PaketModal
          pkg={modal.pkg}
          onClose={() => setModal(null)}
          onSubmit={(data) => handleEdit(modal.pkg.id, data)}
        />
      )}

      {/* Toast */}
      {toast && <Toast type={toast.type} message={toast.message} />}
    </>
  )
}
