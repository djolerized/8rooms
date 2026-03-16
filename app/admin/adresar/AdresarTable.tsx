'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Pencil, Search, Check, AlertTriangle, X, Upload, Star, MapPin, Loader2, Link2, Unlink } from 'lucide-react'
import clsx from 'clsx'
import type { AdminDirectoryListing, AdminCityOption } from './page'
import type { DirectoryListingData } from './actions'
import {
  adminUploadDirectoryLogo,
  adminAddDirectoryListing,
  adminUpdateDirectoryListing,
  adminToggleDirectoryPromoted,
  adminToggleDirectoryActive,
  adminLinkDirectoryListing,
  adminUnlinkDirectoryListing,
  adminSearchCompanyUsers,
} from './actions'

// ─── Konstante ────────────────────────────────────────────────────────────────

const TYPES = [
  { value: 'servis', label: 'Servis motocikala' },
  { value: 'prodavnica', label: 'Prodavnica i salon' },
  { value: 'skola', label: 'Škola vožnje' },
  { value: 'rental', label: 'Iznajmljivanje motocikala' },
  { value: 'oprema', label: 'Prodavnica opreme i delova' },
  { value: 'ostalo', label: 'Ostalo' },
]

const TYPE_COLORS: Record<string, string> = {
  servis: 'bg-blue-100 text-blue-700',
  prodavnica: 'bg-green-100 text-green-700',
  skola: 'bg-purple-100 text-purple-700',
  rental: 'bg-amber-100 text-amber-700',
  oprema: 'bg-indigo-100 text-indigo-700',
  ostalo: 'bg-gray-100 text-gray-600',
}

function typeLabel(value: string) {
  return TYPES.find((t) => t.value === value)?.label ?? value
}

// ─── Toggle switch ────────────────────────────────────────────────────────────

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

// ─── AdresarModal (Dodaj/Uredi) ───────────────────────────────────────────────

