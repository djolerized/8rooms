'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Pencil, Trash2, Search, Check, AlertTriangle, X, Upload } from 'lucide-react'
import clsx from 'clsx'
import type { AdminBanner } from './page'
import type { BannerData } from './actions'
import {
  adminUploadBannerImage,
  adminAddBanner,
  adminUpdateBanner,
  adminToggleBannerActive,
  adminDeleteBanner,
} from './actions'

// ─── Konstante ───────────────────────────────────────────────────────────────

const POSITIONS = [
  { value: 'homepage_top', label: 'Naslovna — vrh' },
  { value: 'category_top', label: 'Kategorija — vrh' },
  { value: 'listing_sidebar', label: 'Oglas — sidebar' },
]

const POSITION_COLORS: Record<string, string> = {
  homepage_top: 'bg-blue-100 text-blue-700',
  category_top: 'bg-green-100 text-green-700',
  listing_sidebar: 'bg-purple-100 text-purple-700',
}

function positionLabel(value: string) {
  return POSITIONS.find((p) => p.value === value)?.label ?? value
}

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('sr-Latn-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// ─── Toggle switch ───────────────────────────────────────────────────────────

function Toggle({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean
  onChange: () => void
  disabled?: boolean
}) {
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

// ─── Modal ───────────────────────────────────────────────────────────────────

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
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 flex-shrink-0">
          <h3 className="font-semibold text-dark">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  )
}

// ─── ImageUploadField ────────────────────────────────────────────────────────

function ImageUploadField({
  label,
  imageUrl,
  file,
  onUrlChange,
  onFileChange,
  onFileClear,
}: {
  label: string
  imageUrl: string
  file: File | null
  onUrlChange: (url: string) => void
  onFileChange: (file: File | null) => void
  onFileClear: () => void
}) {
  const [fileError, setFileError] = useState('')
  const inputClass =
    'w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary'

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} <span className="text-red-500">*</span>
      </label>
      {(imageUrl || file) && (
        <div className="mb-2 flex items-center gap-2">
          {imageUrl && !file && (
            <img
              src={imageUrl}
              alt={label}
              className="h-12 rounded-lg object-contain border border-gray-200 bg-gray-50"
            />
          )}
          {file && (
            <span className="text-xs text-gray-500 italic">Izabrano: {file.name}</span>
          )}
        </div>
      )}
      <div className="flex gap-2">
        <input
          type="url"
          value={file ? '' : imageUrl}
          onChange={(e) => {
            onUrlChange(e.target.value)
            onFileChange(null)
          }}
          placeholder="https://... (URL slike)"
          className={clsx(inputClass, 'flex-1')}
          disabled={!!file}
        />
        <label className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-200 transition-colors whitespace-nowrap flex-shrink-0">
          <Upload size={14} />
          Upload
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null
              if (f) {
                if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(f.type)) {
                  setFileError('Podržani formati: JPG, PNG, WebP, GIF')
                  e.target.value = ''
                  return
                }
                if (f.size > 2 * 1024 * 1024) {
                  setFileError('Slika je prevelika. Maksimalna veličina je 2MB.')
                  e.target.value = ''
                  return
                }
              }
              setFileError('')
              onFileChange(f)
              if (f) onUrlChange('')
            }}
          />
        </label>
        {file && (
          <button
            type="button"
            onClick={onFileClear}
            className="p-2 text-gray-400 hover:text-red-500 transition-colors"
            title="Ukloni izabrani fajl"
          >
            <X size={14} />
          </button>
        )}
      </div>
      {fileError && <p className="text-xs text-red-500 mt-1">{fileError}</p>}
    </div>
  )
}

// ─── BanerModal (Dodaj/Uredi) ────────────────────────────────────────────────

