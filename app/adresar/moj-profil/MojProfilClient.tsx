'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import {
  Save, Upload, X, Plus, Pencil, Trash2, ToggleLeft, ToggleRight,
  MapPin, Phone, Clock, Globe, FileText, Building2, ArrowLeft, Check, Loader2,
} from 'lucide-react'
import {
  updateDirectoryProfile,
  uploadDirectoryLogo,
  addLocation,
  updateLocation,
  toggleLocationActive,
  deleteLocation,
} from './actions'

// ─── Tipovi ──────────────────────────────────────────────────────────────────

type Listing = {
  id: number
  name: string
  phone: string | null
  phone2: string | null
  website: string | null
  working_hours: string | null
  description: string | null
  logo_url: string | null
  slug: string
  city_id: number | null
}

type Location = {
  id: number
  name: string | null
  address: string | null
  city_id: number | null
  city_name: string | null
  phone: string | null
  working_hours: string | null
  lat: number | null
  lng: number | null
  is_active: boolean
}

type CityOption = { id: number; name: string }

// ─── Komponenta ──────────────────────────────────────────────────────────────

export default function MojProfilClient({
  listing,
  initialLocations,
  cities,
}: {
  listing: Listing
  initialLocations: Location[]
  cities: CityOption[]
}) {
  // ── Profil state ──
  const [phone, setPhone] = useState(listing.phone ?? '')
  const [phone2, setPhone2] = useState(listing.phone2 ?? '')
  const [website, setWebsite] = useState(listing.website ?? '')
  const [workingHours, setWorkingHours] = useState(listing.working_hours ?? '')
  const [description, setDescription] = useState(listing.description ?? '')
  const [logoUrl, setLogoUrl] = useState(listing.logo_url ?? '')
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  // ── Poslovnice state ──
  const [locations, setLocations] = useState<Location[]>(initialLocations)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [locSaving, setLocSaving] = useState(false)

  // ── Inline edit form state ──
  const [editName, setEditName] = useState('')
  const [editAddress, setEditAddress] = useState('')
  const [editCityId, setEditCityId] = useState<number | null>(null)
  const [editPhone, setEditPhone] = useState('')
  const [editHours, setEditHours] = useState('')

  // ── Add form state ──
  const [addName, setAddName] = useState('')
  const [addAddress, setAddAddress] = useState('')
  const [addCityId, setAddCityId] = useState<number | null>(listing.city_id)
  const [addPhone, setAddPhone] = useState('')
  const [addHours, setAddHours] = useState('')

  // ── Profil handlers ──

  async function handleSaveProfile() {
    setSaving(true)
    setSaveMsg(null)
    const res = await updateDirectoryProfile({
      phone: phone || null,
      phone2: phone2 || null,
      website: website || null,
      working_hours: workingHours || null,
      description: description || null,
      logo_url: logoUrl || null,
    })
    setSaving(false)
    if (res.error) {
      setSaveMsg({ type: 'err', text: res.error })
    } else {
      setSaveMsg({ type: 'ok', text: 'Izmene su sačuvane.' })
      setTimeout(() => setSaveMsg(null), 3000)
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    const res = await uploadDirectoryLogo(fd)
    setUploading(false)
    if (res.url) setLogoUrl(res.url)
    if (fileRef.current) fileRef.current.value = ''
  }

  // ── Location handlers ──

  function startEdit(loc: Location) {
    setEditingId(loc.id)
    setEditName(loc.name ?? '')
    setEditAddress(loc.address ?? '')
    setEditCityId(loc.city_id)
    setEditPhone(loc.phone ?? '')
    setEditHours(loc.working_hours ?? '')
  }

  function cancelEdit() {
    setEditingId(null)
  }

  async function handleUpdateLocation(locId: number) {
    setLocSaving(true)
    const res = await updateLocation(locId, {
      name: editName || null,
      address: editAddress || null,
      city_id: editCityId,
      phone: editPhone || null,
      working_hours: editHours || null,
    })
    setLocSaving(false)
    if (!res.error) {
      setLocations((prev) =>
        prev.map((l) =>
          l.id === locId
            ? {
                ...l,
                name: editName || null,
                address: editAddress || null,
                city_id: editCityId,
                city_name: cities.find((c) => c.id === editCityId)?.name ?? null,
                phone: editPhone || null,
                working_hours: editHours || null,
              }
            : l
        )
      )
      setEditingId(null)
    }
  }

  async function handleAddLocation() {
    setLocSaving(true)
    const res = await addLocation({
      name: addName || null,
      address: addAddress || null,
      city_id: addCityId,
      phone: addPhone || null,
      working_hours: addHours || null,
    })
    setLocSaving(false)
    if (res.id) {
      setLocations((prev) => [
        ...prev,
        {
          id: res.id!,
          name: addName || null,
          address: addAddress || null,
          city_id: addCityId,
          city_name: cities.find((c) => c.id === addCityId)?.name ?? null,
          phone: addPhone || null,
          working_hours: addHours || null,
          lat: null,
          lng: null,
          is_active: true,
        },
      ])
      setShowAddForm(false)
      setAddName('')
      setAddAddress('')
      setAddCityId(listing.city_id)
      setAddPhone('')
      setAddHours('')
    }
  }

  async function handleToggleActive(locId: number, current: boolean) {
    const res = await toggleLocationActive(locId, !current)
    if (!res.error) {
      setLocations((prev) =>
        prev.map((l) => (l.id === locId ? { ...l, is_active: !current } : l))
      )
    }
  }

  async function handleDelete(locId: number) {
    if (!confirm('Da li ste sigurni da želite da obrišete ovu poslovnicu?')) return
    const res = await deleteLocation(locId)
    if (!res.error) {
      setLocations((prev) => prev.filter((l) => l.id !== locId))
    }
  }

  // ── Render ──

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Nazad link */}
      <Link
        href="/adresar"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary mb-6 transition-colors"
      >
        <ArrowLeft size={14} />
        Nazad na Adresar
      </Link>

      <h1 className="text-2xl font-bold text-dark mb-1">Upravljanje profilom</h1>
      <p className="text-sm text-gray-500 mb-8">Uredite podatke o vašoj firmi u Moto adresaru</p>

      {/* ── Glavni profil ── */}
      <section className="bg-white border border-gray-200 rounded-xl p-6 mb-8">
        <h2 className="text-lg font-semibold text-dark mb-5 flex items-center gap-2">
          <Building2 size={18} />
          Podaci o firmi
        </h2>

        <div className="space-y-4">
          {/* Naziv (readonly) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Naziv firme</label>
            <input
              type="text"
              value={listing.name}
              readOnly
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
            />
            <p className="text-xs text-gray-400 mt-1">Naziv firme može promeniti samo administrator.</p>
          </div>

          {/* Logo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Logo</label>
            <div className="flex items-center gap-4">
              {logoUrl ? (
                <div className="relative">
                  <img
                    src={logoUrl}
                    alt="Logo"
                    className="h-16 w-16 rounded-lg object-contain border border-gray-200 bg-gray-50"
                  />
                  <button
                    type="button"
                    onClick={() => setLogoUrl('')}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600"
                  >
                    <X size={10} />
                  </button>
                </div>
              ) : (
                <div className="h-16 w-16 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400">
                  <Upload size={20} />
                </div>
              )}
              <div>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  {uploading ? 'Uploading...' : 'Otpremi logo'}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
              </div>
            </div>
          </div>

          {/* Telefoni */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <Phone size={13} className="inline mr-1" />
                Telefon 1
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="011/123-4567"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <Phone size={13} className="inline mr-1" />
                Telefon 2
              </label>
              <input
                type="text"
                value={phone2}
                onChange={(e) => setPhone2(e.target.value)}
                placeholder="065/123-4567"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>
          </div>

          {/* Website */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <Globe size={13} className="inline mr-1" />
              Website
            </label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://www.mojafirma.rs"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            />
          </div>

          {/* Radno vreme */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <Clock size={13} className="inline mr-1" />
              Radno vreme
            </label>
            <input
              type="text"
              value={workingHours}
              onChange={(e) => setWorkingHours(e.target.value)}
              placeholder="Pon-Pet 09:00-17:00, Sub 09:00-13:00"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            />
          </div>

          {/* Opis */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <FileText size={13} className="inline mr-1" />
              Opis
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Opišite vašu firmu, usluge koje nudite..."
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg resize-y focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            />
          </div>

          {/* Sačuvaj */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-primary hover:bg-primary-dark text-white transition-colors disabled:opacity-50"
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              Sačuvaj izmene
            </button>
            {saveMsg && (
              <span
                className={`text-sm ${saveMsg.type === 'ok' ? 'text-green-600' : 'text-red-600'}`}
              >
                {saveMsg.type === 'ok' && <Check size={14} className="inline mr-0.5" />}
                {saveMsg.text}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* ── Poslovnice ── */}
      <section className="bg-white border border-gray-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-dark flex items-center gap-2">
            <MapPin size={18} />
            Poslovnice i lokacije
          </h2>
          <button
            type="button"
            onClick={() => {
              setShowAddForm(true)
              setEditingId(null)
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            <Plus size={13} />
            Dodaj poslovnicu
          </button>
        </div>

        {/* Add form */}
        {showAddForm && (
          <div className="border border-primary/30 bg-orange-50/30 rounded-lg p-4 mb-4">
            <h3 className="text-sm font-medium text-dark mb-3">Nova poslovnica</h3>
            <div className="space-y-3">
              <input
                type="text"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="Naziv poslovnice (opciono)"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
              <input
                type="text"
                value={addAddress}
                onChange={(e) => setAddAddress(e.target.value)}
                placeholder="Adresa"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={addCityId ?? ''}
                  onChange={(e) => setAddCityId(e.target.value ? Number(e.target.value) : null)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                >
                  <option value="">Izaberite grad</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={addPhone}
                  onChange={(e) => setAddPhone(e.target.value)}
                  placeholder="Telefon"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                />
              </div>
              <input
                type="text"
                value={addHours}
                onChange={(e) => setAddHours(e.target.value)}
                placeholder="Radno vreme"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleAddLocation}
                  disabled={locSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-primary hover:bg-primary-dark text-white transition-colors disabled:opacity-50"
                >
                  {locSaving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                  Dodaj
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  Otkaži
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Lista poslovnica */}
        {locations.length === 0 && !showAddForm ? (
          <p className="text-sm text-gray-400 text-center py-8">
            Nemate dodatih poslovnica.
          </p>
        ) : (
          <div className="space-y-3">
            {locations.map((loc) => (
              <div
                key={loc.id}
                className={`border rounded-lg p-4 transition-colors ${
                  loc.is_active ? 'border-gray-200' : 'border-gray-200 bg-gray-50 opacity-60'
                }`}
              >
                {editingId === loc.id ? (
                  /* Inline edit form */
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Naziv poslovnice"
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    />
                    <input
                      type="text"
                      value={editAddress}
                      onChange={(e) => setEditAddress(e.target.value)}
                      placeholder="Adresa"
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select
                        value={editCityId ?? ''}
                        onChange={(e) => setEditCityId(e.target.value ? Number(e.target.value) : null)}
                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      >
                        <option value="">Izaberite grad</option>
                        {cities.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        placeholder="Telefon"
                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      />
                    </div>
                    <input
                      type="text"
                      value={editHours}
                      onChange={(e) => setEditHours(e.target.value)}
                      placeholder="Radno vreme"
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateLocation(loc.id)}
                        disabled={locSaving}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-primary hover:bg-primary-dark text-white transition-colors disabled:opacity-50"
                      >
                        {locSaving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                        Sačuvaj
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                      >
                        Otkaži
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Display mode */
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-dark">
                        {loc.name || 'Poslovnica'}
                        {!loc.is_active && (
                          <span className="ml-2 text-xs text-gray-400 font-normal">(neaktivna)</span>
                        )}
                      </p>
                      {loc.address && (
                        <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                          <MapPin size={10} className="shrink-0" />
                          {loc.address}
                          {loc.city_name && `, ${loc.city_name}`}
                        </p>
                      )}
                      {loc.phone && (
                        <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                          <Phone size={10} className="shrink-0" />
                          {loc.phone}
                        </p>
                      )}
                      {loc.working_hours && (
                        <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                          <Clock size={10} className="shrink-0" />
                          {loc.working_hours}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(loc.id, loc.is_active)}
                        className="p-1.5 rounded hover:bg-gray-100 transition-colors"
                        title={loc.is_active ? 'Deaktiviraj' : 'Aktiviraj'}
                      >
                        {loc.is_active ? (
                          <ToggleRight size={16} className="text-green-500" />
                        ) : (
                          <ToggleLeft size={16} className="text-gray-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(loc)}
                        className="p-1.5 rounded hover:bg-gray-100 transition-colors"
                        title="Uredi"
                      >
                        <Pencil size={14} className="text-gray-500" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(loc.id)}
                        className="p-1.5 rounded hover:bg-red-50 transition-colors"
                        title="Obriši"
                      >
                        <Trash2 size={14} className="text-red-400" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
