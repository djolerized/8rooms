'use client'

import { useState, useRef, useTransition } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  AlertTriangle,
  Pencil,
  ArrowLeftRight,
  SlidersHorizontal,
  Shield,
  ShieldCheck,
  Ban,
  CheckCircle,
  User,
  Building2,
  BadgeCheck,
  KeyRound,
  Upload,
  Trash2,
  Wallet,
} from 'lucide-react'
import clsx from 'clsx'
import type { AdminUser, AdminCity, CompanyProfileData } from './page'
import {
  adminUpdateUserProfile,
  adminUpdateCompanyProfile,
  adminUploadCompanyLogo,
  adminDeleteCompanyLogo,
  adminUploadCompanyCover,
  adminDeleteCompanyCover,
  adminUpdateUserType,
  adminSetListingLimit,
  adminToggleAdmin,
  adminToggleBan,
  adminToggleVerification,
  adminChangePassword,
  adminAddCredit,
} from './actions'

// ─── Tipovi ───────────────────────────────────────────────────────────────────

type ModalState =
  | null
  | { type: 'edit'; user: AdminUser }
  | { type: 'changetype'; user: AdminUser }
  | { type: 'limit'; user: AdminUser }
  | { type: 'admin'; user: AdminUser }
  | { type: 'ban'; user: AdminUser }
  | { type: 'verify'; user: AdminUser }
  | { type: 'password'; user: AdminUser }
  | { type: 'credit'; user: AdminUser }

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('sr-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

// ─── Modalni overlay ──────────────────────────────────────────────────────────

function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
  wide?: boolean
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className={clsx('relative bg-white rounded-xl shadow-xl w-full', wide ? 'max-w-lg' : 'max-w-md')}>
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

// ─── Helper: Image upload field ──────────────────────────────────────────────

function ImageUploadField({
  label,
  currentUrl,
  onUpload,
  onDelete,
  uploading,
  aspect,
}: {
  label: string
  currentUrl: string | null
  onUpload: (file: File) => Promise<void>
  onDelete: () => Promise<void>
  uploading: boolean
  aspect?: string
}) {
  const fileRef = useRef<HTMLInputElement>(null)

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
      {currentUrl ? (
        <div className="relative group">
          <Image
            src={currentUrl}
            alt={label}
            width={aspect === 'cover' ? 400 : 80}
            height={aspect === 'cover' ? 120 : 80}
            className={clsx(
              'object-cover rounded-lg border border-gray-200',
              aspect === 'cover' ? 'w-full h-28' : 'w-20 h-20'
            )}
            unoptimized
          />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="p-1.5 bg-white rounded-lg text-gray-700 hover:bg-gray-100"
              title="Zameni"
            >
              <Upload size={14} />
            </button>
            <button
              type="button"
              onClick={onDelete}
              disabled={uploading}
              className="p-1.5 bg-white rounded-lg text-red-600 hover:bg-red-50"
              title="Obriši"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-2 px-3 py-2 text-sm border border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
        >
          <Upload size={14} />
          {uploading ? 'Upload...' : 'Izaberi sliku'}
        </button>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (file) await onUpload(file)
          e.target.value = ''
        }}
      />
    </div>
  )
}

// ─── Modal: Uredi podatke korisnika ──────────────────────────────────────────

