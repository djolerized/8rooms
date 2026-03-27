'use client'

import { useState, useEffect, useTransition, useRef, FormEvent } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ListFilter, Pencil, Trash2, Zap, Loader2,
  Eye, EyeOff, Calendar, Tag, ImageIcon, User, Building2,
  Wallet, Bell, LayoutDashboard, Camera, Upload, CheckCircle,
  Pause, Play, Heart, ChevronDown as ChevronDownIcon, X as XIcon, ExternalLink,
} from 'lucide-react'
import ListingCard, { type ListingCardListing } from '@/components/listings/ListingCard'
import { useSupabase } from '@/components/providers/SupabaseProvider'
import {
  updateListingStatus,
  deleteUserListing,
  updateProfile,
  saveCompanyProfile,
} from './actions'

// ─── Tipovi ────────────────────────────────────────────────────────────────────

type UserListing = {
  id: number
  title: string
  slug: string
  price: number | null
  price_currency: 'EUR' | 'RSD'
  price_on_request: boolean
  status: string
  views_count: number
  created_at: string
  expires_at: string | null
  category: { name: string; slug: string } | null
  listing_images: { url: string; is_primary: boolean }[]
}

type TabKey = 'oglasi' | 'omiljeni' | 'profil' | 'firma' | 'wallet' | 'obavestenja'

type Notification = {
  id: number
  type: string
  title: string
  message: string | null
  link: string | null
  is_read: boolean
  created_at: string
}
type StatusFilter = 'svi' | 'aktivni' | 'pauzirani' | 'prodati' | 'istekli'
type City = { id: number; name: string; is_popular: boolean }
type ProfForm = { displayName: string; phone: string; cityId: string; address: string }
type PwForm = { old: string; new_: string; confirm: string }
type CompForm = {
  companyName: string; pib: string
  phone1: string; phone2: string
  address: string; cityId: string
  workingHours: string; website: string; description: string
}

type WalletTransaction = {
  id: number
  amount: number
  type: string
  description: string | null
  listing_id: number | null
  listing: { slug: string; title: string } | null
  created_at: string
}

const WALLET_PAGE_SIZE = 20

// ─── Konstante ─────────────────────────────────────────────────────────────────

const STATUS_LABELS: Record<string, string> = {
  active: 'Aktivan',
  inactive: 'Pauziran',
  sold: 'Prodat',
  pending: 'Na čekanju',
  rejected: 'Odbijen',
}

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  inactive: 'bg-gray-100 text-gray-600',
  sold: 'bg-blue-100 text-blue-700',
  pending: 'bg-yellow-100 text-yellow-700',
  rejected: 'bg-red-100 text-red-600',
}

const TABS: { key: TabKey; label: string; Icon: React.ElementType }[] = [
  { key: 'oglasi',      label: 'Moji oglasi',     Icon: LayoutDashboard },
  { key: 'omiljeni',    label: 'Omiljeni oglasi',  Icon: Heart },
  { key: 'profil',      label: 'Profil',           Icon: User },
  { key: 'firma',       label: 'Firma',            Icon: Building2 },
  { key: 'wallet',      label: 'Wallet',           Icon: Wallet },
  { key: 'obavestenja', label: 'Obaveštenja',       Icon: Bell },
]

