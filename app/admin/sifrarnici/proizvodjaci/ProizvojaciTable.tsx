'use client'

import { useState, useTransition } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { Plus, Pencil, Check, AlertTriangle, X } from 'lucide-react'
import clsx from 'clsx'
import type { AdminBrand, AdminCategory } from './page'
import { adminAddBrand, adminUpdateBrand, adminToggleBrandActive } from './actions'

// ─── Tipovi ───────────────────────────────────────────────────────────────────

type ModalState = null | { type: 'add' } | { type: 'edit'; brand: AdminBrand }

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

// ─── BrandModal (Dodaj/Uredi) ─────────────────────────────────────────────────

function BrandModal({
  brand,
  categories,
  defaultCategoryId,
  onClose,
  onSubmit,
}: {
  brand?: AdminBrand
  categories: AdminCategory[]
  defaultCategoryId?: number
  onClose: () => void
  onSubmit: (data: {
    name: string
    category_id: number
    sort_order: number
    is_active: boolean
  }) => Promise<void>
}) {
  const isEdit = !!brand
  const [name, setName] = useState(brand?.name ?? '')
  const [categoryId, setCategoryId] = useState<number>(
    brand?.category_id ?? defaultCategoryId ?? categories[0]?.id ?? 1
  )
  const [sortOrder, setSortOrder] = useState<string>(String(brand?.sort_order ?? 0))
  const [isActive, setIsActive] = useState(brand?.is_active ?? true)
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
      category_id: categoryId,
      sort_order: parseInt(sortOrder, 10) || 0,
      is_active: isActive,
    })
    setLoading(false)
  }

  return (
    <Modal title={isEdit ? 'Uredi proizvođača' : 'Dodaj proizvođača'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Naziv <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="npr. Honda"
            className={clsx(inputClass, nameError && 'border-red-400')}
          />
          {nameError && <p className="text-xs text-red-500 mt-1">{nameError}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Kategorija <span className="text-red-500">*</span>
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(Number(e.target.value))}
            className={inputClass}
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Redosled</label>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            min={0}
            max={9999}
            placeholder="0"
            className={inputClass}
          />
          <p className="text-xs text-gray-400 mt-1">Manji broj = prikazuje se ranije.</p>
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
            {loading ? 'Čuvanje...' : isEdit ? 'Sačuvaj' : 'Dodaj proizvođača'}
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

export default function ProizvojaciTable({
  brands,
  categories,
}: {
  brands: AdminBrand[]
  categories: AdminCategory[]
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  const [modal, setModal] = useState<ModalState>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [pending, startTransition] = useTransition()

  const categoryFilter = searchParams.get('cat') ? Number(searchParams.get('cat')) : null

  function showToast(type: 'success' | 'error', message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  function refresh() {
    startTransition(() => router.refresh())
  }

  function setCategoryFilter(catId: number | null) {
    const params = new URLSearchParams(searchParams.toString())
    if (catId == null) params.delete('cat')
    else params.set('cat', String(catId))
    router.push(`${pathname}?${params.toString()}`)
  }

  // ─── Filtriranje ──────────────────────────────────────────────────────────

  const filtered = categoryFilter != null
    ? brands.filter((b) => b.category_id === categoryFilter)
    : brands

  // ─── Akcije ───────────────────────────────────────────────────────────────

  async function handleAdd(data: {
    name: string
    category_id: number
    sort_order: number
    is_active: boolean
  }) {
    const result = await adminAddBrand(data)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Proizvođač dodat.')
      refresh()
    }
  }

  async function handleEdit(
    id: number,
    data: { name: string; category_id: number; sort_order: number; is_active: boolean }
  ) {
    const result = await adminUpdateBrand(id, data)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Proizvođač ažuriran.')
      refresh()
    }
  }

  async function handleToggleActive(id: number, value: boolean) {
    const result = await adminToggleBrandActive(id, value)
    if (result.error) showToast('error', result.error)
    else refresh()
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <>
      {/* Toolbar */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
        {/* Filter po kategoriji */}
        <select
          value={categoryFilter ?? ''}
          onChange={(e) => setCategoryFilter(e.target.value ? Number(e.target.value) : null)}
          className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        >
          <option value="">Sve kategorije</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <span className="text-sm text-gray-500 whitespace-nowrap">
          Prikazano:{' '}
          <strong className="text-dark">{filtered.length}</strong>{' '}
          {brands.length !== filtered.length && `/ ${brands.length}`} proizvođača
        </span>

        <button
          onClick={() => setModal({ type: 'add' })}
          className="sm:ml-auto flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark transition-colors whitespace-nowrap"
        >
          <Plus size={16} />
          Dodaj proizvođača
        </button>
      </div>

      {/* Tabela */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-16">
            {categoryFilter ? 'Nema proizvođača u ovoj kategoriji.' : 'Nema proizvođača.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">
                  <th className="px-4 py-3 font-semibold">Naziv</th>
                  <th className="px-4 py-3 font-semibold">Kategorija</th>
                  <th className="px-4 py-3 font-semibold">Aktivan</th>
                  <th className="px-4 py-3 font-semibold text-center">Redosled</th>
                  <th className="px-4 py-3 font-semibold text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((brand) => {
                  const cat = categories.find((c) => c.id === brand.category_id)
                  return (
                    <tr key={brand.id} className="hover:bg-gray-50/70 transition-colors">
                      {/* Naziv */}
                      <td className="px-4 py-3">
                        <span className="font-medium text-dark">{brand.name}</span>
                        <p className="text-[10px] text-gray-400 font-mono mt-0.5">{brand.slug}</p>
                      </td>

                      {/* Kategorija */}
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full bg-gray-100 text-gray-600">
                          {cat?.name ?? '—'}
                        </span>
                      </td>

                      {/* Aktivan toggle */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Toggle
                            checked={brand.is_active}
                            onChange={() => handleToggleActive(brand.id, !brand.is_active)}
                            disabled={pending}
                          />
                          <span
                            className={clsx(
                              'text-xs',
                              brand.is_active ? 'text-green-600' : 'text-red-500'
                            )}
                          >
                            {brand.is_active ? 'Aktivan' : 'Neaktivan'}
                          </span>
                        </div>
                      </td>

                      {/* Redosled */}
                      <td className="px-4 py-3 text-center">
                        <span className="text-sm font-mono text-gray-500">{brand.sort_order}</span>
                      </td>

                      {/* Akcije */}
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setModal({ type: 'edit', brand })}
                          title="Uredi proizvođača"
                          className="p-2 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/10 transition-colors"
                        >
                          <Pencil size={14} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ─── Modali ─────────────────────────────────────────────────────────────── */}

      {modal?.type === 'add' && (
        <BrandModal
          categories={categories}
          defaultCategoryId={categoryFilter ?? undefined}
          onClose={() => setModal(null)}
          onSubmit={handleAdd}
        />
      )}

      {modal?.type === 'edit' && (
        <BrandModal
          brand={modal.brand}
          categories={categories}
          onClose={() => setModal(null)}
          onSubmit={(data) => handleEdit(modal.brand.id, data)}
        />
      )}

      {/* Toast */}
      {toast && <Toast type={toast.type} message={toast.message} />}
    </>
  )
}