function BanerModal({
  banner,
  onClose,
  onSubmit,
}: {
  banner?: AdminBanner
  onClose: () => void
  onSubmit: (data: BannerData) => Promise<void>
}) {
  const isEdit = !!banner

  const [name, setName] = useState(banner?.name ?? '')
  const [position, setPosition] = useState(banner?.position ?? 'homepage_top')
  const [desktopUrl, setDesktopUrl] = useState(banner?.image_desktop ?? '')
  const [desktopFile, setDesktopFile] = useState<File | null>(null)
  const [mobileUrl, setMobileUrl] = useState(banner?.image_mobile ?? '')
  const [mobileFile, setMobileFile] = useState<File | null>(null)
  const [linkUrl, setLinkUrl] = useState(banner?.link_url ?? '')
  const [linkTarget, setLinkTarget] = useState(banner?.link_target ?? '_blank')
  const [isActive, setIsActive] = useState(banner?.is_active ?? true)
  const [startsAt, setStartsAt] = useState(banner?.starts_at?.slice(0, 10) ?? '')
  const [endsAt, setEndsAt] = useState(banner?.ends_at?.slice(0, 10) ?? '')
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState('')

  const inputClass =
    'w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary'

  async function uploadIfNeeded(file: File | null, existingUrl: string): Promise<string | null> {
    if (!file) return existingUrl.trim() || null
    const fd = new FormData()
    fd.append('file', file)
    const result = await adminUploadBannerImage(fd)
    if (result.error) {
      setFormError(result.error)
      return null
    }
    return result.url ?? null
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setFormError('Naziv je obavezan.')
      return
    }
    setFormError('')
    setLoading(true)

    const finalDesktopUrl = await uploadIfNeeded(desktopFile, desktopUrl)
    if (finalDesktopUrl === null && desktopFile) {
      setLoading(false)
      return
    }
    if (!finalDesktopUrl) {
      setFormError('Desktop slika je obavezna.')
      setLoading(false)
      return
    }

    const finalMobileUrl = await uploadIfNeeded(mobileFile, mobileUrl)
    if (finalMobileUrl === null && mobileFile) {
      setLoading(false)
      return
    }
    if (!finalMobileUrl) {
      setFormError('Mobilna slika je obavezna.')
      setLoading(false)
      return
    }

    await onSubmit({
      name: name.trim(),
      position,
      image_desktop: finalDesktopUrl,
      image_mobile: finalMobileUrl,
      link_url: linkUrl.trim() || null,
      link_target: linkTarget,
      is_active: isActive,
      starts_at: startsAt || null,
      ends_at: endsAt || null,
    })
    setLoading(false)
  }

  return (
    <Modal title={isEdit ? 'Uredi baner' : 'Dodaj baner'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Naziv */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Naziv (interni) <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="npr. Promo baner mart 2026"
            className={clsx(inputClass, formError && !name.trim() && 'border-red-400')}
          />
        </div>

        {/* Pozicija */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Pozicija</label>
          <select
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            className={inputClass}
          >
            {POSITIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {/* Desktop slika */}
        <ImageUploadField
          label="Desktop slika"
          imageUrl={desktopUrl}
          file={desktopFile}
          onUrlChange={setDesktopUrl}
          onFileChange={setDesktopFile}
          onFileClear={() => setDesktopFile(null)}
        />

        {/* Mobilna slika */}
        <ImageUploadField
          label="Mobilna slika"
          imageUrl={mobileUrl}
          file={mobileFile}
          onUrlChange={setMobileUrl}
          onFileChange={setMobileFile}
          onFileClear={() => setMobileFile(null)}
        />

        {/* Link URL */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Link URL</label>
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://..."
            className={inputClass}
          />
        </div>

        {/* Link target */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Otvori link u</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="radio"
                name="linkTarget"
                value="_blank"
                checked={linkTarget === '_blank'}
                onChange={() => setLinkTarget('_blank')}
                className="text-primary focus:ring-primary"
              />
              Novi tab
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="radio"
                name="linkTarget"
                value="_self"
                checked={linkTarget === '_self'}
                onChange={() => setLinkTarget('_self')}
                className="text-primary focus:ring-primary"
              />
              Isti tab
            </label>
          </div>
        </div>

        {/* Datumi */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Datum početka
            </label>
            <input
              type="date"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Datum kraja
            </label>
            <input
              type="date"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {/* Aktivan toggle */}
        <div className="flex items-center justify-between py-1 border-t border-gray-100 pt-3">
          <div>
            <p className="text-sm font-medium text-gray-700">Aktivan</p>
            <p className="text-xs text-gray-400 mt-0.5">Baner se prikazuje korisnicima</p>
          </div>
          <Toggle checked={isActive} onChange={() => setIsActive((a) => !a)} />
        </div>

        {/* Greška */}
        {formError && <p className="text-xs text-red-500">{formError}</p>}

        {/* Akcije */}
        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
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
            {loading ? 'Čuvanje...' : isEdit ? 'Sačuvaj' : 'Dodaj baner'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ─── Confirm modal ───────────────────────────────────────────────────────────

function ConfirmModal({
  message,
  onConfirm,
  onCancel,
  loading,
}: {
  message: string
  onConfirm: () => void
  onCancel: () => void
  loading: boolean
}) {
  return (
    <Modal title="Potvrda" onClose={onCancel}>
      <p className="text-sm text-gray-600 mb-5">{message}</p>
      <div className="flex justify-end gap-2">
        <button
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Otkaži
        </button>
        <button
          onClick={onConfirm}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors"
        >
          {loading ? 'Brisanje...' : 'Obriši'}
        </button>
      </div>
    </Modal>
  )
}

// ─── Toast ───────────────────────────────────────────────────────────────────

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

// ─── Glavna komponenta ───────────────────────────────────────────────────────

type ModalState =
  | null
  | { type: 'add' }
  | { type: 'edit'; banner: AdminBanner }
  | { type: 'delete'; banner: AdminBanner }

export default function BaneriTable({ banners }: { banners: AdminBanner[] }) {
  const router = useRouter()
  const [modal, setModal] = useState<ModalState>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [search, setSearch] = useState('')
  const [pending, startTransition] = useTransition()
  const [deleting, setDeleting] = useState(false)

  function showToast(type: 'success' | 'error', message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  function refresh() {
    startTransition(() => router.refresh())
  }

  // ─── Filter ──────────────────────────────────────────────────────────────

  const filtered = search.trim()
    ? banners.filter(
        (b) =>
          b.name.toLowerCase().includes(search.toLowerCase()) ||
          positionLabel(b.position).toLowerCase().includes(search.toLowerCase())
      )
    : banners

  // ─── Akcije ──────────────────────────────────────────────────────────────

  async function handleAdd(data: BannerData) {
    const result = await adminAddBanner(data)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Baner dodat.')
      refresh()
    }
  }

  async function handleEdit(id: number, data: BannerData) {
    const result = await adminUpdateBanner(id, data)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Baner ažuriran.')
      refresh()
    }
  }

  async function handleToggleActive(id: number, value: boolean) {
    const result = await adminToggleBannerActive(id, value)
    if (result.error) showToast('error', result.error)
    else refresh()
  }

  async function handleDelete(id: number) {
    setDeleting(true)
    const result = await adminDeleteBanner(id)
    setDeleting(false)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Baner obrisan.')
      refresh()
    }
  }

  // ─── Render ──────────────────────────────────────────────────────────────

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
            placeholder="Pretraži po nazivu ili poziciji..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>
        <span className="text-sm text-gray-500 whitespace-nowrap">
          Ukupno:{' '}
          <strong className="text-dark">{filtered.length}</strong>
          {banners.length !== filtered.length && ` / ${banners.length}`} banera
        </span>
        <button
          onClick={() => setModal({ type: 'add' })}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark transition-colors whitespace-nowrap"
        >
          <Plus size={16} />
          Dodaj baner
        </button>
      </div>

      {/* Tabela */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-16">
            {search ? 'Nema rezultata za datu pretragu.' : 'Nema banera.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">
                  <th className="px-4 py-3 font-semibold">Naziv</th>
                  <th className="px-4 py-3 font-semibold">Pozicija</th>
                  <th className="px-4 py-3 font-semibold">Aktivan</th>
                  <th className="px-4 py-3 font-semibold">Važi od</th>
                  <th className="px-4 py-3 font-semibold">Važi do</th>
                  <th className="px-4 py-3 font-semibold text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((banner) => (
                  <tr key={banner.id} className="hover:bg-gray-50/70 transition-colors">
                    {/* Naziv */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={banner.image_desktop}
                          alt={banner.name}
                          className="h-8 w-14 rounded object-cover border border-gray-100 bg-gray-50 flex-shrink-0"
                        />
                        <p className="font-medium text-dark leading-tight">{banner.name}</p>
                      </div>
                    </td>

                    {/* Pozicija badge */}
                    <td className="px-4 py-3">
                      <span
                        className={clsx(
                          'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                          POSITION_COLORS[banner.position] ?? 'bg-gray-100 text-gray-600'
                        )}
                      >
                        {positionLabel(banner.position)}
                      </span>
                    </td>

                    {/* Aktivan toggle */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Toggle
                          checked={banner.is_active}
                          onChange={() => handleToggleActive(banner.id, !banner.is_active)}
                          disabled={pending}
                        />
                        <span
                          className={clsx(
                            'text-xs',
                            banner.is_active ? 'text-green-600' : 'text-red-500'
                          )}
                        >
                          {banner.is_active ? 'Da' : 'Ne'}
                        </span>
                      </div>
                    </td>

                    {/* Važi od */}
                    <td className="px-4 py-3 text-gray-500">{formatDate(banner.starts_at)}</td>

                    {/* Važi do */}
                    <td className="px-4 py-3 text-gray-500">{formatDate(banner.ends_at)}</td>

                    {/* Akcije */}
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setModal({ type: 'edit', banner })}
                          title="Uredi baner"
                          className="p-2 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/10 transition-colors"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => setModal({ type: 'delete', banner })}
                          title="Obriši baner"
                          className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ─── Modali ─────────────────────────────────────────────────────────── */}

      {modal?.type === 'add' && (
        <BanerModal onClose={() => setModal(null)} onSubmit={handleAdd} />
      )}

      {modal?.type === 'edit' && (
        <BanerModal
          banner={modal.banner}
          onClose={() => setModal(null)}
          onSubmit={(data) => handleEdit(modal.banner.id, data)}
        />
      )}

      {modal?.type === 'delete' && (
        <ConfirmModal
          message={`Da li ste sigurni da želite da obrišete baner "${modal.banner.name}"? Slike će takođe biti obrisane.`}
          onConfirm={() => handleDelete(modal.banner.id)}
          onCancel={() => setModal(null)}
          loading={deleting}
        />
      )}

      {/* Toast */}
      {toast && <Toast type={toast.type} message={toast.message} />}
    </>
  )
}