function AdresarModal({
  entry,
  cities,
  onClose,
  onSubmit,
}: {
  entry?: AdminDirectoryListing
  cities: AdminCityOption[]
  onClose: () => void
  onSubmit: (data: DirectoryListingData) => Promise<void>
}) {
  const isEdit = !!entry

  const [name, setName] = useState(entry?.name ?? '')
  const [type, setType] = useState(entry?.type ?? 'servis')
  const [address, setAddress] = useState(entry?.address ?? '')
  const [cityId, setCityId] = useState<string>(entry?.city_id?.toString() ?? '')
  const [lat, setLat] = useState(entry?.lat?.toString() ?? '')
  const [lng, setLng] = useState(entry?.lng?.toString() ?? '')
  const [phone, setPhone] = useState(entry?.phone ?? '')
  const [website, setWebsite] = useState(entry?.website ?? '')
  const [description, setDescription] = useState(entry?.description ?? '')
  const [logoUrl, setLogoUrl] = useState(entry?.logo_url ?? '')
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [isPromoted, setIsPromoted] = useState(entry?.is_promoted ?? false)
  const [isActive, setIsActive] = useState(entry?.is_active ?? true)
  const [loading, setLoading] = useState(false)
  const [nameError, setNameError] = useState('')
  const [geocoding, setGeocoding] = useState(false)
  const [geoError, setGeoError] = useState('')

  const inputClass =
    'w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary'

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    setLogoFile(file)
    if (file) setLogoUrl('')
  }

  async function handleGeocode() {
    const cityName = cities.find((c) => c.id.toString() === cityId)?.name ?? ''
    const parts = [address.trim(), cityName, 'Serbia'].filter(Boolean)
    if (!parts[0] && !cityName) {
      setGeoError('Unesite adresu ili izaberite grad.')
      return
    }
    setGeocoding(true)
    setGeoError('')
    try {
      const q = encodeURIComponent(parts.join(', '))
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=1`,
        { headers: { 'User-Agent': 'motooglasi.rs/1.0' } }
      )
      const data = await res.json()
      if (!data.length) {
        setGeoError('Koordinate nisu pronađene za datu adresu.')
      } else {
        setLat(data[0].lat)
        setLng(data[0].lon)
      }
    } catch {
      setGeoError('Greška pri traženju koordinata.')
    } finally {
      setGeocoding(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setNameError('Naziv je obavezan.')
      return
    }
    setNameError('')
    setLoading(true)

    let finalLogoUrl = logoUrl.trim() || null

    // Upload fajla ako je izabran
    if (logoFile) {
      const fd = new FormData()
      fd.append('file', logoFile)
      const result = await adminUploadDirectoryLogo(fd)
      if (result.error) {
        setNameError(result.error)
        setLoading(false)
        return
      }
      finalLogoUrl = result.url ?? null
    }

    await onSubmit({
      name: name.trim(),
      type,
      address: address.trim() || null,
      city_id: cityId ? parseInt(cityId, 10) : null,
      lat: lat ? parseFloat(lat) : null,
      lng: lng ? parseFloat(lng) : null,
      phone: phone.trim() || null,
      website: website.trim() || null,
      description: description.trim() || null,
      logo_url: finalLogoUrl,
      is_promoted: isPromoted,
      is_active: isActive,
    })
    setLoading(false)
  }

  return (
    <Modal title={isEdit ? 'Uredi unos' : 'Dodaj unos'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Naziv */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Naziv <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="npr. Moto Centar Beograd"
            className={clsx(inputClass, nameError && 'border-red-400')}
          />
          {nameError && <p className="text-xs text-red-500 mt-1">{nameError}</p>}
        </div>

        {/* Tip */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tip</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className={inputClass}
          >
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {/* Adresa */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Adresa</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="npr. Bulevar Oslobođenja 12"
            className={inputClass}
          />
        </div>

        {/* Grad */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Grad</label>
          <select
            value={cityId}
            onChange={(e) => setCityId(e.target.value)}
            className={inputClass}
          >
            <option value="">— Izaberi grad —</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Koordinate */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm font-medium text-gray-700">Koordinate</span>
            <button
              type="button"
              onClick={handleGeocode}
              disabled={geocoding}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-primary bg-primary/10 rounded-lg hover:bg-primary/20 disabled:opacity-60 transition-colors"
            >
              {geocoding ? <Loader2 size={12} className="animate-spin" /> : <MapPin size={12} />}
              Pronađi koordinate
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Lat (geografska širina)
              </label>
              <input
                type="number"
                step="any"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                placeholder="npr. 44.8125"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Lng (geografska dužina)
              </label>
              <input
                type="number"
                step="any"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                placeholder="npr. 20.4612"
                className={inputClass}
              />
            </div>
          </div>
          {geoError && <p className="text-xs text-red-500 mt-1">{geoError}</p>}
        </div>

        {/* Telefon + Website */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Telefon</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="npr. +381 11 123 4567"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </div>
        </div>

        {/* Opis */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Opis</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Kratki opis firme..."
            className={clsx(inputClass, 'resize-none')}
          />
        </div>

        {/* Logo */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Logo</label>
          {(logoUrl || logoFile) && (
            <div className="mb-2 flex items-center gap-2">
              {logoUrl && !logoFile && (
                <img
                  src={logoUrl}
                  alt="Logo"
                  className="h-12 w-12 rounded-lg object-contain border border-gray-200 bg-gray-50"
                />
              )}
              {logoFile && (
                <span className="text-xs text-gray-500 italic">Izabrano: {logoFile.name}</span>
              )}
            </div>
          )}
          <div className="flex gap-2">
            <input
              type="url"
              value={logoFile ? '' : logoUrl}
              onChange={(e) => {
                setLogoUrl(e.target.value)
                setLogoFile(null)
              }}
              placeholder="https://... (URL loga)"
              className={clsx(inputClass, 'flex-1')}
              disabled={!!logoFile}
            />
            <label className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-200 transition-colors whitespace-nowrap flex-shrink-0">
              <Upload size={14} />
              Upload
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleFileChange}
              />
            </label>
            {logoFile && (
              <button
                type="button"
                onClick={() => setLogoFile(null)}
                className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                title="Ukloni izabrani fajl"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Toggles */}
        <div className="flex items-center justify-between py-1 border-t border-gray-100 pt-3">
          <div>
            <p className="text-sm font-medium text-gray-700">Istaknuto (promoted)</p>
            <p className="text-xs text-gray-400 mt-0.5">Narandžasti marker na mapi</p>
          </div>
          <Toggle checked={isPromoted} onChange={() => setIsPromoted((p) => !p)} />
        </div>

        <div className="flex items-center justify-between py-1">
          <div>
            <p className="text-sm font-medium text-gray-700">Aktivan</p>
            <p className="text-xs text-gray-400 mt-0.5">Vidljiv na mapi i u listi</p>
          </div>
          <Toggle checked={isActive} onChange={() => setIsActive((a) => !a)} />
        </div>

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
            {loading ? 'Čuvanje...' : isEdit ? 'Sačuvaj' : 'Dodaj unos'}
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

// ─── LinkModal (Poveži sa firmom) ─────────────────────────────────────────────

function LinkModal({
  entry,
  onClose,
  onLink,
}: {
  entry: AdminDirectoryListing
  onClose: () => void
  onLink: (userId: string) => Promise<void>
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<{ id: string; display_name: string; email: string }[]>([])
  const [searching, setSearching] = useState(false)
  const [linking, setLinking] = useState(false)

  async function handleSearch() {
    if (!query.trim()) return
    setSearching(true)
    const res = await adminSearchCompanyUsers(query.trim())
    setResults(res.users)
    setSearching(false)
  }

  async function handleSelect(userId: string) {
    setLinking(true)
    await onLink(userId)
    setLinking(false)
  }

  return (
    <Modal title={`Poveži: ${entry.name}`} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Pretraži firme (is_company korisnici)..."
            className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
          <button
            onClick={handleSearch}
            disabled={searching || !query.trim()}
            className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            {searching ? 'Tražim...' : 'Traži'}
          </button>
        </div>

        {results.length > 0 && (
          <div className="border border-gray-200 rounded-lg divide-y divide-gray-100 max-h-60 overflow-y-auto">
            {results.map((u) => (
              <button
                key={u.id}
                onClick={() => handleSelect(u.id)}
                disabled={linking}
                className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                <div>
                  <p className="text-sm font-medium text-dark">{u.display_name}</p>
                  <p className="text-xs text-gray-400">{u.email}</p>
                </div>
                <Link2 size={14} className="text-gray-400 flex-shrink-0" />
              </button>
            ))}
          </div>
        )}

        {results.length === 0 && query.trim() && !searching && (
          <p className="text-sm text-gray-400 text-center py-4">
            Nema rezultata. Pokušajte drugu pretragu.
          </p>
        )}
      </div>
    </Modal>
  )
}

// ─── Glavna komponenta ────────────────────────────────────────────────────────

type ModalState =
  | null
  | { type: 'add' }
  | { type: 'edit'; entry: AdminDirectoryListing }
  | { type: 'link'; entry: AdminDirectoryListing }

export default function AdresarTable({
  listings,
  cities,
}: {
  listings: AdminDirectoryListing[]
  cities: AdminCityOption[]
}) {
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

  // ─── Filter ───────────────────────────────────────────────────────────────

  const filtered = search.trim()
    ? listings.filter(
        (l) =>
          l.name.toLowerCase().includes(search.toLowerCase()) ||
          (l.city_name ?? '').toLowerCase().includes(search.toLowerCase()) ||
          typeLabel(l.type).toLowerCase().includes(search.toLowerCase())
      )
    : listings

  // ─── Akcije ───────────────────────────────────────────────────────────────

  async function handleAdd(data: DirectoryListingData) {
    const result = await adminAddDirectoryListing(data)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Unos dodat.')
      refresh()
    }
  }

  async function handleEdit(id: number, data: DirectoryListingData) {
    const result = await adminUpdateDirectoryListing(id, data)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Unos ažuriran.')
      refresh()
    }
  }

  async function handleTogglePromoted(id: number, value: boolean) {
    const result = await adminToggleDirectoryPromoted(id, value)
    if (result.error) showToast('error', result.error)
    else refresh()
  }

  async function handleToggleActive(id: number, value: boolean) {
    const result = await adminToggleDirectoryActive(id, value)
    if (result.error) showToast('error', result.error)
    else refresh()
  }

  async function handleLink(listingId: number, userId: string) {
    const result = await adminLinkDirectoryListing(listingId, userId)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Firma povezana sa korisnikom.')
      refresh()
    }
  }

  async function handleUnlink(listingId: number) {
    const result = await adminUnlinkDirectoryListing(listingId)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Veza uklonjena.')
      refresh()
    }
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
            placeholder="Pretraži po nazivu, gradu ili tipu..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>
        <span className="text-sm text-gray-500 whitespace-nowrap">
          Ukupno:{' '}
          <strong className="text-dark">{filtered.length}</strong>
          {listings.length !== filtered.length && ` / ${listings.length}`} unosa
        </span>
        <button
          onClick={() => setModal({ type: 'add' })}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark transition-colors whitespace-nowrap"
        >
          <Plus size={16} />
          Dodaj unos
        </button>
      </div>

      {/* Tabela */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-16">
            {search ? 'Nema rezultata za datu pretragu.' : 'Nema unosa u adresaru.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">
                  <th className="px-4 py-3 font-semibold">Naziv</th>
                  <th className="px-4 py-3 font-semibold">Tip</th>
                  <th className="px-4 py-3 font-semibold">Grad</th>
                  <th className="px-4 py-3 font-semibold">Vlasnik</th>
                  <th className="px-4 py-3 font-semibold">Istaknuto</th>
                  <th className="px-4 py-3 font-semibold">Aktivan</th>
                  <th className="px-4 py-3 font-semibold text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-gray-50/70 transition-colors">
                    {/* Naziv + logo */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {entry.logo_url ? (
                          <img
                            src={entry.logo_url}
                            alt={entry.name}
                            className="h-8 w-8 rounded object-contain border border-gray-100 bg-gray-50 flex-shrink-0"
                          />
                        ) : (
                          <div className="h-8 w-8 rounded bg-gray-100 flex-shrink-0" />
                        )}
                        <div>
                          <p className="font-medium text-dark leading-tight">{entry.name}</p>
                          {entry.address && (
                            <p className="text-[11px] text-gray-400 mt-0.5 truncate max-w-[180px]">
                              {entry.address}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Tip badge */}
                    <td className="px-4 py-3">
                      <span
                        className={clsx(
                          'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                          TYPE_COLORS[entry.type] ?? 'bg-gray-100 text-gray-600'
                        )}
                      >
                        {typeLabel(entry.type)}
                      </span>
                    </td>

                    {/* Grad */}
                    <td className="px-4 py-3 text-gray-500">
                      {entry.city_name ?? <span className="text-gray-300">—</span>}
                    </td>

                    {/* Vlasnik */}
                    <td className="px-4 py-3">
                      {entry.is_claimed && entry.claimed_user_name ? (
                        <div className="flex items-center gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-dark truncate">{entry.claimed_user_name}</p>
                            <p className="text-[11px] text-gray-400 truncate">{entry.claimed_user_email}</p>
                          </div>
                          <button
                            onClick={() => handleUnlink(entry.id)}
                            disabled={pending}
                            title="Ukloni vezu"
                            className="p-1 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors flex-shrink-0 disabled:opacity-50"
                          >
                            <Unlink size={13} />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setModal({ type: 'link', entry })}
                          className="flex items-center gap-1 text-xs text-gray-400 hover:text-primary transition-colors"
                        >
                          <Link2 size={12} />
                          Poveži
                        </button>
                      )}
                    </td>

                    {/* Istaknuto toggle */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Toggle
                          checked={entry.is_promoted}
                          onChange={() => handleTogglePromoted(entry.id, !entry.is_promoted)}
                          disabled={pending}
                        />
                        {entry.is_promoted && (
                          <Star size={12} className="text-primary fill-primary" />
                        )}
                      </div>
                    </td>

                    {/* Aktivan toggle */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Toggle
                          checked={entry.is_active}
                          onChange={() => handleToggleActive(entry.id, !entry.is_active)}
                          disabled={pending}
                        />
                        <span
                          className={clsx(
                            'text-xs',
                            entry.is_active ? 'text-green-600' : 'text-red-500'
                          )}
                        >
                          {entry.is_active ? 'Aktivan' : 'Neaktivan'}
                        </span>
                      </div>
                    </td>

                    {/* Akcije */}
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setModal({ type: 'edit', entry })}
                        title="Uredi unos"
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

      {/* ─── Modali ──────────────────────────────────────────────────────────── */}

      {modal?.type === 'add' && (
        <AdresarModal cities={cities} onClose={() => setModal(null)} onSubmit={handleAdd} />
      )}

      {modal?.type === 'edit' && (
        <AdresarModal
          entry={modal.entry}
          cities={cities}
          onClose={() => setModal(null)}
          onSubmit={(data) => handleEdit(modal.entry.id, data)}
        />
      )}

      {modal?.type === 'link' && (
        <LinkModal
          entry={modal.entry}
          onClose={() => setModal(null)}
          onLink={(userId) => handleLink(modal.entry.id, userId)}
        />
      )}

      {/* Toast */}
      {toast && <Toast type={toast.type} message={toast.message} />}
    </>
  )
}