function EditModal({
  user,
  cities,
  onClose,
  onSubmit,
  onCompanySubmit,
  showToast,
}: {
  user: AdminUser
  cities: AdminCity[]
  onClose: () => void
  onSubmit: (
    userId: string,
    data: { display_name: string; phone: string | null; city_id: number | null; address: string | null }
  ) => Promise<void>
  onCompanySubmit: (userId: string, data: CompanyProfileData) => Promise<void>
  showToast: (type: 'success' | 'error', message: string) => void
}) {
  const cp = user.company_profile

  // Profile fields
  const [displayName, setDisplayName] = useState(user.display_name)
  const [phone, setPhone] = useState(user.phone ?? '')
  const [cityId, setCityId] = useState<number | null>(user.city_id)
  const [address, setAddress] = useState(user.address ?? '')
  const [loading, setLoading] = useState(false)
  const [nameError, setNameError] = useState('')

  // Company fields
  const [companyName, setCompanyName] = useState(cp?.company_name ?? '')
  const [pib, setPib] = useState(cp?.pib ?? '')
  const [phone1, setPhone1] = useState(cp?.phone_1 ?? '')
  const [phone2, setPhone2] = useState(cp?.phone_2 ?? '')
  const [companyAddress, setCompanyAddress] = useState(cp?.address ?? '')
  const [companyCityId, setCompanyCityId] = useState<number | null>(cp?.city_id ?? null)
  const [workingHours, setWorkingHours] = useState(cp?.working_hours ?? '')
  const [website, setWebsite] = useState(cp?.website ?? '')
  const [description, setDescription] = useState(cp?.description ?? '')
  const [logoUrl, setLogoUrl] = useState(cp?.logo_url ?? null)
  const [coverUrl, setCoverUrl] = useState(cp?.cover_image_url ?? null)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [companyNameError, setCompanyNameError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!displayName.trim()) {
      setNameError('Ime je obavezno.')
      return
    }
    if (user.is_company && cp && !companyName.trim()) {
      setCompanyNameError('Naziv firme je obavezan.')
      return
    }
    setNameError('')
    setCompanyNameError('')
    setLoading(true)

    // Save profile
    await onSubmit(user.id, {
      display_name: displayName,
      phone: phone.trim() || null,
      city_id: cityId,
      address: address.trim() || null,
    })

    // Save company profile if applicable
    if (user.is_company && cp) {
      await onCompanySubmit(user.id, {
        company_name: companyName,
        pib: pib.trim() || null,
        phone_1: phone1.trim() || null,
        phone_2: phone2.trim() || null,
        address: companyAddress.trim() || null,
        city_id: companyCityId,
        working_hours: workingHours.trim() || null,
        website: website.trim() || null,
        description: description.trim() || null,
        logo_url: logoUrl,
        cover_image_url: coverUrl,
      })
    }

    setLoading(false)
  }

  async function handleLogoUpload(file: File) {
    if (file.size > 2 * 1024 * 1024) {
      showToast('error', 'Slika je prevelika. Maksimalna veličina je 2MB.')
      return
    }
    setUploadingLogo(true)
    const fd = new FormData()
    fd.append('file', file)
    const result = await adminUploadCompanyLogo(user.id, fd)
    if (result.error) showToast('error', result.error)
    else if (result.url) {
      setLogoUrl(result.url)
      showToast('success', 'Logo uploadovan.')
    }
    setUploadingLogo(false)
  }

  async function handleLogoDelete() {
    setUploadingLogo(true)
    const result = await adminDeleteCompanyLogo(user.id)
    if (result.error) showToast('error', result.error)
    else {
      setLogoUrl(null)
      showToast('success', 'Logo obrisan.')
    }
    setUploadingLogo(false)
  }

  async function handleCoverUpload(file: File) {
    if (file.size > 2 * 1024 * 1024) {
      showToast('error', 'Slika je prevelika. Maksimalna veličina je 2MB.')
      return
    }
    setUploadingCover(true)
    const fd = new FormData()
    fd.append('file', file)
    const result = await adminUploadCompanyCover(user.id, fd)
    if (result.error) showToast('error', result.error)
    else if (result.url) {
      setCoverUrl(result.url)
      showToast('success', 'Cover slika uploadovana.')
    }
    setUploadingCover(false)
  }

  async function handleCoverDelete() {
    setUploadingCover(true)
    const result = await adminDeleteCompanyCover(user.id)
    if (result.error) showToast('error', result.error)
    else {
      setCoverUrl(null)
      showToast('success', 'Cover slika obrisana.')
    }
    setUploadingCover(false)
  }

  const inputClass =
    'w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary'

  return (
    <Modal title="Uredi podatke korisnika" onClose={onClose} wide={user.is_company && !!cp}>
      <p className="text-xs text-gray-400 mb-4 font-mono truncate">{user.email}</p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-h-[70vh] overflow-y-auto pr-1">
        {/* ─── Osnovni profil ─── */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Ime i prezime <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
            className={clsx(inputClass, nameError && 'border-red-400')}
          />
          {nameError && <p className="text-xs text-red-500 mt-1">{nameError}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Telefon</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+381 6x xxx xxxx"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Grad</label>
          <select
            value={cityId ?? ''}
            onChange={(e) => setCityId(e.target.value ? Number(e.target.value) : null)}
            className={inputClass}
          >
            <option value="">— nije odabrano —</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Adresa</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Ulica i broj"
            className={inputClass}
          />
        </div>

        {/* ─── Company profil (samo za firme) ─── */}
        {user.is_company && cp && (
          <>
            <div className="border-t border-gray-200 pt-4 mt-1">
              <h4 className="text-sm font-semibold text-dark flex items-center gap-1.5 mb-3">
                <Building2 size={14} />
                Podaci firme
              </h4>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Naziv firme <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className={clsx(inputClass, companyNameError && 'border-red-400')}
              />
              {companyNameError && <p className="text-xs text-red-500 mt-1">{companyNameError}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">PIB</label>
              <input
                type="text"
                value={pib}
                onChange={(e) => setPib(e.target.value)}
                placeholder="123456789"
                maxLength={20}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Telefon 1</label>
                <input
                  type="tel"
                  value={phone1}
                  onChange={(e) => setPhone1(e.target.value)}
                  placeholder="+381..."
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Telefon 2</label>
                <input
                  type="tel"
                  value={phone2}
                  onChange={(e) => setPhone2(e.target.value)}
                  placeholder="+381..."
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Adresa firme</label>
              <input
                type="text"
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                placeholder="Ulica i broj"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Grad firme</label>
              <select
                value={companyCityId ?? ''}
                onChange={(e) => setCompanyCityId(e.target.value ? Number(e.target.value) : null)}
                className={inputClass}
              >
                <option value="">— nije odabrano —</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Radno vreme</label>
              <input
                type="text"
                value={workingHours}
                onChange={(e) => setWorkingHours(e.target.value)}
                placeholder="Pon-Pet 09:00-17:00"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
                className={inputClass}
              />
            </div>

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

            <ImageUploadField
              label="Logo"
              currentUrl={logoUrl}
              onUpload={handleLogoUpload}
              onDelete={handleLogoDelete}
              uploading={uploadingLogo}
            />

            <ImageUploadField
              label="Cover slika"
              currentUrl={coverUrl}
              onUpload={handleCoverUpload}
              onDelete={handleCoverDelete}
              uploading={uploadingCover}
              aspect="cover"
            />
          </>
        )}

        <div className="flex justify-end gap-2 pt-1 sticky bottom-0 bg-white pb-1">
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
            {loading ? 'Čuvanje...' : 'Sačuvaj'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ─── Modal: Promeni tip naloga ────────────────────────────────────────────────

function ChangeTypeModal({
  user,
  onClose,
  onConfirm,
}: {
  user: AdminUser
  onClose: () => void
  onConfirm: (userId: string, isCompany: boolean) => Promise<void>
}) {
  const [loading, setLoading] = useState(false)
  const newType = !user.is_company

  async function handleConfirm() {
    setLoading(true)
    await onConfirm(user.id, newType)
    setLoading(false)
  }

  return (
    <Modal title="Promeni tip naloga" onClose={onClose}>
      <div className="flex items-start gap-3 mb-6">
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
          <ArrowLeftRight size={18} className="text-blue-600" />
        </div>
        <div>
          <p className="text-sm text-gray-700 mb-1">
            Promeniti tip naloga za{' '}
            <span className="font-semibold text-dark">{user.display_name}</span>?
          </p>
          <p className="text-sm text-gray-500">
            Trenutni tip:{' '}
            <span className="font-medium">
              {user.is_company ? 'Firma' : 'Fizičko lice'}
            </span>
            {' → '}
            <span className="font-medium text-primary">
              {newType ? 'Firma' : 'Fizičko lice'}
            </span>
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Otkaži
        </button>
        <button
          onClick={handleConfirm}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors"
        >
          {loading ? 'Menjanje...' : 'Promeni tip'}
        </button>
      </div>
    </Modal>
  )
}

// ─── Modal: Custom limit oglasa ───────────────────────────────────────────────

function LimitModal({
  user,
  onClose,
  onSubmit,
}: {
  user: AdminUser
  onClose: () => void
  onSubmit: (userId: string, limit: number | null) => Promise<void>
}) {
  const [limit, setLimit] = useState<string>(
    user.custom_listing_limit != null ? String(user.custom_listing_limit) : ''
  )
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const parsed = limit.trim() === '' ? null : parseInt(limit, 10)
    await onSubmit(user.id, parsed)
    setLoading(false)
  }

  return (
    <Modal title="Custom limit oglasa" onClose={onClose}>
      <p className="text-sm text-gray-500 mb-4">
        Korisnik:{' '}
        <span className="font-semibold text-dark">{user.display_name}</span>
      </p>
      {user.custom_listing_limit != null ? (
        <div className="text-xs text-blue-600 bg-blue-50 border border-blue-100 rounded-lg p-2.5 mb-4">
          Trenutni custom limit:{' '}
          <span className="font-bold">{user.custom_listing_limit}</span> oglasa
        </div>
      ) : (
        <div className="text-xs text-gray-500 bg-gray-50 border border-gray-100 rounded-lg p-2.5 mb-4">
          Koristi globalni limit (podešavanja sajta)
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Broj oglasa (prazno = globalni limit)
        </label>
        <input
          type="number"
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
          min={0}
          max={9999}
          placeholder="npr. 20"
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        />
        <p className="text-xs text-gray-400 mt-1.5">
          Ostavite prazno da se primeni globalni limit.
        </p>
        <div className="flex gap-2 mt-5">
          {user.custom_listing_limit != null && (
            <button
              type="button"
              onClick={async () => {
                setLoading(true)
                await onSubmit(user.id, null)
                setLoading(false)
              }}
              disabled={loading}
              className="px-3 py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-60 transition-colors"
            >
              Resetuj na globalni
            </button>
          )}
          <div className="ml-auto flex gap-2">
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
              {loading ? 'Čuvanje...' : 'Sačuvaj limit'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

// ─── Modal: Promeni admin prava ───────────────────────────────────────────────

function AdminModal({
  user,
  onClose,
  onConfirm,
}: {
  user: AdminUser
  onClose: () => void
  onConfirm: (userId: string, isAdmin: boolean) => Promise<void>
}) {
  const [loading, setLoading] = useState(false)
  const newIsAdmin = !user.is_admin

  async function handleConfirm() {
    setLoading(true)
    await onConfirm(user.id, newIsAdmin)
    setLoading(false)
  }

  return (
    <Modal
      title={newIsAdmin ? 'Promoviši u admina' : 'Oduzmi admin prava'}
      onClose={onClose}
    >
      <div className="flex items-start gap-3 mb-6">
        <div
          className={clsx(
            'flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center',
            newIsAdmin ? 'bg-yellow-100' : 'bg-red-100'
          )}
        >
          {newIsAdmin ? (
            <ShieldCheck size={18} className="text-yellow-600" />
          ) : (
            <Shield size={18} className="text-red-600" />
          )}
        </div>
        <div>
          <p className="text-sm text-gray-700 mb-1">
            {newIsAdmin ? (
              <>
                Promovisati{' '}
                <span className="font-semibold text-dark">{user.display_name}</span> u
                admina?
              </>
            ) : (
              <>
                Oduzeti admin prava korisniku{' '}
                <span className="font-semibold text-dark">{user.display_name}</span>?
              </>
            )}
          </p>
          <p className="text-xs text-gray-400">
            {newIsAdmin
              ? 'Korisnik će dobiti pun pristup admin panelu.'
              : 'Korisnik više neće moći da pristupi admin panelu.'}
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Otkaži
        </button>
        <button
          onClick={handleConfirm}
          disabled={loading}
          className={clsx(
            'px-4 py-2 text-sm font-medium text-white rounded-lg disabled:opacity-60 transition-colors',
            newIsAdmin
              ? 'bg-yellow-500 hover:bg-yellow-600'
              : 'bg-red-600 hover:bg-red-700'
          )}
        >
          {loading
            ? 'Primena...'
            : newIsAdmin
            ? 'Promoviši u admina'
            : 'Oduzmi prava'}
        </button>
      </div>
    </Modal>
  )
}

// ─── Modal: Banuj / Odbanuj ───────────────────────────────────────────────────

function BanModal({
  user,
  onClose,
  onConfirm,
}: {
  user: AdminUser
  onClose: () => void
  onConfirm: (userId: string, isBanned: boolean) => Promise<void>
}) {
  const [loading, setLoading] = useState(false)
  const newIsBanned = !user.is_banned

  async function handleConfirm() {
    setLoading(true)
    await onConfirm(user.id, newIsBanned)
    setLoading(false)
  }

  return (
    <Modal
      title={newIsBanned ? 'Banuj korisnika' : 'Odbanuj korisnika'}
      onClose={onClose}
    >
      <div className="flex items-start gap-3 mb-6">
        <div
          className={clsx(
            'flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center',
            newIsBanned ? 'bg-red-100' : 'bg-green-100'
          )}
        >
          {newIsBanned ? (
            <Ban size={18} className="text-red-600" />
          ) : (
            <CheckCircle size={18} className="text-green-600" />
          )}
        </div>
        <div>
          <p className="text-sm text-gray-700 mb-1">
            {newIsBanned ? (
              <>
                Banovati korisnika{' '}
                <span className="font-semibold text-dark">{user.display_name}</span>?
              </>
            ) : (
              <>
                Odbanuj korisnika{' '}
                <span className="font-semibold text-dark">{user.display_name}</span>?
              </>
            )}
          </p>
          <p className="text-xs text-gray-400">
            {newIsBanned
              ? 'Korisnik neće moći da se prijavi ni koristi sajt.'
              : 'Korisnik će ponovo dobiti pun pristup sajtu.'}
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Otkaži
        </button>
        <button
          onClick={handleConfirm}
          disabled={loading}
          className={clsx(
            'px-4 py-2 text-sm font-medium text-white rounded-lg disabled:opacity-60 transition-colors',
            newIsBanned
              ? 'bg-red-600 hover:bg-red-700'
              : 'bg-green-600 hover:bg-green-700'
          )}
        >
          {loading ? 'Primena...' : newIsBanned ? 'Banuj korisnika' : 'Odbanuj korisnika'}
        </button>
      </div>
    </Modal>
  )
}

// ─── Modal: Verifikuj / Ukloni verifikaciju firme ────────────────────────────

function VerifyModal({
  user,
  onClose,
  onConfirm,
}: {
  user: AdminUser
  onClose: () => void
  onConfirm: (userId: string, isVerified: boolean) => Promise<void>
}) {
  const [loading, setLoading] = useState(false)
  const newIsVerified = !user.is_verified

  async function handleConfirm() {
    setLoading(true)
    await onConfirm(user.id, newIsVerified)
    setLoading(false)
  }

  return (
    <Modal
      title={newIsVerified ? 'Verifikuj firmu' : 'Ukloni verifikaciju'}
      onClose={onClose}
    >
      <div className="flex items-start gap-3 mb-6">
        <div
          className={clsx(
            'flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center',
            newIsVerified ? 'bg-green-100' : 'bg-gray-100'
          )}
        >
          <BadgeCheck size={18} className={newIsVerified ? 'text-green-600' : 'text-gray-500'} />
        </div>
        <div>
          <p className="text-sm text-gray-700 mb-1">
            {newIsVerified ? (
              <>
                Verifikovati firmu{' '}
                <span className="font-semibold text-dark">{user.display_name}</span>?
              </>
            ) : (
              <>
                Ukloniti verifikaciju za firmu{' '}
                <span className="font-semibold text-dark">{user.display_name}</span>?
              </>
            )}
          </p>
          <p className="text-xs text-gray-400">
            {newIsVerified
              ? 'Firma će dobiti bedž "Verifikovan profil" na svom profilu.'
              : 'Bedž verifikacije će biti uklonjen sa profila firme.'}
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Otkaži
        </button>
        <button
          onClick={handleConfirm}
          disabled={loading}
          className={clsx(
            'px-4 py-2 text-sm font-medium text-white rounded-lg disabled:opacity-60 transition-colors',
            newIsVerified
              ? 'bg-green-600 hover:bg-green-700'
              : 'bg-gray-600 hover:bg-gray-700'
          )}
        >
          {loading
            ? 'Primena...'
            : newIsVerified
            ? 'Verifikuj firmu'
            : 'Ukloni verifikaciju'}
        </button>
      </div>
    </Modal>
  )
}

// ─── Modal: Promeni lozinku ──────────────────────────────────────────────────

function PasswordModal({
  user,
  onClose,
  onSubmit,
}: {
  user: AdminUser
  onClose: () => void
  onSubmit: (userId: string, password: string) => Promise<void>
}) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) {
      setError('Lozinka mora imati najmanje 8 karaktera.')
      return
    }
    if (password !== confirm) {
      setError('Lozinke se ne podudaraju.')
      return
    }
    setError('')
    setLoading(true)
    await onSubmit(user.id, password)
    setLoading(false)
  }

  const inputClass =
    'w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary'

  return (
    <Modal title="Promeni lozinku" onClose={onClose}>
      <p className="text-xs text-gray-400 mb-4 font-mono truncate">{user.email}</p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nova lozinka <span className="text-red-500">*</span>
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            placeholder="Min. 8 karaktera"
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Potvrdi lozinku <span className="text-red-500">*</span>
          </label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            minLength={8}
            placeholder="Ponovi lozinku"
            className={inputClass}
          />
        </div>
        {error && <p className="text-xs text-red-500">{error}</p>}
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
            {loading ? 'Čuvanje...' : 'Promeni lozinku'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ─── Modal: Dodaj kredit ─────────────────────────────────────────────────────

function CreditModal({
  user,
  onClose,
  onSubmit,
}: {
  user: AdminUser
  onClose: () => void
  onSubmit: (userId: string, amount: number, description: string) => Promise<void>
}) {
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('Ručna uplata')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const parsed = parseFloat(amount)
    if (!parsed || parsed <= 0) {
      setError('Unesite validan iznos veći od 0.')
      return
    }
    if (!description.trim()) {
      setError('Opis je obavezan.')
      return
    }
    setError('')
    setLoading(true)
    await onSubmit(user.id, parsed, description)
    setLoading(false)
  }

  const inputClass =
    'w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary'

  return (
    <Modal title="Dodaj kredit" onClose={onClose}>
      <p className="text-sm text-gray-500 mb-1">
        Korisnik:{' '}
        <span className="font-semibold text-dark">{user.display_name}</span>
      </p>
      <p className="text-xs text-gray-400 mb-4 font-mono truncate">{user.email}</p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Iznos (RSD) <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            min={1}
            step="0.01"
            placeholder="npr. 2000"
            required
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Opis <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="npr. Ručna uplata"
            required
            className={inputClass}
          />
        </div>
        {error && <p className="text-xs text-red-500">{error}</p>}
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
            className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-60 transition-colors"
          >
            {loading ? 'Dodavanje...' : 'Dodaj kredit'}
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

export default function KorisniciTable({
  users,
  total,
  page,
  pageSize,
  q,
  cities,
}: {
  users: AdminUser[]
  total: number
  page: number
  pageSize: number
  q: string
  cities: AdminCity[]
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  const [searchValue, setSearchValue] = useState(q)
  const searchTimeout = useRef<ReturnType<typeof setTimeout>>()
  const [modal, setModal] = useState<ModalState>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [, startTransition] = useTransition()

  const totalPages = Math.ceil(total / pageSize)

  // ─── URL helpers ─────────────────────────────────────────────────────────────

  function buildUrl(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(updates)) {
      if (value == null) params.delete(key)
      else params.set(key, value)
    }
    return `${pathname}?${params.toString()}`
  }

  function handleSearchChange(value: string) {
    setSearchValue(value)
    clearTimeout(searchTimeout.current)
    searchTimeout.current = setTimeout(() => {
      startTransition(() => {
        router.push(buildUrl({ q: value || null, page: null }))
      })
    }, 400)
  }

  // ─── Toast helper ─────────────────────────────────────────────────────────────

  function showToast(type: 'success' | 'error', message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  // ─── Akcije ──────────────────────────────────────────────────────────────────

  function refreshData() {
    startTransition(() => {
      router.refresh()
    })
  }

  async function handleEditSubmit(
    userId: string,
    data: { display_name: string; phone: string | null; city_id: number | null; address: string | null }
  ) {
    const result = await adminUpdateUserProfile(userId, data)
    if (result.error) {
      showToast('error', result.error)
      return
    }
    // For non-company users, this is the only save — close modal
    const currentModal = modal
    if (currentModal?.type === 'edit' && !currentModal.user.is_company) {
      setModal(null)
      showToast('success', 'Profil ažuriran.')
      refreshData()
    }
  }

  async function handleCompanyEditSubmit(
    userId: string,
    data: CompanyProfileData
  ) {
    const result = await adminUpdateCompanyProfile(userId, data)
    if (result.error) {
      showToast('error', result.error)
      return
    }
    setModal(null)
    showToast('success', 'Profil ažuriran.')
    refreshData()
  }

  async function handleTypeChange(userId: string, isCompany: boolean) {
    const result = await adminUpdateUserType(userId, isCompany)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', `Tip promenjen u ${isCompany ? 'Firma' : 'Fizičko lice'}.`)
      refreshData()
    }
  }

  async function handleLimitSubmit(userId: string, limit: number | null) {
    const result = await adminSetListingLimit(userId, limit)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', limit != null ? `Limit postavljen na ${limit}.` : 'Limit resetovan.')
      refreshData()
    }
  }

  async function handleAdminToggle(userId: string, isAdmin: boolean) {
    const result = await adminToggleAdmin(userId, isAdmin)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', isAdmin ? 'Korisnik promovisan u admina.' : 'Admin prava oduzeta.')
      refreshData()
    }
  }

  async function handleVerifyToggle(userId: string, isVerified: boolean) {
    const result = await adminToggleVerification(userId, isVerified)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', isVerified ? 'Firma verifikovana.' : 'Verifikacija uklonjena.')
      refreshData()
    }
  }

  async function handleBanToggle(userId: string, isBanned: boolean) {
    const result = await adminToggleBan(userId, isBanned)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', isBanned ? 'Korisnik banovan.' : 'Korisnik odbanovan.')
      refreshData()
    }
  }

  async function handlePasswordChange(userId: string, password: string) {
    const result = await adminChangePassword(userId, password)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else showToast('success', 'Lozinka uspešno promenjena.')
  }

  async function handleAddCredit(userId: string, amount: number, description: string) {
    const result = await adminAddCredit(userId, amount, description)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', `Kredit od ${amount.toLocaleString('sr-RS')} RSD dodat.`)
      refreshData()
    }
  }

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Search + ukupno */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Pretraži po imenu ili emailu..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>
        <span className="text-sm text-gray-500 whitespace-nowrap">
          Ukupno:{' '}
          <strong className="text-dark">{total.toLocaleString('sr-RS')}</strong> korisnika
        </span>
      </div>

      {/* Tabela */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {users.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-16">
            Nema korisnika za prikazivanje.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">
                  <th className="px-4 py-3 font-semibold">Korisnik</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Tip</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Oglasi</th>
                  <th className="px-4 py-3 font-semibold">Registrovan</th>
                  <th className="px-4 py-3 font-semibold text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((user) => {
                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-gray-50/70 transition-colors"
                    >
                      {/* Avatar + Ime */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {/* Avatar */}
                          <div className="w-9 h-9 flex-shrink-0 rounded-full overflow-hidden bg-primary/10 flex items-center justify-center">
                            {user.avatar_url ? (
                              <Image
                                src={user.avatar_url}
                                alt={user.display_name}
                                width={36}
                                height={36}
                                className="w-full h-full object-cover"
                                unoptimized
                              />
                            ) : (
                              <span className="text-xs font-bold text-primary">
                                {getInitials(user.display_name)}
                              </span>
                            )}
                          </div>

                          {/* Ime + grad */}
                          <div className="min-w-0">
                            <p
                              className="font-medium text-dark leading-tight max-w-[160px] truncate"
                              title={user.display_name}
                            >
                              {user.display_name}
                            </p>
                            {user.city_name && (
                              <p className="text-xs text-gray-400 mt-0.5">{user.city_name}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="px-4 py-3">
                        <span
                          className="text-sm text-gray-600 max-w-[200px] truncate block"
                          title={user.email}
                        >
                          {user.email}
                        </span>
                      </td>

                      {/* Tip */}
                      <td className="px-4 py-3">
                        <span
                          className={clsx(
                            'inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full',
                            user.is_company
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-gray-100 text-gray-600'
                          )}
                        >
                          {user.is_company ? (
                            <Building2 size={11} />
                          ) : (
                            <User size={11} />
                          )}
                          {user.is_company ? 'Firma' : 'Fizičko'}
                        </span>
                        {user.is_admin && (
                          <span className="ml-1 inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-yellow-50 text-yellow-700">
                            <ShieldCheck size={10} />
                            Admin
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3">
                        {user.is_banned ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-red-100 text-red-700">
                            <Ban size={11} />
                            Banovan
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-green-100 text-green-700">
                            <CheckCircle size={11} />
                            Aktivan
                          </span>
                        )}
                        {user.is_company && (
                          user.is_verified ? (
                            <span className="ml-1 inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-700">
                              <BadgeCheck size={10} />
                              Verifikovan
                            </span>
                          ) : (
                            <span className="ml-1 inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                              <span className="w-2.5 h-2.5 rounded-full bg-gray-300 inline-block" />
                              Neverifikovan
                            </span>
                          )
                        )}
                        {user.custom_listing_limit != null && (
                          <p className="text-[10px] text-primary mt-0.5 font-medium">
                            Limit: {user.custom_listing_limit} oglasa
                          </p>
                        )}
                      </td>

                      {/* Broj oglasa — klik vodi na filtriranu listu */}
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/oglasi?user_id=${user.id}`}
                          className="text-sm font-medium text-primary hover:text-primary-dark hover:underline transition-colors"
                          title="Pogledaj sve oglase korisnika"
                        >
                          {user.listing_count.toLocaleString('sr-RS')} oglasa
                        </Link>
                      </td>

                      {/* Datum registracije */}
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-400">
                        {formatDate(user.created_at)}
                      </td>

                      {/* Akcije */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-0.5">
                          {/* Uredi podatke */}
                          <button
                            onClick={() => setModal({ type: 'edit', user })}
                            title="Uredi podatke korisnika"
                            className="p-2 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/10 transition-colors"
                          >
                            <Pencil size={14} />
                          </button>

                          {/* Promeni lozinku */}
                          <button
                            onClick={() => setModal({ type: 'password', user })}
                            title="Promeni lozinku"
                            className="p-2 rounded-lg text-gray-400 hover:text-orange-600 hover:bg-orange-50 transition-colors"
                          >
                            <KeyRound size={14} />
                          </button>

                          {/* Dodaj kredit */}
                          <button
                            onClick={() => setModal({ type: 'credit', user })}
                            title="Dodaj kredit"
                            className="p-2 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 transition-colors"
                          >
                            <Wallet size={14} />
                          </button>

                          {/* Promeni tip */}
                          <button
                            onClick={() => setModal({ type: 'changetype', user })}
                            title={user.is_company ? 'Promeni u fizičko lice' : 'Promeni u firmu'}
                            className="p-2 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          >
                            <ArrowLeftRight size={14} />
                          </button>

                          {/* Custom limit */}
                          <button
                            onClick={() => setModal({ type: 'limit', user })}
                            title="Postavi custom limit oglasa"
                            className="p-2 rounded-lg text-gray-400 hover:text-purple-600 hover:bg-purple-50 transition-colors"
                          >
                            <SlidersHorizontal size={14} />
                          </button>

                          {/* Verify toggle (samo za firme) */}
                          {user.is_company && (
                            <button
                              onClick={() => setModal({ type: 'verify', user })}
                              title={user.is_verified ? 'Ukloni verifikaciju' : 'Verifikuj firmu'}
                              className={clsx(
                                'p-2 rounded-lg transition-colors',
                                user.is_verified
                                  ? 'text-green-600 bg-green-50 hover:bg-green-100'
                                  : 'text-gray-400 hover:text-green-600 hover:bg-green-50'
                              )}
                            >
                              <BadgeCheck size={14} />
                            </button>
                          )}

                          {/* Admin toggle */}
                          <button
                            onClick={() => setModal({ type: 'admin', user })}
                            title={user.is_admin ? 'Oduzmi admin prava' : 'Promoviši u admina'}
                            className={clsx(
                              'p-2 rounded-lg transition-colors',
                              user.is_admin
                                ? 'text-yellow-600 bg-yellow-50 hover:bg-yellow-100'
                                : 'text-gray-400 hover:text-yellow-600 hover:bg-yellow-50'
                            )}
                          >
                            {user.is_admin ? <ShieldCheck size={14} /> : <Shield size={14} />}
                          </button>

                          {/* Ban toggle */}
                          <button
                            onClick={() => setModal({ type: 'ban', user })}
                            title={user.is_banned ? 'Odbanuj korisnika' : 'Banuj korisnika'}
                            className={clsx(
                              'p-2 rounded-lg transition-colors',
                              user.is_banned
                                ? 'text-red-600 bg-red-50 hover:bg-red-100'
                                : 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                            )}
                          >
                            <Ban size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Paginacija */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-gray-500">
            Stranica <strong>{page}</strong> od <strong>{totalPages}</strong>
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={buildUrl({ page: String(page - 1) })}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <ChevronLeft size={15} />
                Prethodna
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={buildUrl({ page: String(page + 1) })}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Sledeća
                <ChevronRight size={15} />
              </Link>
            )}
          </div>
        </div>
      )}

      {/* ─── Modali ─────────────────────────────────────────────────────────────── */}

      {modal?.type === 'edit' && (
        <EditModal
          user={modal.user}
          cities={cities}
          onClose={() => setModal(null)}
          onSubmit={handleEditSubmit}
          onCompanySubmit={handleCompanyEditSubmit}
          showToast={showToast}
        />
      )}

      {modal?.type === 'changetype' && (
        <ChangeTypeModal
          user={modal.user}
          onClose={() => setModal(null)}
          onConfirm={handleTypeChange}
        />
      )}

      {modal?.type === 'limit' && (
        <LimitModal
          user={modal.user}
          onClose={() => setModal(null)}
          onSubmit={handleLimitSubmit}
        />
      )}

      {modal?.type === 'admin' && (
        <AdminModal
          user={modal.user}
          onClose={() => setModal(null)}
          onConfirm={handleAdminToggle}
        />
      )}

      {modal?.type === 'verify' && (
        <VerifyModal
          user={modal.user}
          onClose={() => setModal(null)}
          onConfirm={handleVerifyToggle}
        />
      )}

      {modal?.type === 'ban' && (
        <BanModal
          user={modal.user}
          onClose={() => setModal(null)}
          onConfirm={handleBanToggle}
        />
      )}

      {modal?.type === 'password' && (
        <PasswordModal
          user={modal.user}
          onClose={() => setModal(null)}
          onSubmit={handlePasswordChange}
        />
      )}

      {modal?.type === 'credit' && (
        <CreditModal
          user={modal.user}
          onClose={() => setModal(null)}
          onSubmit={handleAddCredit}
        />
      )}

      {/* Toast notifikacija */}
      {toast && <Toast type={toast.type} message={toast.message} />}
    </>
  )
}