const TX_TYPE_LABELS: Record<string, string> = {
  deposit: 'Uplata kredita',
  promotion_purchase: 'Kupovina promocije',
  refund: 'Povrat',
}

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'svi',       label: 'Svi' },
  { key: 'aktivni',   label: 'Aktivni' },
  { key: 'pauzirani', label: 'Pauzirani' },
  { key: 'prodati',   label: 'Prodati' },
  { key: 'istekli',   label: 'Istekli' },
]

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatPrice(price: number | null, currency: 'EUR' | 'RSD'): string {
  if (price === null) return ''
  return new Intl.NumberFormat('sr-RS', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price)
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('sr-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function isExpired(expiresAt: string | null): boolean {
  if (!expiresAt) return false
  return new Date(expiresAt) < new Date()
}

function getPrimaryImage(images: { url: string; is_primary: boolean }[]): string | null {
  return (images?.find((i) => i.is_primary) ?? images?.[0])?.url ?? null
}

function matchesFilter(listing: UserListing, filter: StatusFilter): boolean {
  const expired = isExpired(listing.expires_at)
  switch (filter) {
    case 'aktivni':   return listing.status === 'active' && !expired
    case 'pauzirani': return listing.status === 'inactive'
    case 'prodati':   return listing.status === 'sold'
    case 'istekli':   return expired
    default:          return true
  }
}

function fieldCls(hasError: boolean): string {
  return `w-full px-3 py-2.5 border rounded-lg text-sm text-dark bg-white focus:outline-none focus:ring-2 transition-colors ${
    hasError
      ? 'border-red-400 focus:ring-red-200'
      : 'border-gray-300 focus:ring-primary/20 focus:border-primary'
  }`
}

function validateImageFile(file: File): string | null {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    return 'Podržani formati: JPG, PNG, WebP'
  if (file.size > 2 * 1024 * 1024) return 'Maksimalna veličina fajla je 2MB'
  return null
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function MojNalogPage() {
  const { supabase } = useSupabase()
  const router = useRouter()
  const searchParams = useSearchParams()

  // ── Listings tab ──────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<TabKey>(() => {
    const tab = searchParams.get('tab')
    if (tab && ['oglasi', 'omiljeni', 'profil', 'firma', 'wallet', 'obavestenja'].includes(tab)) {
      return tab as TabKey
    }
    return 'oglasi'
  })
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('svi')
  const [listings, setListings] = useState<UserListing[]>([])
  const [listingLimit, setListingLimit] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [pendingId, setPendingId] = useState<number | null>(null)
  const [, startTransition] = useTransition()

  // ── Shared ────────────────────────────────────────────────────────────────────
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string } | null>(null)
  const [cities, setCities] = useState<City[]>([])

  // ── Profil tab ────────────────────────────────────────────────────────────────
  const [profForm, setProfForm] = useState<ProfForm>({
    displayName: '', phone: '', cityId: '', address: '',
  })
  const [profSaving, setProfSaving] = useState(false)
  const [profSuccess, setProfSuccess] = useState(false)
  const [profError, setProfError] = useState('')
  const [profFieldErrors, setProfFieldErrors] = useState<Record<string, string>>({})
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const avatarInputRef = useRef<HTMLInputElement>(null)

  // ── Password ──────────────────────────────────────────────────────────────────
  const [pwForm, setPwForm] = useState<PwForm>({ old: '', new_: '', confirm: '' })
  const [pwSaving, setPwSaving] = useState(false)
  const [pwSuccess, setPwSuccess] = useState(false)
  const [pwError, setPwError] = useState('')
  const [pwFieldErrors, setPwFieldErrors] = useState<Record<string, string>>({})
  const [showOldPw, setShowOldPw] = useState(false)
  const [showNewPw, setShowNewPw] = useState(false)
  const [showConfirmPw, setShowConfirmPw] = useState(false)

  // ── Wallet tab ────────────────────────────────────────────────────────────────
  const [walletBalance, setWalletBalance] = useState<number | null>(null)
  const [walletTransactions, setWalletTransactions] = useState<WalletTransaction[]>([])
  const [walletLoaded, setWalletLoaded] = useState(false)
  const [walletFetching, setWalletFetching] = useState(false)
  const [walletPage, setWalletPage] = useState(0)
  const [walletTotal, setWalletTotal] = useState(0)
  const [showDepositModal, setShowDepositModal] = useState(false)

  // ── Firma tab ─────────────────────────────────────────────────────────────────
  const [isCompany, setIsCompany] = useState(false)
  const [companyLoaded, setCompanyLoaded] = useState(false)
  const [companyFetching, setCompanyFetching] = useState(false)
  const [compForm, setCompForm] = useState<CompForm>({
    companyName: '', pib: '', phone1: '', phone2: '',
    address: '', cityId: '', workingHours: '', website: '', description: '',
  })
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const logoInputRef = useRef<HTMLInputElement>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [coverUrl, setCoverUrl] = useState<string | null>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const [compSaving, setCompSaving] = useState(false)
  const [compSuccess, setCompSuccess] = useState(false)
  const [compError, setCompError] = useState('')
  const [compFieldErrors, setCompFieldErrors] = useState<Record<string, string>>({})

  // ── Omiljeni tab ────────────────────────────────────────────────────────────
  const [favorites, setFavorites] = useState<ListingCardListing[]>([])
  const [favoritesLoaded, setFavoritesLoaded] = useState(false)
  const [favoritesFetching, setFavoritesFetching] = useState(false)

  // ── Obaveštenja tab ────────────────────────────────────────────────────────
  const [notifList, setNotifList] = useState<Notification[]>([])
  const [notifLoaded, setNotifLoaded] = useState(false)
  const [notifFetching, setNotifFetching] = useState(false)
  const [expandedNotif, setExpandedNotif] = useState<number | null>(null)

  // ── Init: auth + listings + profil + gradovi ──────────────────────────────────
  useEffect(() => {
    async function init() {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        router.push('/prijava?callbackUrl=/moj-nalog')
        return
      }

      setCurrentUser({ id: user.id, email: user.email ?? '' })

      // Listings
      const { data: listingsData } = await supabase
        .from('listings')
        .select(`
          id, title, slug, price, price_currency, price_on_request,
          status, views_count, created_at, expires_at,
          category:categories(name, slug),
          listing_images(url, is_primary)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      setListings((listingsData as unknown as UserListing[]) ?? [])

      // Profil
      const { data: profileData } = await supabase
        .from('profiles')
        .select('display_name, phone, city_id, address, avatar_url, is_company, custom_listing_limit')
        .eq('id', user.id)
        .single()

      if (profileData) {
        setProfForm({
          displayName: profileData.display_name ?? '',
          phone: profileData.phone ?? '',
          cityId: profileData.city_id ? String(profileData.city_id) : '',
          address: profileData.address ?? '',
        })
        setAvatarPreview(profileData.avatar_url ?? null)
        setIsCompany(profileData.is_company ?? false)

        if (profileData.custom_listing_limit != null) {
          setListingLimit(profileData.custom_listing_limit)
        } else {
          const { data: settingData } = await supabase
            .from('global_settings')
            .select('value')
            .eq('key', 'listings_limit_per_user')
            .single()
          setListingLimit(settingData ? Number(settingData.value) : 10)
        }
      }

      // Gradovi
      const { data: citiesData } = await supabase
        .from('cities')
        .select('id, name, is_popular')
        .eq('is_active', true)
        .order('is_popular', { ascending: false })
        .order('name')

      setCities(citiesData ?? [])
      setLoading(false)
    }

    init()
  }, [supabase, router])

  // ── Wallet: učitaj podatke kad se otvori tab ─────────────────────────────────
  useEffect(() => {
    if (activeTab !== 'wallet') return
    if (walletLoaded && walletPage === 0) return

    setWalletFetching(true)

    async function fetchWallet() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setWalletFetching(false); return }

      const from = walletPage * WALLET_PAGE_SIZE
      const to = from + WALLET_PAGE_SIZE - 1

      const txQuery = supabase
        .from('wallet_transactions')
        .select('id, amount, type, description, listing_id, listing:listings(slug, title), created_at', { count: 'exact' })
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .range(from, to)

      const walletQuery = supabase
        .from('wallets')
        .select('balance')
        .eq('user_id', user.id)
        .maybeSingle()

      const [txRes, walletRes] = await Promise.all([txQuery, walletQuery])

      setWalletBalance(walletRes.data?.balance ?? 0)
      setWalletTransactions((txRes.data as unknown as WalletTransaction[]) ?? [])
      setWalletTotal(txRes.count ?? 0)
      setWalletFetching(false)
      setWalletLoaded(true)
    }

    fetchWallet()
  }, [activeTab, walletLoaded, walletPage, supabase])

  // ── Firma: učitaj company_profiles kad se otvori tab ─────────────────────────
  useEffect(() => {
    if (activeTab !== 'firma' || companyLoaded) return

    setCompanyFetching(true)

    async function fetchCompany() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setCompanyFetching(false); return }

      const { data } = await supabase
        .from('company_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle()

      if (data) {
        setCompForm({
          companyName: data.company_name ?? '',
          pib: data.pib ?? '',
          phone1: data.phone_1 ?? '',
          phone2: data.phone_2 ?? '',
          address: data.address ?? '',
          cityId: data.city_id ? String(data.city_id) : '',
          workingHours: data.working_hours ?? '',
          website: data.website ?? '',
          description: data.description ?? '',
        })
        setLogoPreview(data.logo_url ?? null)
        setLogoUrl(data.logo_url ?? null)
        setCoverPreview(data.cover_image_url ?? null)
        setCoverUrl(data.cover_image_url ?? null)
      }

      setCompanyFetching(false)
      setCompanyLoaded(true)
    }

    fetchCompany()
  }, [activeTab, companyLoaded, supabase])

  // ── Omiljeni: učitaj favorite kad se otvori tab ────────────────────────────
  useEffect(() => {
    if (activeTab !== 'omiljeni' || favoritesLoaded) return

    setFavoritesFetching(true)

    async function fetchFavorites() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setFavoritesFetching(false); return }

      const { data } = await supabase
        .from('listing_favorites')
        .select(`
          created_at,
          listing:listings!inner(
            id, title, slug, price, price_currency, price_on_request,
            condition, promoted_until, promotion_type, created_at, status,
            category:categories(name, slug),
            city:cities(name),
            primary_image:listing_images!left(url)
          )
        `)
        .eq('user_id', user.id)
        .eq('listings.status', 'active')
        .order('created_at', { ascending: false })

      const mapped: ListingCardListing[] = (data ?? [])
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((row: any) => {
          const l = row.listing
          if (!l) return null
          const imgs = Array.isArray(l.primary_image) ? l.primary_image : l.primary_image ? [l.primary_image] : []
          return {
            id: l.id,
            title: l.title,
            slug: l.slug,
            price: l.price,
            price_currency: l.price_currency,
            price_on_request: l.price_on_request,
            condition: l.condition,
            promoted_until: l.promoted_until,
            promotion_type: l.promotion_type,
            created_at: l.created_at,
            category: l.category,
            city: l.city,
            primary_image: imgs[0] ? { url: imgs[0].url } : null,
          } as ListingCardListing
        })
        .filter(Boolean) as ListingCardListing[]

      setFavorites(mapped)
      setFavoritesFetching(false)
      setFavoritesLoaded(true)
    }

    fetchFavorites()
  }, [activeTab, favoritesLoaded, supabase])

  // ── Lazy-load: obaveštenja ──────────────────────────────────────────────────
  useEffect(() => {
    if (activeTab !== 'obavestenja' || notifLoaded) return

    setNotifFetching(true)

    async function fetchNotifications() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setNotifFetching(false); return }

      const { data } = await supabase
        .from('notifications')
        .select('id, type, title, message, link, is_read, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      setNotifList(data ?? [])
      setNotifFetching(false)
      setNotifLoaded(true)
    }

    fetchNotifications()
  }, [activeTab, notifLoaded, supabase])

  // ── Izvedene vrednosti ────────────────────────────────────────────────────────
  const filtered = listings.filter((l) => matchesFilter(l, statusFilter))
  const popularCities = cities.filter((c) => c.is_popular)
  const otherCities = cities.filter((c) => !c.is_popular)

  function getFilterCount(filter: StatusFilter): number {
    return filter === 'svi'
      ? listings.length
      : listings.filter((l) => matchesFilter(l, filter)).length
  }

  // ── Field setteri ─────────────────────────────────────────────────────────────
  function setProfField<K extends keyof ProfForm>(key: K, value: string) {
    setProfForm((p) => ({ ...p, [key]: value }))
    setProfFieldErrors((e) => { const n = { ...e }; delete n[key]; return n })
  }

  function setPwField<K extends keyof PwForm>(key: K, value: string) {
    setPwForm((p) => ({ ...p, [key]: value }))
    setPwFieldErrors((e) => { const n = { ...e }; delete n[key]; return n })
  }

  function setCompField<K extends keyof CompForm>(key: K, value: string) {
    setCompForm((p) => ({ ...p, [key]: value }))
    setCompFieldErrors((e) => { const n = { ...e }; delete n[key]; return n })
  }

  // ── Listings handleri ─────────────────────────────────────────────────────────
  function handleStatusChange(listingId: number, newStatus: string) {
    setPendingId(listingId)
    startTransition(async () => {
      const result = await updateListingStatus(listingId, newStatus)
      if (result.error) {
        alert(result.error)
      } else {
        setListings((prev) =>
          prev.map((l) => (l.id === listingId ? { ...l, status: newStatus } : l))
        )
      }
      setPendingId(null)
    })
  }

  function handleDelete(listingId: number) {
    if (!confirm('Da li ste sigurni da želite da obrišete oglas? Ova akcija je nepovratna.')) return
    setPendingId(listingId)
    startTransition(async () => {
      const result = await deleteUserListing(listingId)
      if (result?.error) {
        alert(result.error)
        setPendingId(null)
      } else {
        setListings((prev) => prev.filter((l) => l.id !== listingId))
        setPendingId(null)
      }
    })
  }

  // ── Profil handleri ───────────────────────────────────────────────────────────
  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const err = validateImageFile(file)
    if (err) { setProfError(err); return }
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
    setProfError('')
  }

  async function handleProfileSave(e: FormEvent) {
    e.preventDefault()
    setProfFieldErrors({})
    setProfError('')
    setProfSuccess(false)

    const errs: Record<string, string> = {}
    if (!profForm.displayName.trim()) errs.displayName = 'Ime i prezime je obavezno'
    if (Object.keys(errs).length > 0) { setProfFieldErrors(errs); return }

    setProfSaving(true)
    try {
      let newAvatarUrl: string | undefined = undefined

      if (avatarFile && currentUser) {
        const ext = avatarFile.name.split('.').pop() ?? 'jpg'
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(`${currentUser.id}/avatar.${ext}`, avatarFile, {
            upsert: true, contentType: avatarFile.type,
          })

        if (uploadError) {
          setProfError('Greška pri uploadu fotografije. Pokušajte ponovo.')
          return
        }

        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(uploadData.path)

        newAvatarUrl = publicUrl
        setAvatarPreview(publicUrl)
        setAvatarFile(null)
      }

      const result = await updateProfile({
        displayName: profForm.displayName.trim(),
        phone: profForm.phone.trim() || null,
        cityId: profForm.cityId ? parseInt(profForm.cityId) : null,
        address: profForm.address.trim() || null,
        ...(newAvatarUrl !== undefined && { avatarUrl: newAvatarUrl }),
      })

      if (result.error) {
        setProfError(result.error)
      } else {
        setProfSuccess(true)
        setTimeout(() => setProfSuccess(false), 3000)
      }
    } catch {
      setProfError('Došlo je do greške. Pokušajte ponovo.')
    } finally {
      setProfSaving(false)
    }
  }

  // ── Password handleri ─────────────────────────────────────────────────────────
  async function handlePasswordChange(e: FormEvent) {
    e.preventDefault()
    setPwFieldErrors({})
    setPwError('')
    setPwSuccess(false)

    const errs: Record<string, string> = {}
    if (!pwForm.old) errs.old = 'Unesite staru lozinku'
    if (!pwForm.new_) errs.new_ = 'Unesite novu lozinku'
    else if (pwForm.new_.length < 8) errs.new_ = 'Lozinka mora imati najmanje 8 karaktera'
    if (!pwForm.confirm) errs.confirm = 'Potvrdite novu lozinku'
    else if (pwForm.new_ !== pwForm.confirm) errs.confirm = 'Lozinke se ne poklapaju'

    if (Object.keys(errs).length > 0) { setPwFieldErrors(errs); return }
    if (!currentUser) return

    setPwSaving(true)
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: currentUser.email,
        password: pwForm.old,
      })

      if (signInError) {
        setPwError('Stara lozinka nije ispravna.')
        return
      }

      const { error: updateError } = await supabase.auth.updateUser({ password: pwForm.new_ })

      if (updateError) {
        setPwError('Greška pri promeni lozinke. Pokušajte ponovo.')
      } else {
        setPwSuccess(true)
        setPwForm({ old: '', new_: '', confirm: '' })
        setTimeout(() => setPwSuccess(false), 4000)
      }
    } catch {
      setPwError('Došlo je do greške. Pokušajte ponovo.')
    } finally {
      setPwSaving(false)
    }
  }

  // ── Obaveštenja handleri ─────────────────────────────────────────────────────
  async function markAllNotifRead() {
    const unreadIds = notifList.filter((n) => !n.is_read).map((n) => n.id)
    if (!unreadIds.length) return

    const { data: { user: authUser } } = await supabase.auth.getUser()
    if (!authUser) return
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .in('id', unreadIds)
      .eq('user_id', authUser.id)

    setNotifList((prev) => prev.map((n) => ({ ...n, is_read: true })))
  }

  async function deleteNotification(id: number) {
    const { data: { user: authUser } } = await supabase.auth.getUser()
    if (!authUser) return
    await supabase.from('notifications').delete().eq('id', id).eq('user_id', authUser.id)
    setNotifList((prev) => prev.filter((n) => n.id !== id))
    if (expandedNotif === id) setExpandedNotif(null)
  }

  // ── Firma handleri ────────────────────────────────────────────────────────────
  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const err = validateImageFile(file)
    if (err) { setCompError(err); return }
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
    setCompError('')
  }

  function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const err = validateImageFile(file)
    if (err) { setCompError(err); return }
    setCoverFile(file)
    setCoverPreview(URL.createObjectURL(file))
    setCompError('')
  }

  async function handleCompanySave(e: FormEvent) {
    e.preventDefault()
    setCompFieldErrors({})
    setCompError('')
    setCompSuccess(false)

    const errs: Record<string, string> = {}
    if (!compForm.companyName.trim()) errs.companyName = 'Naziv firme je obavezan'
    if (Object.keys(errs).length > 0) { setCompFieldErrors(errs); return }

    setCompSaving(true)
    try {
      let newLogoUrl = logoUrl

      if (logoFile && currentUser) {
        const ext = logoFile.name.split('.').pop() ?? 'jpg'
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(`${currentUser.id}/logo.${ext}`, logoFile, {
            upsert: true, contentType: logoFile.type,
          })

        if (uploadError) {
          setCompError('Greška pri uploadu loga. Pokušajte ponovo.')
          return
        }

        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(uploadData.path)

        newLogoUrl = publicUrl
        setLogoPreview(publicUrl)
        setLogoUrl(publicUrl)
        setLogoFile(null)
      }

      let newCoverUrl = coverUrl

      if (coverFile && currentUser) {
        const ext = coverFile.name.split('.').pop() ?? 'jpg'
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('covers')
          .upload(`${currentUser.id}/cover.${ext}`, coverFile, {
            upsert: true, contentType: coverFile.type,
          })

        if (uploadError) {
          setCompError('Greška pri uploadu cover slike. Pokušajte ponovo.')
          return
        }

        const { data: { publicUrl } } = supabase.storage
          .from('covers')
          .getPublicUrl(uploadData.path)

        newCoverUrl = publicUrl
        setCoverPreview(publicUrl)
        setCoverUrl(publicUrl)
        setCoverFile(null)
      }

      const result = await saveCompanyProfile({
        companyName: compForm.companyName.trim(),
        pib: compForm.pib.trim() || null,
        logoUrl: newLogoUrl,
        coverImageUrl: newCoverUrl,
        phone1: compForm.phone1.trim() || null,
        phone2: compForm.phone2.trim() || null,
        address: compForm.address.trim() || null,
        cityId: compForm.cityId ? parseInt(compForm.cityId) : null,
        workingHours: compForm.workingHours.trim() || null,
        website: compForm.website.trim() || null,
        description: compForm.description.trim() || null,
      })

      if (result.error) {
        setCompError(result.error)
      } else {
        setCompSuccess(true)
        setTimeout(() => setCompSuccess(false), 3000)
      }
    } catch {
      setCompError('Došlo je do greške. Pokušajte ponovo.')
    } finally {
      setCompSaving(false)
    }
  }

  // ── Status badge ──────────────────────────────────────────────────────────────
  function StatusBadge({ listing }: { listing: UserListing }) {
    const expired = isExpired(listing.expires_at)
    if (expired && listing.status === 'active') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
          Istekao
        </span>
      )
    }
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
          STATUS_STYLES[listing.status] ?? 'bg-gray-100 text-gray-600'
        }`}
      >
        {STATUS_LABELS[listing.status] ?? listing.status}
      </span>
    )
  }

  // ── City select helper ────────────────────────────────────────────────────────
  function CitySelect({
    value,
    onChange,
    error,
  }: {
    value: string
    onChange: (v: string) => void
    error?: string
  }) {
    return (
      <>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={fieldCls(!!error)}
        >
          <option value="">Odaberite grad</option>
          {popularCities.length > 0 && (
            <optgroup label="Popularni gradovi">
              {popularCities.map((c) => (
                <option key={c.id} value={String(c.id)}>{c.name}</option>
              ))}
            </optgroup>
          )}
          {otherCities.length > 0 && (
            <optgroup label="Svi gradovi">
              {otherCities.map((c) => (
                <option key={c.id} value={String(c.id)}>{c.name}</option>
              ))}
            </optgroup>
          )}
        </select>
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      </>
    )
  }

  // ── Render ────────────────────────────────────────────────────────────────────

  const cityName = profForm.cityId
    ? cities.find((c) => String(c.id) === profForm.cityId)?.name ?? ''
    : ''

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-[#1A1A1A] mb-6">Moj nalog</h1>

      {/* ── Profil kartica ── */}
      {!loading && currentUser && (
        <div className="bg-white rounded-xl border border-[#EBEBEB] p-6 mb-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-[#1A1A1A]">
                {profForm.displayName || currentUser.email}
              </h2>
              <span className="inline-block mt-1.5 px-3 py-1 bg-[#F0F0F0] text-[#555] text-xs font-medium rounded-full">
                {isCompany ? 'Firma' : 'Fizičko lice'}
              </span>
            </div>
            <button
              onClick={() => setActiveTab('profil')}
              className="flex items-center gap-1.5 text-sm text-[#717171] hover:text-[#1A1A1A] transition-colors"
            >
              <Pencil size={14} />
              Uredi
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-3">
            <div>
              <p className="text-xs font-semibold text-[#1A1A1A] mb-0.5">Ime i prezime</p>
              <p className="text-sm text-[#1A1A1A]">{profForm.displayName || '—'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#1A1A1A] mb-0.5">Telefon</p>
              <p className="text-sm text-[#1A1A1A]">{profForm.phone || '—'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#1A1A1A] mb-0.5">Email</p>
              <p className="text-sm text-[#1A1A1A]">{currentUser.email}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#1A1A1A] mb-0.5">Adresa</p>
              <p className="text-sm text-[#1A1A1A]">{profForm.address || '—'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#1A1A1A] mb-0.5">Grad</p>
              <p className="text-sm text-[#1A1A1A]">{cityName || '—'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#1A1A1A] mb-0.5">Tip naloga</p>
              <p className="text-sm text-[#1A1A1A]">{isCompany ? 'Firma' : 'Fizičko lice'}</p>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab navigacija ── */}
      <div className="border-b border-[#EBEBEB] mb-6">
        <nav className="-mb-px flex overflow-x-auto">
          {TABS.filter(({ key }) => key !== 'firma' || isCompany).map(({ key, label, Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 whitespace-nowrap mr-8 py-4 text-[15px] font-medium border-b-2 transition-colors ${
                activeTab === key
                  ? 'border-[#E86517] text-[#E86517]'
                  : 'border-transparent text-[#717171] hover:text-[#1A1A1A]'
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* ════ Tab: Moji oglasi ════ */}
      {activeTab === 'oglasi' && (
        <div>
          {/* Status filter */}
          <div className="flex flex-wrap gap-2 mb-5">
            {STATUS_FILTERS.map(({ key, label }) => {
              const count = getFilterCount(key)
              return (
                <button
                  key={key}
                  onClick={() => setStatusFilter(key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    statusFilter === key
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {label}
                  {!loading && (
                    <span
                      className={`text-xs ${
                        statusFilter === key ? 'text-white/75' : 'text-gray-400'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Iskorišćenost oglasa */}
          {!loading && listingLimit != null && (
            <div className="bg-[#FFF5F0] rounded-lg p-4 mb-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-[#1A1A1A]">Iskorišćenost oglasa</p>
                <p className="text-sm font-bold text-[#E86517]">{listings.length} / {listingLimit}</p>
              </div>
              <div className="w-full h-1.5 bg-[#EBEBEB] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#E86517] rounded-full transition-all"
                  style={{ width: `${Math.min((listings.length / listingLimit) * 100, 100)}%` }}
                />
              </div>
              <p className="text-xs text-[#717171] mt-1.5">
                Možete postaviti još {Math.max(listingLimit - listings.length, 0)} oglasa.{' '}
                <span className="inline-block px-2 py-0.5 bg-[#E8E8E8] text-[#555] rounded-full text-[11px] font-medium">
                  Individualan limit
                </span>
              </p>
            </div>
          )}

          {/* Loading */}
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 size={32} className="animate-spin text-gray-400" />
            </div>

          /* Prazno stanje */
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 bg-gray-50 rounded-xl border border-dashed border-gray-300">
              <ListFilter size={40} className="text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium mb-1">
                {statusFilter === 'svi' ? 'Nemate postavljenih oglasa' : 'Nema oglasa u ovoj kategoriji'}
              </p>
              {statusFilter === 'svi' && (
                <Link
                  href="/postavi-oglas"
                  className="mt-4 px-4 py-2 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primary-dark transition-colors"
                >
                  Postavi oglas
                </Link>
              )}
            </div>

          /* Tabela / kartice */
          ) : (
            <div className="bg-white border border-[#EBEBEB] rounded-xl overflow-hidden">

              {/* ── Desktop tabela ── */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200 text-left">
                      <th className="px-4 py-3 font-semibold text-gray-600">Oglas</th>
                      <th className="px-4 py-3 font-semibold text-gray-600">
                        <span className="flex items-center gap-1">
                          <Tag size={13} /> Kategorija
                        </span>
                      </th>
                      <th className="px-4 py-3 font-semibold text-gray-600">Cena</th>
                      <th className="px-4 py-3 font-semibold text-gray-600">Status</th>
                      <th className="px-4 py-3 font-semibold text-gray-600">
                        <span className="flex items-center gap-1">
                          <Eye size={13} /> Pregledi
                        </span>
                      </th>
                      <th className="px-4 py-3 font-semibold text-gray-600">
                        <span className="flex items-center gap-1">
                          <Calendar size={13} /> Datum
                        </span>
                      </th>
                      <th className="px-4 py-3 font-semibold text-gray-600 text-right">Akcije</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filtered.map((listing) => {
                      const img = getPrimaryImage(listing.listing_images)
                      const isPending = pendingId === listing.id
                      return (
                        <tr
                          key={listing.id}
                          className={`hover:bg-gray-50 transition-colors ${isPending ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                          {/* Oglas: slika + naziv */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3 max-w-[280px]">
                              <div className="w-14 h-10 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                                {img ? (
                                  <Image
                                    src={img}
                                    alt={listing.title}
                                    width={56}
                                    height={40}
                                    className="object-cover w-full h-full"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <ImageIcon size={18} className="text-gray-300" />
                                  </div>
                                )}
                              </div>
                              <Link
                                href={`/oglas/${listing.slug}`}
                                className="font-medium text-dark hover:text-primary transition-colors line-clamp-2 leading-snug"
                              >
                                {listing.title}
                              </Link>
                            </div>
                          </td>

                          {/* Kategorija */}
                          <td className="px-4 py-3 text-gray-500">
                            {listing.category?.name ?? '—'}
                          </td>

                          {/* Cena */}
                          <td className="px-4 py-3 font-semibold text-dark whitespace-nowrap">
                            {listing.price_on_request
                              ? 'Po dogovoru'
                              : formatPrice(listing.price, listing.price_currency)}
                          </td>

                          {/* Status */}
                          <td className="px-4 py-3">
                            <StatusBadge listing={listing} />
                          </td>

                          {/* Pregledi */}
                          <td className="px-4 py-3 text-gray-500">
                            {listing.views_count.toLocaleString('sr-RS')}
                          </td>

                          {/* Datum */}
                          <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                            {formatDate(listing.created_at)}
                          </td>

                          {/* Akcije */}
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <Link
                                href={`/uredi-oglas/${listing.id}`}
                                className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center hover:bg-blue-600 transition-colors"
                                title="Uredi oglas"
                              >
                                <Pencil size={14} />
                              </Link>

                              <Link
                                href={`/wallet?oglas=${listing.id}`}
                                className="w-8 h-8 rounded-full bg-[#E86517] text-white flex items-center justify-center hover:bg-[#C4530E] transition-colors"
                                title="Promoviši oglas"
                              >
                                <Zap size={14} />
                              </Link>

                              {listing.status === 'active' ? (
                                <button
                                  onClick={() => handleStatusChange(listing.id, 'inactive')}
                                  disabled={isPending}
                                  className="w-8 h-8 rounded-full bg-yellow-500 text-white flex items-center justify-center hover:bg-yellow-600 transition-colors disabled:opacity-50"
                                  title="Pauziraj"
                                >
                                  <Pause size={14} />
                                </button>
                              ) : listing.status === 'inactive' ? (
                                <button
                                  onClick={() => handleStatusChange(listing.id, 'active')}
                                  disabled={isPending}
                                  className="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center hover:bg-green-600 transition-colors disabled:opacity-50"
                                  title="Aktiviraj"
                                >
                                  <Play size={14} />
                                </button>
                              ) : null}

                              <button
                                onClick={() => handleDelete(listing.id)}
                                disabled={isPending}
                                className="w-8 h-8 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors disabled:opacity-50"
                                title="Obriši oglas"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* ── Mobile kartice ── */}
              <div className="md:hidden divide-y divide-gray-100">
                {filtered.map((listing) => {
                  const img = getPrimaryImage(listing.listing_images)
                  const isPending = pendingId === listing.id
                  return (
                    <div
                      key={listing.id}
                      className={`p-4 ${isPending ? 'opacity-50 pointer-events-none' : ''}`}
                    >
                      {/* Akcione ikonice */}
                      <div className="flex items-center gap-1.5 mb-2">
                        <Link
                          href={`/uredi-oglas/${listing.id}`}
                          className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center hover:bg-blue-600 transition-colors"
                          title="Uredi"
                        >
                          <Pencil size={14} />
                        </Link>
                        <Link
                          href={`/wallet?oglas=${listing.id}`}
                          className="w-8 h-8 rounded-full bg-[#E86517] text-white flex items-center justify-center hover:bg-[#C4530E] transition-colors"
                          title="Promoviši"
                        >
                          <Zap size={14} />
                        </Link>
                        {listing.status === 'active' ? (
                          <button
                            onClick={() => handleStatusChange(listing.id, 'inactive')}
                            className="w-8 h-8 rounded-full bg-yellow-500 text-white flex items-center justify-center hover:bg-yellow-600 transition-colors"
                            title="Pauziraj"
                          >
                            <Pause size={14} />
                          </button>
                        ) : listing.status === 'inactive' ? (
                          <button
                            onClick={() => handleStatusChange(listing.id, 'active')}
                            className="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center hover:bg-green-600 transition-colors"
                            title="Aktiviraj"
                          >
                            <Play size={14} />
                          </button>
                        ) : null}
                        <button
                          onClick={() => handleDelete(listing.id)}
                          disabled={isPending}
                          className="w-8 h-8 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors disabled:opacity-50"
                          title="Obriši"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      {/* Slika + naziv */}
                      <div className="flex gap-3 mb-3">
                        <div className="w-16 h-12 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                          {img ? (
                            <Image
                              src={img}
                              alt={listing.title}
                              width={64}
                              height={48}
                              className="object-cover w-full h-full"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ImageIcon size={20} className="text-gray-300" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/oglas/${listing.slug}`}
                            className="font-medium text-[#1A1A1A] hover:text-[#E86517] transition-colors line-clamp-2 text-sm leading-snug block"
                          >
                            {listing.title}
                          </Link>
                          <p className="text-xs text-[#717171] mt-0.5">
                            {listing.category?.name ?? '—'}
                          </p>
                        </div>
                      </div>

                      {/* Cena + status + meta */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#1A1A1A] text-sm">
                            {listing.price_on_request
                              ? 'Po dogovoru'
                              : formatPrice(listing.price, listing.price_currency)}
                          </p>
                          <p className="text-xs text-[#717171] mt-0.5 flex items-center gap-2">
                            <span className="flex items-center gap-0.5">
                              <Eye size={11} /> {listing.views_count}
                            </span>
                            <span className="flex items-center gap-0.5">
                              <Calendar size={11} /> {formatDate(listing.created_at)}
                            </span>
                          </p>
                        </div>
                        <StatusBadge listing={listing} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ════ Tab: Profil ════ */}
      {activeTab === 'profil' && (
        <div className="max-w-2xl space-y-6">

          {/* ── Lični podaci ── */}
          <div className="bg-white rounded-xl border border-[#EBEBEB] p-6">
            <h2 className="text-base font-semibold text-dark mb-5">Lični podaci</h2>

            <form onSubmit={handleProfileSave} noValidate>
              {/* Avatar */}
              <div className="flex items-center gap-5 mb-6 pb-6 border-b border-gray-100">
                <div className="relative flex-shrink-0">
                  <div className="w-20 h-20 rounded-full overflow-hidden bg-gray-100 border-2 border-gray-200">
                    {avatarPreview ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={avatarPreview}
                        alt="Profilna fotografija"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <User size={32} className="text-gray-400" />
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="absolute -bottom-0.5 -right-0.5 w-7 h-7 bg-primary rounded-full flex items-center justify-center shadow-sm hover:bg-primary-dark transition-colors"
                    title="Promeni fotografiju"
                  >
                    <Camera size={13} className="text-white" />
                  </button>
                </div>

                <div>
                  <p className="text-sm font-medium text-dark">Profilna fotografija</p>
                  <p className="text-xs text-gray-500 mt-0.5">JPG, PNG ili WebP. Maks 2MB.</p>
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="mt-2 text-xs text-primary hover:underline font-medium"
                  >
                    Promeni fotografiju
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleAvatarChange}
                  />
                </div>
              </div>

              {/* Forma */}
              <div className="space-y-4">
                {/* Ime i prezime */}
                <div>
                  <label className="block text-sm font-medium text-dark mb-1">
                    Ime i prezime <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={profForm.displayName}
                    onChange={(e) => setProfField('displayName', e.target.value)}
                    className={fieldCls(!!profFieldErrors.displayName)}
                    placeholder="Marko Petrović"
                    autoComplete="name"
                  />
                  {profFieldErrors.displayName && (
                    <p className="text-xs text-red-500 mt-1">{profFieldErrors.displayName}</p>
                  )}
                </div>

                {/* Telefon */}
                <div>
                  <label className="block text-sm font-medium text-dark mb-1">
                    Telefon{' '}
                    <span className="text-gray-400 font-normal">(opciono)</span>
                  </label>
                  <input
                    type="tel"
                    value={profForm.phone}
                    onChange={(e) => setProfField('phone', e.target.value)}
                    className={fieldCls(false)}
                    placeholder="+381 60 123 4567"
                    autoComplete="tel"
                  />
                </div>

                {/* Grad */}
                <div>
                  <label className="block text-sm font-medium text-dark mb-1">
                    Grad{' '}
                    <span className="text-gray-400 font-normal">(opciono)</span>
                  </label>
                  <CitySelect
                    value={profForm.cityId}
                    onChange={(v) => setProfField('cityId', v)}
                    error={profFieldErrors.cityId}
                  />
                </div>

                {/* Adresa */}
                <div>
                  <label className="block text-sm font-medium text-dark mb-1">
                    Adresa{' '}
                    <span className="text-gray-400 font-normal">(opciono)</span>
                  </label>
                  <input
                    type="text"
                    value={profForm.address}
                    onChange={(e) => setProfField('address', e.target.value)}
                    className={fieldCls(false)}
                    placeholder="Ulica i broj"
                    autoComplete="street-address"
                  />
                </div>
              </div>

              {/* Feedback + dugme */}
              <div className="mt-6 flex items-center gap-4">
                <button
                  type="submit"
                  disabled={profSaving}
                  className="px-5 py-2.5 bg-primary hover:bg-primary-dark disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
                >
                  {profSaving && <Loader2 size={15} className="animate-spin" />}
                  {profSaving ? 'Čuvanje...' : 'Sačuvaj izmene'}
                </button>

                {profSuccess && (
                  <span className="flex items-center gap-1.5 text-sm text-green-600 font-medium">
                    <CheckCircle size={16} />
                    Sačuvano!
                  </span>
                )}
                {profError && (
                  <span className="text-sm text-red-600">{profError}</span>
                )}
              </div>
            </form>
          </div>

          {/* ── Promena lozinke ── */}
          <div className="bg-white rounded-xl border border-[#EBEBEB] p-6">
            <h2 className="text-base font-semibold text-dark mb-5">Promena lozinke</h2>

            <form onSubmit={handlePasswordChange} noValidate>
              <div className="space-y-4">
                {/* Stara lozinka */}
                <div>
                  <label className="block text-sm font-medium text-dark mb-1">
                    Trenutna lozinka <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showOldPw ? 'text' : 'password'}
                      value={pwForm.old}
                      onChange={(e) => setPwField('old', e.target.value)}
                      className={`${fieldCls(!!pwFieldErrors.old)} pr-10`}
                      placeholder="••••••••"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowOldPw((s) => !s)}
                      className="absolute inset-y-0 right-0 px-3 text-gray-400 hover:text-gray-600 transition-colors"
                      tabIndex={-1}
                    >
                      {showOldPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {pwFieldErrors.old && (
                    <p className="text-xs text-red-500 mt-1">{pwFieldErrors.old}</p>
                  )}
                </div>

                {/* Nova lozinka */}
                <div>
                  <label className="block text-sm font-medium text-dark mb-1">
                    Nova lozinka <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      value={pwForm.new_}
                      onChange={(e) => setPwField('new_', e.target.value)}
                      className={`${fieldCls(!!pwFieldErrors.new_)} pr-10`}
                      placeholder="Najmanje 8 karaktera"
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((s) => !s)}
                      className="absolute inset-y-0 right-0 px-3 text-gray-400 hover:text-gray-600 transition-colors"
                      tabIndex={-1}
                    >
                      {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {pwFieldErrors.new_ && (
                    <p className="text-xs text-red-500 mt-1">{pwFieldErrors.new_}</p>
                  )}
                </div>

                {/* Potvrda lozinke */}
                <div>
                  <label className="block text-sm font-medium text-dark mb-1">
                    Potvrda nove lozinke <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      value={pwForm.confirm}
                      onChange={(e) => setPwField('confirm', e.target.value)}
                      className={`${fieldCls(!!pwFieldErrors.confirm)} pr-10`}
                      placeholder="Ponovite novu lozinku"
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((s) => !s)}
                      className="absolute inset-y-0 right-0 px-3 text-gray-400 hover:text-gray-600 transition-colors"
                      tabIndex={-1}
                    >
                      {showConfirmPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {pwFieldErrors.confirm && (
                    <p className="text-xs text-red-500 mt-1">{pwFieldErrors.confirm}</p>
                  )}
                </div>
              </div>

              {/* Feedback + dugme */}
              <div className="mt-6 flex items-center gap-4">
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="px-5 py-2.5 bg-dark hover:bg-dark/85 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
                >
                  {pwSaving && <Loader2 size={15} className="animate-spin" />}
                  {pwSaving ? 'Promena...' : 'Promeni lozinku'}
                </button>

                {pwSuccess && (
                  <span className="flex items-center gap-1.5 text-sm text-green-600 font-medium">
                    <CheckCircle size={16} />
                    Lozinka promenjena!
                  </span>
                )}
                {pwError && (
                  <span className="text-sm text-red-600">{pwError}</span>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ════ Tab: Firma ════ */}
      {activeTab === 'firma' && (
        <div className="max-w-2xl">
          {companyFetching ? (
            <div className="flex justify-center py-20">
              <Loader2 size={32} className="animate-spin text-gray-400" />
            </div>
          ) : (
            <form onSubmit={handleCompanySave} noValidate className="space-y-6">

              {/* ── Podaci firme ── */}
                <div className="bg-white rounded-xl border border-[#EBEBEB] p-6 space-y-4">
                  <h2 className="text-base font-semibold text-dark">Podaci firme</h2>

                  {/* Naziv firme */}
                  <div>
                    <label className="block text-sm font-medium text-dark mb-1">
                      Naziv firme <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={compForm.companyName}
                      onChange={(e) => setCompField('companyName', e.target.value)}
                      className={fieldCls(!!compFieldErrors.companyName)}
                      placeholder="Moto d.o.o."
                      autoComplete="organization"
                    />
                    {compFieldErrors.companyName && (
                      <p className="text-xs text-red-500 mt-1">{compFieldErrors.companyName}</p>
                    )}
                  </div>

                  {/* PIB */}
                  <div>
                    <label className="block text-sm font-medium text-dark mb-1">
                      PIB{' '}
                      <span className="text-gray-400 font-normal">(opciono)</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={compForm.pib}
                      onChange={(e) =>
                        setCompField('pib', e.target.value.replace(/\D/g, '').slice(0, 9))
                      }
                      className={fieldCls(false)}
                      placeholder="123456789"
                      maxLength={9}
                    />
                  </div>

                  {/* Logo */}
                  <div>
                    <label className="block text-sm font-medium text-dark mb-2">
                      Logo firme{' '}
                      <span className="text-gray-400 font-normal">(opciono)</span>
                    </label>
                    <div
                      onClick={() => logoInputRef.current?.click()}
                      className="flex items-center gap-4 p-4 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-primary/40 hover:bg-gray-50 transition-colors"
                    >
                      {logoPreview ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={logoPreview}
                          alt="Logo"
                          className="w-14 h-14 object-contain rounded-lg border border-gray-200 bg-white flex-shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50 flex-shrink-0">
                          <Upload size={20} className="text-gray-400" />
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-medium text-dark">
                          {logoPreview ? 'Promeni logo' : 'Dodajte logo firme'}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          JPG, PNG ili WebP. Maks 2MB.
                        </p>
                      </div>
                    </div>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handleLogoChange}
                    />
                  </div>

                  {/* Cover slika */}
                  <div>
                    <label className="block text-sm font-medium text-dark mb-2">
                      Cover slika{' '}
                      <span className="text-gray-400 font-normal">(opciono)</span>
                    </label>
                    <div
                      onClick={() => coverInputRef.current?.click()}
                      className="relative border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-primary/40 hover:bg-gray-50 transition-colors overflow-hidden"
                    >
                      {coverPreview ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={coverPreview}
                            alt="Cover"
                            className="w-full h-32 object-cover"
                          />
                          <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                            <span className="text-white text-sm font-medium">Promeni cover</span>
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-8">
                          <Upload size={24} className="text-gray-400 mb-2" />
                          <p className="text-sm font-medium text-dark">Dodajte cover sliku</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Preporučena veličina: 1280×200px. JPG, PNG ili WebP. Maks 2MB.
                          </p>
                        </div>
                      )}
                    </div>
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handleCoverChange}
                    />
                  </div>

                  {/* Telefoni */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-dark mb-1">
                        Telefon 1{' '}
                        <span className="text-gray-400 font-normal">(opciono)</span>
                      </label>
                      <input
                        type="tel"
                        value={compForm.phone1}
                        onChange={(e) => setCompField('phone1', e.target.value)}
                        className={fieldCls(false)}
                        placeholder="+381 11 123 4567"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-dark mb-1">
                        Telefon 2{' '}
                        <span className="text-gray-400 font-normal">(opciono)</span>
                      </label>
                      <input
                        type="tel"
                        value={compForm.phone2}
                        onChange={(e) => setCompField('phone2', e.target.value)}
                        className={fieldCls(false)}
                        placeholder="+381 60 123 4567"
                      />
                    </div>
                  </div>

                  {/* Adresa */}
                  <div>
                    <label className="block text-sm font-medium text-dark mb-1">
                      Adresa{' '}
                      <span className="text-gray-400 font-normal">(opciono)</span>
                    </label>
                    <input
                      type="text"
                      value={compForm.address}
                      onChange={(e) => setCompField('address', e.target.value)}
                      className={fieldCls(false)}
                      placeholder="Ulica i broj"
                      autoComplete="street-address"
                    />
                  </div>

                  {/* Grad */}
                  <div>
                    <label className="block text-sm font-medium text-dark mb-1">
                      Grad{' '}
                      <span className="text-gray-400 font-normal">(opciono)</span>
                    </label>
                    <CitySelect
                      value={compForm.cityId}
                      onChange={(v) => setCompField('cityId', v)}
                      error={compFieldErrors.cityId}
                    />
                  </div>

                  {/* Radno vreme */}
                  <div>
                    <label className="block text-sm font-medium text-dark mb-1">
                      Radno vreme{' '}
                      <span className="text-gray-400 font-normal">(opciono)</span>
                    </label>
                    <input
                      type="text"
                      value={compForm.workingHours}
                      onChange={(e) => setCompField('workingHours', e.target.value)}
                      className={fieldCls(false)}
                      placeholder="Pon–Pet 09:00–17:00"
                    />
                  </div>

                  {/* Website */}
                  <div>
                    <label className="block text-sm font-medium text-dark mb-1">
                      Website{' '}
                      <span className="text-gray-400 font-normal">(opciono)</span>
                    </label>
                    <input
                      type="url"
                      value={compForm.website}
                      onChange={(e) => setCompField('website', e.target.value)}
                      className={fieldCls(false)}
                      placeholder="https://www.firma.rs"
                    />
                  </div>

                  {/* Opis */}
                  <div>
                    <label className="block text-sm font-medium text-dark mb-1">
                      Opis firme{' '}
                      <span className="text-gray-400 font-normal">(opciono)</span>
                    </label>
                    <textarea
                      value={compForm.description}
                      onChange={(e) => setCompField('description', e.target.value)}
                      rows={4}
                      className={`${fieldCls(false)} resize-none`}
                      placeholder="Kratki opis vaše firme..."
                    />
                  </div>
                </div>

              {/* ── Feedback + dugme ── */}
              <div className="flex items-center gap-4">
                <button
                  type="submit"
                  disabled={compSaving}
                  className="px-5 py-2.5 bg-primary hover:bg-primary-dark disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
                >
                  {compSaving && <Loader2 size={15} className="animate-spin" />}
                  {compSaving ? 'Čuvanje...' : 'Sačuvaj'}
                </button>

                {compSuccess && (
                  <span className="flex items-center gap-1.5 text-sm text-green-600 font-medium">
                    <CheckCircle size={16} />
                    Sačuvano!
                  </span>
                )}
                {compError && (
                  <span className="text-sm text-red-600">{compError}</span>
                )}
              </div>
            </form>
          )}
        </div>
      )}

      {/* ════ Tab: Wallet ════ */}
      {activeTab === 'wallet' && (
        <div className="max-w-3xl space-y-6">
          {walletFetching && !walletLoaded ? (
            <div className="flex justify-center py-20">
              <Loader2 size={32} className="animate-spin text-gray-400" />
            </div>
          ) : walletBalance === 0 && walletTotal === 0 ? (
            /* ── Prazno stanje: balans 0 i nema transakcija ── */
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-8 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center mx-auto">
                <Wallet size={24} className="text-blue-600" />
              </div>
              <p className="text-dark font-semibold">Krediti se koriste za promociju oglasa.</p>
              <p className="text-sm text-gray-600">
                Za dopunu kontaktirajte nas na{' '}
                <a href="mailto:podrska@motooglasi.rs" className="text-primary font-medium hover:underline">
                  podrska@motooglasi.rs
                </a>
              </p>
            </div>
          ) : (
            <>
              {/* ── Stanje kredita ── */}
              <div className="bg-white rounded-xl border border-[#EBEBEB] p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Stanje kredita</p>
                    <p className="text-3xl font-bold text-dark">
                      {walletBalance !== null
                        ? new Intl.NumberFormat('sr-RS', {
                            style: 'currency',
                            currency: 'RSD',
                            minimumFractionDigits: 0,
                          }).format(walletBalance)
                        : '—'}
                    </p>
                  </div>
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Wallet size={24} className="text-primary" />
                  </div>
                </div>

                <div className="mt-5 pt-5 border-t border-gray-100 flex items-center gap-3 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowDepositModal(true)}
                    className="px-4 py-2 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primary-dark transition-colors"
                  >
                    Dopuni kredit
                  </button>
                  <Link
                    href="/wallet"
                    className="flex items-center gap-1.5 text-sm text-primary hover:underline font-medium"
                  >
                    <Zap size={14} /> Paketi promocija
                  </Link>
                </div>
              </div>

              {/* ── Dopuni kredit modal ── */}
              {showDepositModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setShowDepositModal(false)}>
                  <div className="bg-white rounded-xl shadow-xl max-w-sm w-full mx-4 p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-dark">Dopuna kredita</h3>
                      <button type="button" onClick={() => setShowDepositModal(false)} className="text-gray-400 hover:text-gray-600">
                        <XIcon size={20} />
                      </button>
                    </div>
                    <p className="text-sm text-gray-600">
                      Za dopunu kredita kontaktirajte nas na{' '}
                      <a href="mailto:podrska@motooglasi.rs" className="text-primary font-medium hover:underline">
                        podrska@motooglasi.rs
                      </a>{' '}
                      ili putem chat-a.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowDepositModal(false)}
                      className="w-full px-4 py-2 bg-gray-100 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      Zatvori
                    </button>
                  </div>
                </div>
              )}

              {/* ── Istorija transakcija ── */}
              <div className="bg-white rounded-xl border border-[#EBEBEB] overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                  <h2 className="text-base font-semibold text-dark">Istorija transakcija</h2>
                </div>

                {walletTransactions.length === 0 && walletPage === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <p className="text-gray-500 text-sm">Još uvek nemate transakcija</p>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200 text-left">
                            <th className="px-6 py-3 font-semibold text-gray-600">Datum</th>
                            <th className="px-4 py-3 font-semibold text-gray-600">Opis</th>
                            <th className="px-4 py-3 font-semibold text-gray-600">Oglas</th>
                            <th className="px-4 py-3 font-semibold text-gray-600 text-right">Iznos</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {walletTransactions.map((tx) => (
                            <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-6 py-3 text-gray-500 whitespace-nowrap">
                                {formatDate(tx.created_at)}
                              </td>
                              <td className="px-4 py-3 text-dark">
                                {tx.description ?? TX_TYPE_LABELS[tx.type] ?? tx.type}
                              </td>
                              <td className="px-4 py-3">
                                {tx.listing ? (
                                  <Link
                                    href={`/oglas/${tx.listing.slug}`}
                                    className="text-primary hover:underline text-xs font-medium flex items-center gap-1"
                                  >
                                    <ExternalLink size={12} />
                                    <span className="max-w-[150px] truncate">{tx.listing.title}</span>
                                  </Link>
                                ) : (
                                  <span className="text-gray-400">—</span>
                                )}
                              </td>
                              <td className={`px-4 py-3 text-right font-semibold whitespace-nowrap ${
                                tx.type === 'promotion_purchase' ? 'text-red-600' : 'text-green-600'
                              }`}>
                                {tx.type === 'promotion_purchase' ? '' : '+'}
                                {new Intl.NumberFormat('sr-RS', {
                                  style: 'currency',
                                  currency: 'RSD',
                                  minimumFractionDigits: 0,
                                }).format(tx.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* ── Paginacija ── */}
                    {walletTotal > WALLET_PAGE_SIZE && (
                      <div className="flex items-center justify-between px-6 py-3 border-t border-gray-100">
                        <p className="text-xs text-gray-500">
                          {walletPage * WALLET_PAGE_SIZE + 1}–{Math.min((walletPage + 1) * WALLET_PAGE_SIZE, walletTotal)} od {walletTotal}
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={walletPage === 0}
                            onClick={() => { setWalletPage((p) => p - 1); setWalletLoaded(false) }}
                            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            Prethodna
                          </button>
                          <button
                            type="button"
                            disabled={(walletPage + 1) * WALLET_PAGE_SIZE >= walletTotal}
                            onClick={() => { setWalletPage((p) => p + 1); setWalletLoaded(false) }}
                            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            Sledeća
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {walletFetching && walletLoaded && (
                <div className="flex justify-center py-4">
                  <Loader2 size={20} className="animate-spin text-gray-400" />
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ════ Tab: Omiljeni oglasi ════ */}
      {activeTab === 'omiljeni' && (
        <div>
          {favoritesFetching ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 size={28} className="animate-spin text-primary" />
            </div>
          ) : favorites.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                <Heart size={28} className="text-gray-400" />
              </div>
              <h2 className="text-lg font-semibold text-dark mb-2">
                Još nisi sačuvao nijedan oglas.
              </h2>
              <p className="text-gray-500 text-sm">
                Klikni na srce na oglasu da ga sačuvaš.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {favorites.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ════ Tab: Obaveštenja ════ */}
      {activeTab === 'obavestenja' && (
        <div>
          {notifFetching ? (
            <div className="flex justify-center py-16">
              <Loader2 className="animate-spin text-primary" size={28} />
            </div>
          ) : notifList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                <Bell size={28} className="text-gray-400" />
              </div>
              <h2 className="text-lg font-semibold text-dark mb-2">Obaveštenja</h2>
              <p className="text-gray-500 text-sm">Nemate obaveštenja</p>
            </div>
          ) : (
            <>
              {/* Dugme označi sve kao pročitano */}
              {notifList.some((n) => !n.is_read) && (
                <div className="flex justify-end mb-4">
                  <button
                    onClick={markAllNotifRead}
                    className="text-sm font-medium text-[#E86517] hover:text-[#C4530E] transition-colors"
                  >
                    Označi sve kao pročitano
                  </button>
                </div>
              )}

              <div className="flex flex-col gap-2">
                {notifList.map((n) => {
                  const isExpanded = expandedNotif === n.id
                  return (
                    <div
                      key={n.id}
                      className="border border-[#EBEBEB] rounded-lg bg-white overflow-hidden"
                    >
                      {/* Kolaps header */}
                      <button
                        onClick={() => setExpandedNotif(isExpanded ? null : n.id)}
                        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-[#F7F7F7] transition-colors"
                      >
                        {/* Nepročitano indikator */}
                        <div className="flex-shrink-0 w-2.5 h-2.5 rounded-full" style={{ backgroundColor: n.is_read ? 'transparent' : '#3B82F6' }} />

                        {/* Ikona tipa */}
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                          <Bell size={14} className="text-gray-500" />
                        </div>

                        {/* Naslov + datum */}
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm truncate ${n.is_read ? 'text-gray-600' : 'font-semibold text-[#1A1A1A]'}`}>
                            {n.title}
                          </p>
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            {new Date(n.created_at).toLocaleDateString('sr-Latn-RS', {
                              day: 'numeric', month: 'long', year: 'numeric',
                              hour: '2-digit', minute: '2-digit',
                            })}
                          </p>
                        </div>

                        {/* Delete + chevron */}
                        <div className="flex items-center gap-1">
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => { e.stopPropagation(); deleteNotification(n.id) }}
                            onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); deleteNotification(n.id) } }}
                            className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                            aria-label="Obriši obaveštenje"
                          >
                            <XIcon size={14} />
                          </span>
                          <ChevronDownIcon
                            size={16}
                            className={`text-gray-400 transition-transform duration-150 ${isExpanded ? 'rotate-180' : ''}`}
                          />
                        </div>
                      </button>

                      {/* Expanded content */}
                      {isExpanded && (
                        <div className="px-4 pb-4 pt-1 border-t border-[#EBEBEB]">
                          {n.message && (
                            <p className="text-sm text-gray-600 whitespace-pre-line">{n.message}</p>
                          )}
                          {n.link && (
                            <Link
                              href={n.link}
                              className="inline-flex items-center gap-1.5 mt-3 px-4 py-2 text-sm font-medium rounded-lg bg-[#E86517] hover:bg-[#C4530E] text-white transition-colors"
                            >
                              <ExternalLink size={14} />
                              Pogledaj
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      )}
    </main>
  )
}
