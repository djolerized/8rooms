'use client'

import { useState, useEffect, useRef, Fragment } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  Upload,
  X,
  Star,
  ImageIcon,
  Loader2,
  CheckCircle,
  Check,
  Info,
} from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'
import MotoForm from '@/components/postavi-oglas/MotoForm'
import EVForm from '@/components/postavi-oglas/EVForm'
import KvadForm from '@/components/postavi-oglas/KvadForm'
import SkuteriForm from '@/components/postavi-oglas/SkuteriForm'
import {
  KacigaForm,
  OdecaForm,
  ObucaForm,
  GumaForm,
  DeloviForm,
  OpremaForm,
} from '@/components/postavi-oglas/CategoryForms'
import { notifyAdminNewListing } from '@/app/actions/email'
import SuggestedPrice from '@/components/listings/SuggestedPrice'
import { CategoryIcon } from '@/lib/category-icons'
import { isValidYouTubeUrl } from '@/lib/youtube'

// ─── Statički podaci ───────────────────────────────────────────────────────────

const CATEGORIES = [
  { id: 1,  name: 'Motocikli',          slug: 'motocikli' },
  { id: 10, name: 'Skuteri',            slug: 'skuteri' },
  { id: 9,  name: 'Kvadovi',            slug: 'kvadovi' },
  { id: 2,  name: 'Električna vozila',  slug: 'elektricna-vozila' },
  { id: 3,  name: 'Kacige',             slug: 'kacige' },
  { id: 4,  name: 'Odeća',              slug: 'odeca' },
  { id: 5,  name: 'Obuća',              slug: 'obuca' },
  { id: 6,  name: 'Gume',               slug: 'gume' },
  { id: 7,  name: 'Delovi',             slug: 'delovi' },
  { id: 8,  name: 'Oprema',             slug: 'oprema' },
] as const

const EUR_ONLY = new Set(['motocikli', 'skuteri', 'elektricna-vozila', 'kvadovi'])

const CONDITIONS: { value: Condition; label: string }[] = [
  { value: 'novo',              label: 'Novo' },
  { value: 'polovno_garancija', label: 'Polovno sa garancijom' },
  { value: 'polovno',           label: 'Polovno' },
]

const STEPS = [
  { label: 'Kategorija', desc: 'Tip oglasa' },
  { label: 'Detalji', desc: 'Specifikacije i cena' },
  { label: 'Osnovno', desc: 'Lokacija i opis' },
  { label: 'Slike', desc: 'Fotografije' },
  { label: 'Pregled', desc: 'Potvrda i objava' },
]

const MAX_IMAGES    = 12
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 MB

// ─── Tipovi ───────────────────────────────────────────────────────────────────

type Category      = (typeof CATEGORIES)[number]
type City          = { id: number; name: string; is_popular: boolean }
type Brand         = { id: number; name: string; category_id: number }
type Condition     = 'novo' | 'polovno_garancija' | 'polovno'
type Step          = 1 | 2 | 3 | 4 | 5

type Step2Form = {
  condition:      Condition
  title:          string
  price:          string
  currency:       'EUR' | 'RSD'
  priceOnRequest: boolean
  cityId:         string
  description:    string
}

type UploadedImage = {
  id:        string
  file:      File
  preview:   string
  isPrimary: boolean
}

// ─── Slug helpers ─────────────────────────────────────────────────────────────

function toSlugPart(str: string): string {
  return String(str)
    .toLowerCase()
    .replace(/č/g, 'c').replace(/ć/g, 'c')
    .replace(/š/g, 's').replace(/ž/g, 'z')
    .replace(/đ/g, 'dj')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function randomHash(n = 6): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = ''
  for (let i = 0; i < n; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

function generateSlugAndTitle(params: {
  categorySlug: string
  attributes:   Record<string, unknown>
  cityName:     string
  formTitle:    string
  evSubcategory: string
}): { slug: string; title: string } {
  const { categorySlug, attributes: a, cityName, formTitle } = params
  const hash = randomHash()
  const s    = toSlugPart

  const brand = String(a.brand || '')
  const model = String(a.model || '')
  const year  = String(a.year  || '')

  let titleParts: string[]
  let slugParts:  string[]

  switch (categorySlug) {
    case 'motocikli':
    case 'elektricna-vozila': {
      titleParts = [brand, model, year].filter(Boolean)
      slugParts  = [...titleParts, cityName].filter(Boolean).map(s)
      break
    }
    case 'kacige': {
      const tip  = String(a.helmet_type || '')
      titleParts = [brand, tip].filter(Boolean)
      slugParts  = [...titleParts, cityName].filter(Boolean).map(s)
      break
    }
    case 'odeca': {
      const tip  = String(a.clothing_type || '')
      const pol  = String(a.gender        || '')
      titleParts = [brand, tip, pol].filter(Boolean)
      slugParts  = [...titleParts, cityName].filter(Boolean).map(s)
      break
    }
    case 'obuca': {
      const tip  = String(a.boot_type || '')
      titleParts = [brand, tip].filter(Boolean)
      slugParts  = [...titleParts, cityName].filter(Boolean).map(s)
      break
    }
    case 'gume': {
      const w   = String(a.width        || '')
      const ar  = String(a.aspect_ratio || '')
      const rim = String(a.rim_size     || '')
      const pos = String(a.position     || '')
      const dimTitle = w && ar && rim ? `${w}/${ar} R${rim}` : ''
      const dimSlug  = w && ar && rim ? `${w}-${ar}-r${rim}` : ''
      titleParts = [brand, dimTitle, pos].filter(Boolean)
      slugParts  = [s(brand), dimSlug, s(cityName)].filter(Boolean)
      break
    }
    case 'delovi': {
      const compatBrand = String(a.compatible_brand || '')
      titleParts = [compatBrand, formTitle].filter(Boolean)
      slugParts  = [...titleParts, cityName].filter(Boolean).map(s)
      break
    }
    case 'oprema': {
      const tip  = String(a.equipment_type || '')
      titleParts = [tip, formTitle].filter(Boolean)
      slugParts  = [...titleParts, cityName].filter(Boolean).map(s)
      break
    }
    case 'kvadovi':
    case 'skuteri': {
      const brand = String(a.brand || '')
      const model = String(a.model || '')
      const year  = String(a.year  || '')
      titleParts = [brand, model, year].filter(Boolean)
      slugParts  = [...titleParts, cityName].filter(Boolean).map(s)
      break
    }
    default:
      titleParts = [formTitle].filter(Boolean)
      slugParts  = [...titleParts, cityName].filter(Boolean).map(s)
  }

  return {
    title: titleParts.join(' '),
    slug:  [...slugParts, hash].join('-'),
  }
}

// ─── Komponenta ───────────────────────────────────────────────────────────────

export default function PostaviOglasPage() {
  const { supabase } = useSupabase()
  const router = useRouter()

  const [authChecking, setAuthChecking]         = useState(true)
  const [step, setStep]                         = useState<Step>(1)
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [cities, setCities]                     = useState<City[]>([])
  const [brands, setBrands]                     = useState<Brand[]>([])
  const [errors, setErrors]                     = useState<Record<string, string>>({})

  // Step 2
  const [form, setForm] = useState<Step2Form>({
    condition:      'polovno',
    title:          '',
    price:          '',
    currency:       'EUR',
    priceOnRequest: false,
    cityId:         '',
    description:    '',
  })

  // Step 3
  const [attributes, setAttributes]       = useState<Record<string, unknown>>({})
  const [brandId, setBrandId]             = useState<string>('')
  const [evSubcategory, setEvSubcategory] = useState<string>('')
  const [quadType, setQuadType]           = useState<string>('')

  // Step 4 — Slike
  const [images, setImages]             = useState<UploadedImage[]>([])
  const [draggingOver, setDraggingOver] = useState(false)
  const [draggedIdx, setDraggedIdx]     = useState<number | null>(null)
  const [imageErrors, setImageErrors]   = useState<string[]>([])
  const [youtubeUrl, setYoutubeUrl]     = useState('')
  const fileInputRef                    = useRef<HTMLInputElement>(null)

  // Step 5 — Objava
  const [publishing, setPublishing]     = useState(false)
  const [publishError, setPublishError] = useState('')
  const [limitReached, setLimitReached] = useState(false)
  const [listingLimit, setListingLimit] = useState<number | null>(null)
  const [limitChecking, setLimitChecking] = useState(false)

  // Cleanup object URL-ova pri unmount
  useEffect(() => {
    return () => {
      // Capture current images in effect closure
      setImages((prev) => {
        prev.forEach((img) => URL.revokeObjectURL(img.preview))
        return prev
      })
    }
  }, [])

  // Provera autentikacije
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.push('/prijava?callbackUrl=/postavi-oglas')
      } else {
        setAuthChecking(false)
      }
    })
  }, [supabase, router])

  // Učitaj gradove, brendove, grad iz profila i proveri limit oglasa
  useEffect(() => {
    if (authChecking) return
    let cancelled = false
    async function load() {
      const [citiesRes, brandsRes, userRes] = await Promise.all([
        supabase
          .from('cities')
          .select('id, name, is_popular')
          .eq('is_active', true)
          .order('is_popular', { ascending: false })
          .order('name'),
        supabase
          .from('brands')
          .select('id, name, category_id')
          .in('category_id', [1, 2, 3, 6, 9, 10])
          .eq('is_active', true)
          .order('sort_order', { ascending: true })
          .order('name', { ascending: true }),
        supabase.auth.getUser(),
      ])
      if (cancelled) return
      if (citiesRes.data) setCities(citiesRes.data)
      if (brandsRes.data) setBrands(brandsRes.data)

      const user = userRes.data.user
      if (!user) return

      // Učitaj profil (grad, admin status, custom limit)
      const { data: profile } = await supabase
        .from('profiles')
        .select('city_id, is_admin, custom_listing_limit')
        .eq('id', user.id)
        .single()

      if (cancelled) return
      if (profile?.city_id) {
        setForm((prev) => ({ ...prev, cityId: String(profile.city_id) }))
      }

      // Admini preskaču proveru limita
      if (profile?.is_admin) {
        setLimitChecking(false)
        return
      }

      // Provera limita oglasa
      let limit: number
      if (profile?.custom_listing_limit != null) {
        limit = profile.custom_listing_limit
      } else {
        const { data: setting } = await supabase
          .from('global_settings')
          .select('value')
          .eq('key', 'listings_limit_per_user')
          .maybeSingle()
        limit = parseInt(setting?.value ?? '10')
      }
      if (cancelled) return

      const { count } = await supabase
        .from('listings')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .in('status', ['active', 'pending'])

      if (cancelled) return
      setListingLimit(limit)
      setLimitReached((count ?? 0) >= limit)
      setLimitChecking(false)
    }
    setLimitChecking(true)
    load()
    return () => { cancelled = true }
  }, [supabase, authChecking])

  const eurOnly       = selectedCategory ? EUR_ONLY.has(selectedCategory.slug) : false
  const popularCities = cities.filter((c) => c.is_popular)
  const otherCities   = cities.filter((c) => !c.is_popular)
  const motoBrands    = brands.filter((b) => b.category_id === 1)
  const evBrands      = brands.filter((b) => b.category_id === 2)
  const kacigaBrands  = brands.filter((b) => b.category_id === 3)
  const gumeBrands    = brands.filter((b) => b.category_id === 6)

  // ─── Odabir kategorije ────────────────────────────────────────────────────────

  function selectCategory(cat: Category) {
    setSelectedCategory(cat)
    if (EUR_ONLY.has(cat.slug)) {
      setForm((prev) => ({ ...prev, currency: 'EUR' }))
    }
    setAttributes({})
    setBrandId('')
    setEvSubcategory('')
    setStep(2)
    setErrors({})
  }

  function setField<K extends keyof Step2Form>(key: K, value: Step2Form[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => { const n = { ...prev }; delete n[key]; return n })
  }

  // ─── Validacija ───────────────────────────────────────────────────────────────

  function validateStep2(): Record<string, string> {
    const e: Record<string, string> = {}
    const a = attributes
    const catId = selectedCategory?.id

    // Validacija detalja po kategoriji
    if (catId === 1) {
      if (!brandId)                                         e.brand           = 'Odaberite marku'
      if (!a.model)                                         e.model           = 'Unesite model'
      if (!a.year)                                          e.year            = 'Odaberite godište'
      if (!a.motorcycle_type)                               e.motorcycle_type = 'Odaberite tip motocikla'
      if (a.mileage === '' || a.mileage === undefined)      e.mileage         = 'Unesite kilometražu'
      if (!a.transmission)                                  e.transmission    = 'Odaberite tip menjača'
    }
    if (catId === 2) {
      if (!evSubcategory)                                   e.evSubcategory = 'Odaberite podkategoriju'
      const brandOk = evSubcategory === 'elektricni-motor'
        ? !!brandId
        : !!(a.brand as string)?.trim()
      if (!brandOk)                                         e.brand         = 'Unesite marku'
      if (!a.year)                                          e.year          = 'Odaberite godište'
    }
    if (catId === 3) {
      if (!brandId)                                         e.brand       = 'Odaberite marku'
      if (!a.helmet_type)                                   e.helmet_type = 'Odaberite tip kacige'
      if (!a.size)                                          e.size        = 'Unesite veličinu'
    }
    if (catId === 4) {
      if (!a.clothing_type)                                 e.clothing_type = 'Odaberite tip odeće'
      if (!a.size)                                          e.size          = 'Unesite veličinu'
      if (!a.gender)                                        e.gender        = 'Odaberite pol'
      if (!a.material)                                      e.material      = 'Odaberite materijal'
    }
    if (catId === 5) {
      if (!a.boot_type)                                     e.boot_type = 'Odaberite tip obuće'
      if (!a.size_eu)                                       e.size_eu   = 'Unesite veličinu'
      if (!a.gender)                                        e.gender    = 'Odaberite pol'
    }
    if (catId === 6) {
      if (!(a.brand as string)?.trim())                     e.brand        = 'Unesite proizvođača'
      if (!a.width)                                         e.width        = 'Unesite širinu'
      if (!a.aspect_ratio)                                  e.aspect_ratio = 'Unesite visinu profila'
      if (!a.rim_size)                                      e.rim_size     = 'Unesite prečnik felge'
      if (!a.position)                                      e.position     = 'Odaberite poziciju'
    }
    if (catId === 8) {
      if (!a.equipment_type)                                e.equipment_type = 'Odaberite tip opreme'
    }
    if (catId === 9) {
      if (!brandId)                                         e.brand     = 'Odaberite marku'
      if (!a.year)                                          e.year      = 'Odaberite godište'
      if (!quadType)                                        e.quad_type = 'Odaberite tip kvada'
    }
    if (catId === 10) {
      if (!brandId)                                         e.brand        = 'Odaberite marku'
      if (!a.year)                                          e.year         = 'Odaberite godište'
      if (!a.scooter_type)                                  e.scooter_type = 'Odaberite tip skutera'
    }

    // Validacija cene
    if (!form.priceOnRequest) {
      if (!form.price.trim())
        e.price = 'Unesite cenu ili označite "Po dogovoru"'
      else if (isNaN(Number(form.price)) || Number(form.price) <= 0)
        e.price = 'Unesite ispravnu cenu'
    }

    return e
  }

  function validateStep3() {
    const e: Record<string, string> = {}
    const catId = selectedCategory?.id
    if ((catId === 7 || catId === 8) && !form.title.trim())
      e.title = 'Unesite naziv'
    if (!form.cityId) e.cityId = 'Odaberite grad'
    return e
  }

  // ─── Navigation ───────────────────────────────────────────────────────────────

  function handleNextFromStep2() {
    const errs = validateStep2()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setErrors({})
    setStep(3)
  }

  function handleNextFromStep3() {
    const errs = validateStep3()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setErrors({})
    setStep(4)
  }

  // ─── Image handlers ───────────────────────────────────────────────────────────

  function addFiles(files: FileList | File[]) {
    const errs: string[] = []
    const newImages: UploadedImage[] = []

    for (const file of Array.from(files)) {
      if (images.length + newImages.length >= MAX_IMAGES) {
        errs.push(`Maksimalan broj slika je ${MAX_IMAGES}.`)
        break
      }
      if (!ALLOWED_TYPES.includes(file.type)) {
        errs.push(`"${file.name}" — nije podržan format. Koristite JPG, PNG ili WebP.`)
        continue
      }
      if (file.size > MAX_FILE_SIZE) {
        errs.push(`"${file.name}" — slika je prevelika (max 5MB).`)
        continue
      }
      newImages.push({
        id:        Math.random().toString(36).slice(2),
        file,
        preview:   URL.createObjectURL(file),
        isPrimary: images.length === 0 && newImages.length === 0,
      })
    }

    setImageErrors(errs)
    if (newImages.length > 0) setImages((prev) => [...prev, ...newImages])
  }

  function removeImage(id: string) {
    setImages((prev) => {
      const idx = prev.findIndex((img) => img.id === id)
      if (idx === -1) return prev
      URL.revokeObjectURL(prev[idx].preview)
      const next = prev.filter((img) => img.id !== id)
      if (prev[idx].isPrimary && next.length > 0) {
        next[0] = { ...next[0], isPrimary: true }
      }
      return next
    })
  }

  function setPrimary(id: string) {
    setImages((prev) => prev.map((img) => ({ ...img, isPrimary: img.id === id })))
  }

  function reorderImages(fromIdx: number, toIdx: number) {
    if (fromIdx === toIdx) return
    setImages((prev) => {
      const next = [...prev]
      const [item] = next.splice(fromIdx, 1)
      next.splice(toIdx, 0, item)
      return next
    })
  }

  function handleZoneDrop(e: React.DragEvent) {
    e.preventDefault()
    setDraggingOver(false)
    if (e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files)
    }
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      addFiles(e.target.files)
      e.target.value = ''
    }
  }

  // ─── Objava ───────────────────────────────────────────────────────────────────

  async function handlePublish() {
    setPublishing(true)
    setPublishError('')

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/prijava'); return }

      const cityName = cities.find((c) => String(c.id) === form.cityId)?.name ?? ''
      const { slug, title } = generateSlugAndTitle({
        categorySlug:  selectedCategory!.slug,
        attributes,
        cityName,
        formTitle:     form.title,
        evSubcategory,
      })

      // Trajanje oglasa iz global_settings
      const { data: settings } = await supabase
        .from('global_settings')
        .select('value')
        .eq('key', 'listing_duration_days')
        .maybeSingle()
      const durationDays = parseInt(settings?.value ?? '60')
      const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString()

      const catId = selectedCategory!.id
      const listingBrandId = [1, 2, 3, 6, 9, 10].includes(catId) && brandId ? parseInt(brandId) : null

      // INSERT listings
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .insert({
          user_id:          user.id,
          category_id:      catId,
          brand_id:         listingBrandId,
          title,
          description:      form.description || null,
          price:            form.priceOnRequest ? null : parseFloat(form.price),
          price_currency:   form.currency,
          price_on_request: form.priceOnRequest,
          city_id:          parseInt(form.cityId),
          condition:        form.condition,
          ev_subcategory:   evSubcategory || null,
          quad_type:        quadType || null,
          youtube_url:      youtubeUrl && isValidYouTubeUrl(youtubeUrl) ? youtubeUrl : null,
          status:           'active',
          slug,
          attributes,
          expires_at:       expiresAt,
        })
        .select('id, slug')
        .single()

      if (listingError) throw listingError

      // Upload slika i INSERT listing_images
      if (images.length > 0) {
        const imageInserts: {
          listing_id: number
          url:        string
          order:      number
          is_primary: boolean
        }[] = []

        for (let i = 0; i < images.length; i++) {
          const img  = images[i]
          const paddedIndex = String(i + 1).padStart(2, '0')
          const newFileName = `${slug}-${paddedIndex}.jpg`
          const path = `${user.id}/${slug}/${newFileName}`

          // Apply watermark via server API
          const formData = new FormData()
          formData.append('image', img.file)
          const wmRes = await fetch('/api/watermark', { method: 'POST', body: formData })
          if (!wmRes.ok) throw new Error('Watermark failed')
          const watermarkedBlob = await wmRes.blob()

          const { error: uploadError } = await supabase.storage
            .from('listing-images')
            .upload(path, watermarkedBlob, { upsert: false, contentType: 'image/jpeg' })

          if (uploadError) throw uploadError

          const { data: { publicUrl } } = supabase.storage
            .from('listing-images')
            .getPublicUrl(path)

          imageInserts.push({
            listing_id: listing.id,
            url:        publicUrl,
            order:      i,
            is_primary: img.isPrimary,
          })
        }

        const { error: imagesError } = await supabase
          .from('listing_images')
          .insert(imageInserts)

        if (imagesError) throw imagesError
      }

      // Admin notifikacija (fire-and-forget)
      notifyAdminNewListing(listing.id)

      router.push(`/oglas/${listing.slug}`)
    } catch (err) {
      console.error(err)
      setPublishError('Greška pri objavljivanju oglasa. Pokušajte ponovo.')
      setPublishing(false)
    }
  }

  const inputCls = (field: string) =>
    `w-full border rounded-lg px-4 py-3 text-sm bg-white focus:outline-none focus:ring-0 transition-colors placeholder:text-[#AAAAAA] ${
      errors[field]
        ? 'border-[#EF4444] focus:border-[#EF4444]'
        : 'border-[#EBEBEB] focus:border-[#E86517]'
    }`

  const labelCls = 'block text-[11px] font-semibold text-[#717171] uppercase tracking-wider mb-2'

  if (authChecking) return null

  // ─── Korak 1: Odabir kategorije ───────────────────────────────────────────────

  if (step === 1) {
    return (
      <WizardShell
        title="Postavi oglas"
        subtitle="Odaberite kategoriju za vaš oglas"
        currentStep={1}
        onStepClick={() => {}}
        onClose={() => router.back()}
      >
        {limitChecking ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-[#E86517]" />
          </div>
        ) : limitReached && listingLimit != null ? (
          <div className="max-w-md mx-auto text-center py-8">
            <div className="bg-[#FFF5F0] border border-[#E86517]/20 rounded-lg p-6 mb-6">
              <Info size={24} className="text-[#E86517] mx-auto mb-3" />
              <p className="text-sm text-[#1A1A1A] font-medium">
                Dostigli ste limit aktivnih oglasa.<br />
                Potrebno vam je još oglasnog prostora?{' '}<br />
                Pišite nam na{' '}
                <a href="mailto:podrska@motooglasi.rs" className="text-[#E86517] underline hover:text-[#C4530E]">
                  podrska@motooglasi.rs
                </a>
              </p>
            </div>
            <button
              onClick={() => router.push('/moj-nalog')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#E86517] text-white text-sm font-medium rounded-lg hover:bg-[#C4530E] transition-colors"
            >
              Moji oglasi
              <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => selectCategory(cat)}
                    className="border border-[#EBEBEB] rounded-lg px-4 py-4 flex flex-col items-center gap-3 transition-colors group cursor-pointer hover:border-[#E86517] bg-white"
                  >
                    <div className="w-14 h-14 rounded-full bg-[#F7F7F7] group-hover:bg-[#FFF5F0] flex items-center justify-center transition-colors text-[#1A1A1A] group-hover:text-[#E86517]">
                      <CategoryIcon slug={cat.slug} size={48} />
                    </div>
                    <span className="text-sm font-medium text-[#1A1A1A] text-center leading-tight">
                      {cat.name}
                    </span>
                  </button>
                ))}
            </div>

            <div className="bg-[#FFF5F0] border border-[#E86517]/20 rounded-lg p-4 text-sm text-[#717171] mt-6 flex items-start gap-3">
              <Info size={16} className="text-[#E86517] flex-shrink-0 mt-0.5" />
              <span>Kliknite na kategoriju da nastavite sa postavljanjem oglasa.</span>
            </div>
          </>
        )}
      </WizardShell>
    )
  }

  // ─── Korak 2: Detalji vozila + Cena ──────────────────────────────────────────

  if (step === 2) {
    const catId = selectedCategory?.id
    return (
      <WizardShell
        title="Detalji"
        subtitle={selectedCategory ? `Kategorija: ${selectedCategory.name}` : undefined}
        currentStep={2}
        onStepClick={(s) => { setStep(s as Step); setErrors({}) }}
        onBack={() => { setStep(1); setErrors({}) }}
        onClose={() => router.back()}
        onNext={handleNextFromStep2}
      >
        <div className="max-w-lg mx-auto">

          {catId === 1 && (
            <MotoForm
              attrs={attributes}
              onChange={setAttributes}
              brandId={brandId}
              onBrandChange={setBrandId}
              brands={motoBrands}
              condition={form.condition}
              errors={errors}
            />
          )}

          {catId === 2 && (
            <EVForm
              attrs={attributes}
              onChange={setAttributes}
              evSubcategory={evSubcategory}
              onEvSubcategoryChange={setEvSubcategory}
              brandId={brandId}
              onBrandChange={setBrandId}
              evBrands={evBrands}
              errors={errors}
            />
          )}

          {catId === 3 && (
            <KacigaForm
              attrs={attributes}
              onChange={setAttributes}
              brandId={brandId}
              onBrandChange={setBrandId}
              brands={kacigaBrands}
              errors={errors}
            />
          )}

          {catId === 4 && (
            <OdecaForm attrs={attributes} onChange={setAttributes} errors={errors} />
          )}

          {catId === 5 && (
            <ObucaForm attrs={attributes} onChange={setAttributes} errors={errors} />
          )}

          {catId === 6 && (
            <GumaForm
              attrs={attributes}
              onChange={setAttributes}
              brandId={brandId}
              onBrandChange={setBrandId}
              brands={gumeBrands}
              errors={errors}
            />
          )}

          {catId === 7 && (
            <DeloviForm
              attrs={attributes}
              onChange={setAttributes}
              brandId={brandId}
              onBrandChange={setBrandId}
              motoBrands={motoBrands}
              errors={errors}
            />
          )}

          {catId === 8 && (
            <OpremaForm attrs={attributes} onChange={setAttributes} errors={errors} />
          )}

          {catId === 9 && (
            <KvadForm
              value={attributes}
              quadType={quadType}
              onChange={setAttributes}
              onQuadTypeChange={setQuadType}
              brandId={brandId}
              onBrandChange={setBrandId}
              errors={errors}
            />
          )}

          {catId === 10 && (
            <SkuteriForm
              value={attributes}
              onChange={setAttributes}
              brandId={brandId}
              onBrandChange={setBrandId}
              errors={errors}
            />
          )}

          {/* Cena */}
          <div className="mt-6 pt-6 border-t border-[#EBEBEB]">
            <label className={labelCls}>
              Cena <span className="text-[#EF4444]">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                inputMode="decimal"
                placeholder="0"
                value={form.price}
                onChange={(e) => setField('price', e.target.value)}
                disabled={form.priceOnRequest}
                className={`${inputCls('price')} flex-1 disabled:bg-[#F7F7F7] disabled:cursor-not-allowed disabled:text-[#AAAAAA]`}
              />
              <button
                type="button"
                onClick={() => !form.priceOnRequest && setField('currency', 'EUR')}
                disabled={form.priceOnRequest}
                className={`px-4 py-2 rounded-lg border-2 font-medium transition-colors flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
                  form.currency === 'EUR'
                    ? 'bg-primary border-primary text-white'
                    : 'border-gray-200 text-gray-600 hover:border-primary hover:text-primary'
                }`}
              >
                EUR
              </button>
              {!eurOnly && (
                <button
                  type="button"
                  onClick={() => !form.priceOnRequest && setField('currency', 'RSD')}
                  disabled={form.priceOnRequest}
                  className={`px-4 py-2 rounded-lg border-2 font-medium transition-colors flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
                    form.currency === 'RSD'
                      ? 'bg-primary border-primary text-white'
                      : 'border-gray-200 text-gray-600 hover:border-primary hover:text-primary'
                  }`}
                >
                  RSD
                </button>
              )}
            </div>
            <label className="flex items-center gap-2 mt-2 cursor-pointer w-fit">
              <input
                type="checkbox"
                checked={form.priceOnRequest}
                onChange={(e) => {
                  setField('priceOnRequest', e.target.checked)
                  if (e.target.checked) {
                    setErrors((prev) => { const n = { ...prev }; delete n.price; return n })
                  }
                }}
                className="accent-[#E86517] w-4 h-4"
              />
              <span className="text-sm text-[#717171]">Po dogovoru</span>
            </label>
            {errors.price && (
              <p className="text-xs text-[#EF4444] mt-1">{errors.price}</p>
            )}
            {!form.priceOnRequest && (
              <SuggestedPrice
                categoryId={selectedCategory?.id}
                brandId={brandId}
                year={typeof attributes.year === 'number' ? attributes.year : undefined}
                onApply={(price) => setField('price', String(price))}
              />
            )}
          </div>

        </div>
      </WizardShell>
    )
  }

  // ─── Korak 3: Osnovno (lokacija, stanje, opis) ─────────────────────────────

  if (step === 3) {
    return (
      <WizardShell
        title="Osnovno"
        subtitle={selectedCategory ? `Kategorija: ${selectedCategory.name}` : undefined}
        currentStep={3}
        onStepClick={(s) => { setStep(s as Step); setErrors({}) }}
        onBack={() => { setStep(2); setErrors({}) }}
        onClose={() => router.back()}
        onNext={handleNextFromStep3}
      >
        <div className="space-y-5 max-w-lg mx-auto">

          {/* Naziv (samo za Delovi i Oprema) */}
          {(selectedCategory?.id === 7 || selectedCategory?.id === 8) && (
            <div>
              <label className={labelCls}>
                Naziv <span className="text-[#EF4444]">*</span>
              </label>
              <input
                type="text"
                placeholder="npr. Auspuh, GPS nosač..."
                value={form.title}
                onChange={(e) => setField('title', e.target.value)}
                className={inputCls('title')}
              />
              {errors.title && (
                <p className="text-xs text-[#EF4444] mt-1">{errors.title}</p>
              )}
            </div>
          )}

          {/* Stanje */}
          <div>
            <label className={labelCls}>
              Stanje <span className="text-[#EF4444]">*</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              {CONDITIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setField('condition', value)}
                  className={`flex-1 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    form.condition === value
                      ? 'border-2 border-[#E86517] text-[#E86517] bg-white'
                      : 'border border-[#EBEBEB] text-[#1A1A1A] bg-white hover:border-[#1A1A1A]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Grad */}
          <div>
            <label className={labelCls}>
              Grad <span className="text-[#EF4444]">*</span>
            </label>
            <select
              value={form.cityId}
              onChange={(e) => setField('cityId', e.target.value)}
              className={inputCls('cityId')}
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
            {errors.cityId && (
              <p className="text-xs text-[#EF4444] mt-1">{errors.cityId}</p>
            )}
          </div>

          {/* Opis */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] font-semibold text-[#717171] uppercase tracking-wider">
                Opis <span className="font-normal normal-case">(opciono)</span>
              </label>
              <span className="text-xs text-[#717171]">{form.description.length}/2000</span>
            </div>
            <textarea
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              rows={5}
              maxLength={2000}
              placeholder="Opišite vaš oglas — stanje, istorija, dodatna oprema..."
              className="w-full border border-[#EBEBEB] rounded-lg px-4 py-3 text-sm bg-white focus:outline-none focus:ring-0 focus:border-[#E86517] transition-colors resize-none placeholder:text-[#AAAAAA]"
            />
          </div>

        </div>
      </WizardShell>
    )
  }

  // ─── Korak 4: Slike ───────────────────────────────────────────────────────────

  if (step === 4) {
    return (
      <WizardShell
        title="Slike"
        subtitle={`Opciono · max ${MAX_IMAGES} slika · JPG, PNG, WebP · max 5MB`}
        currentStep={4}
        onStepClick={(s) => { setStep(s as Step); setErrors({}) }}
        onBack={() => { setStep(3); setErrors({}) }}
        onClose={() => router.back()}
        onNext={() => setStep(5)}
        nextLabel="Dalje — Pregled"
      >
        <div className="max-w-lg mx-auto space-y-5">

          {/* Zona za prevlačenje */}
          {images.length < MAX_IMAGES && (
            <div
              role="button"
              tabIndex={0}
              aria-label="Zona za upload slika"
              onDragOver={(e) => { e.preventDefault(); setDraggingOver(true) }}
              onDragLeave={() => setDraggingOver(false)}
              onDrop={handleZoneDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors select-none ${
                draggingOver
                  ? 'border-[#E86517] bg-[#FFF5F0]'
                  : 'border-[#EBEBEB] hover:border-[#717171] hover:bg-[#F7F7F7]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleFileInput}
              />
              <Upload className="w-8 h-8 text-[#717171] mx-auto mb-3" />
              <p className="text-sm font-medium text-[#1A1A1A]">
                Prevucite slike ovde ili{' '}
                <span className="text-[#E86517]">kliknite za odabir</span>
              </p>
              <p className="text-xs text-[#717171] mt-1">
                JPG, PNG ili WebP · max 5MB po slici · do {MAX_IMAGES} slika
              </p>
            </div>
          )}

          {/* Greške validacije */}
          {imageErrors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-1">
              {imageErrors.map((err, i) => (
                <p key={i} className="text-xs text-red-600">{err}</p>
              ))}
            </div>
          )}

          {/* Grid slika */}
          {images.length > 0 && (
            <>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {images.map((img, idx) => (
                  <div
                    key={img.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move'
                      setDraggedIdx(idx)
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      if (draggedIdx !== null) {
                        reorderImages(draggedIdx, idx)
                        setDraggedIdx(null)
                      }
                    }}
                    onDragEnd={() => setDraggedIdx(null)}
                    className={`relative aspect-square rounded-lg overflow-hidden group border-2 transition-all cursor-grab active:cursor-grabbing ${
                      img.isPrimary ? 'border-[#E86517]' : 'border-transparent hover:border-[#EBEBEB]'
                    } ${draggedIdx === idx ? 'opacity-40 scale-95' : ''}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.preview}
                      alt=""
                      className="w-full h-full object-cover"
                      draggable={false}
                    />

                    {/* Naslovna oznaka */}
                    {img.isPrimary && (
                      <div className="absolute top-1 left-1 bg-[#E86517] text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                        Naslovna
                      </div>
                    )}

                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-end gap-1 p-1.5">
                      {!img.isPrimary && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setPrimary(img.id) }}
                          title="Postavi kao naslovnu sliku"
                          className="p-1.5 bg-white/95 hover:bg-white rounded-full text-[#E86517] transition-colors"
                        >
                          <Star size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); removeImage(img.id) }}
                        title="Ukloni sliku"
                        className="p-1.5 bg-white/95 hover:bg-white rounded-full text-[#EF4444] transition-colors"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-xs text-[#717171] text-center">
                Prevucite slike da promenite redosled · Pređite mišem da vidite opcije
                <br />
                <span className="font-medium">{images.length}/{MAX_IMAGES}</span> slika dodato
              </p>
            </>
          )}

          {images.length === 0 && (
            <div className="flex items-center gap-2 text-sm text-[#717171] justify-center py-2">
              <ImageIcon size={15} />
              <span>Niste dodali nijednu sliku</span>
            </div>
          )}

          {/* YouTube video */}
          <div className="border-t border-[#EBEBEB] pt-5">
            <label className="block text-sm font-medium text-[#1A1A1A] mb-1.5">
              YouTube video (opciono)
            </label>
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className={`w-full px-3 py-2.5 text-sm border rounded-lg outline-none transition-colors ${
                youtubeUrl && !isValidYouTubeUrl(youtubeUrl)
                  ? 'border-red-300 focus:border-red-500'
                  : 'border-[#EBEBEB] focus:border-[#E86517]'
              }`}
            />
            {youtubeUrl && !isValidYouTubeUrl(youtubeUrl) ? (
              <p className="text-xs text-red-500 mt-1">Unesite validan YouTube URL</p>
            ) : (
              <p className="text-xs text-[#717171] mt-1">Dodajte video prezentaciju vašeg oglasa</p>
            )}
          </div>

        </div>
      </WizardShell>
    )
  }

  // ─── Korak 5: Pregled i objava ────────────────────────────────────────────────

  const cityName      = cities.find((c) => String(c.id) === form.cityId)?.name ?? ''
  const conditionLabel = CONDITIONS.find((c) => c.value === form.condition)?.label ?? ''
  const primaryImage  = images.find((img) => img.isPrimary) ?? images[0]

  return (
    <WizardShell
      title="Pregled i objava"
      subtitle="Pregledajte oglas pre objave"
      currentStep={5}
      onStepClick={(s) => setStep(s as Step)}
      onBack={() => setStep(4)}
      onClose={() => router.back()}
      onNext={handlePublish}
      nextLabel="Objavi oglas"
      nextDisabled={publishing}
      nextLoading={publishing}
      nextIcon={!publishing ? <CheckCircle size={16} /> : undefined}
    >
      <div className="max-w-lg mx-auto space-y-4">

        {/* Naslovna slika + thumbnails */}
        {primaryImage && (
          <div className="rounded-lg border border-[#EBEBEB] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={primaryImage.preview}
              alt="Naslovna slika"
              className="w-full h-52 sm:h-64 object-cover"
            />
            {images.length > 1 && (
              <div className="flex gap-1.5 p-3 overflow-x-auto bg-white">
                {images.slice(0, 7).map((img) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={img.id}
                    src={img.preview}
                    alt=""
                    className={`h-14 w-14 object-cover rounded flex-shrink-0 ${
                      img.isPrimary ? 'ring-2 ring-[#E86517]' : 'opacity-80'
                    }`}
                  />
                ))}
                {images.length > 7 && (
                  <div className="h-14 w-14 bg-[#F7F7F7] rounded flex items-center justify-center text-xs text-[#717171] flex-shrink-0 font-medium">
                    +{images.length - 7}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {images.length === 0 && (
          <div className="rounded-lg border border-[#EBEBEB] p-6 flex items-center gap-3 text-[#717171] bg-white">
            <ImageIcon size={20} />
            <span className="text-sm">Bez slika</span>
          </div>
        )}

        {/* Osnovno */}
        <div className="rounded-lg border border-[#EBEBEB] p-5 bg-white">
          <h2 className="text-[11px] font-semibold text-[#717171] uppercase tracking-wider mb-3">
            Osnovno
          </h2>
          <dl className="space-y-2">
            <PreviewRow label="Kategorija" value={selectedCategory?.name ?? ''} />
            <PreviewRow label="Stanje"     value={conditionLabel} />
            <PreviewRow
              label="Cena"
              value={
                form.priceOnRequest
                  ? 'Po dogovoru'
                  : `${Number(form.price).toLocaleString('sr-RS')} ${form.currency}`
              }
            />
            <PreviewRow label="Grad" value={cityName} />
          </dl>
        </div>

        {/* Detalji po kategoriji */}
        <div className="rounded-lg border border-[#EBEBEB] p-5 bg-white">
          <h2 className="text-[11px] font-semibold text-[#717171] uppercase tracking-wider mb-3">
            Detalji
          </h2>
          <AttributesPreview
            categorySlug={selectedCategory?.slug ?? ''}
            attributes={attributes}
            evSubcategory={evSubcategory}
          />
        </div>

        {/* Opis */}
        {form.description && (
          <div className="rounded-lg border border-[#EBEBEB] p-5 bg-white">
            <h2 className="text-[11px] font-semibold text-[#717171] uppercase tracking-wider mb-3">
              Opis
            </h2>
            <p className="text-sm text-[#1A1A1A] whitespace-pre-wrap leading-relaxed">
              {form.description}
            </p>
          </div>
        )}

        {/* Greška pri objavi */}
        {publishError && (
          <div className="bg-[#FFF5F0] border border-[#E86517]/20 rounded-lg p-4">
            <p className="text-sm text-[#EF4444]">{publishError}</p>
          </div>
        )}

      </div>
    </WizardShell>
  )
}

// ─── StepIndicator ────────────────────────────────────────────────────────────

function StepIndicator({
  currentStep,
  onStepClick,
}: {
  currentStep: number
  onStepClick: (step: number) => void
}) {
  return (
    <div className="flex items-start">
      {STEPS.map((step, i) => {
        const num      = i + 1
        const isActive = num === currentStep
        const isDone   = num < currentStep

        return (
          <Fragment key={num}>
            {i > 0 && (
              <div className={`flex-1 h-0.5 mt-4 ${num <= currentStep ? 'bg-[#E86517]' : 'bg-[#EBEBEB]'}`} />
            )}
            <div className="flex flex-col items-center flex-shrink-0 px-0.5">
              <button
                type="button"
                onClick={() => isDone && onStepClick(num)}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                  isDone
                    ? 'bg-[#E86517] text-white cursor-pointer hover:bg-[#C4530E]'
                    : isActive
                    ? 'bg-[#E86517] text-white'
                    : 'border-2 border-[#EBEBEB] text-[#717171] bg-white'
                }`}
              >
                {isDone ? <Check size={14} strokeWidth={3} /> : num}
              </button>
              <span className={`text-xs mt-1.5 font-medium whitespace-nowrap ${
                isActive || isDone ? 'text-[#E86517]' : 'text-[#717171]'
              }`}>
                {step.label}
              </span>
              <span className="text-[10px] text-[#717171] whitespace-nowrap hidden sm:block">
                {step.desc}
              </span>
            </div>
          </Fragment>
        )
      })}
    </div>
  )
}

// ─── WizardShell ─────────────────────────────────────────────────────────────

function WizardShell({
  title,
  subtitle,
  currentStep,
  onStepClick,
  onBack,
  onClose,
  onNext,
  nextLabel = 'Sledeći korak',
  nextDisabled = false,
  nextLoading = false,
  nextIcon,
  children,
}: {
  title: string
  subtitle?: string
  currentStep: number
  onStepClick: (s: number) => void
  onBack?: () => void
  onClose?: () => void
  onNext?: () => void
  nextLabel?: string
  nextDisabled?: boolean
  nextLoading?: boolean
  nextIcon?: React.ReactNode
  children: React.ReactNode
}) {
  const totalSteps = STEPS.length

  return (
    <main className="min-h-[calc(100vh-128px)] bg-[#F7F7F7] py-10 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Wizard Header */}
        <div className="bg-[#E86517] text-white rounded-t-xl px-6 py-5 flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold">{title}</h1>
            {subtitle && <p className="text-sm opacity-90 mt-1">{subtitle}</p>}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-white/80 hover:text-white transition-colors p-1 -mr-1 -mt-1"
              aria-label="Zatvori"
            >
              <X size={22} />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="bg-white border-x border-[#EBEBEB]">
          {/* Progress */}
          <div className="px-4 sm:px-6 py-5 border-b border-[#EBEBEB]">
            <StepIndicator currentStep={currentStep} onStepClick={onStepClick} />
          </div>

          {/* Content */}
          <div className="px-6 py-6">
            {children}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-white border border-[#EBEBEB] border-t-0 rounded-b-xl px-4 sm:px-6 py-4 flex items-center justify-between">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="border border-[#E86517] text-[#E86517] rounded-lg px-5 py-2.5 font-medium text-sm hover:bg-[#FFF5F0] transition-colors"
            >
              Prethodni korak
            </button>
          ) : (
            <div className="w-[88px]" />
          )}

          <div className="flex flex-col items-center gap-1.5">
            <div className="flex gap-1.5">
              {Array.from({ length: totalSteps }, (_, i) => (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-full ${
                    i < currentStep ? 'bg-[#E86517]' : 'bg-[#EBEBEB]'
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] font-semibold tracking-wider text-[#717171] uppercase">
              Korak {currentStep} od {totalSteps}
            </span>
          </div>

          {onNext ? (
            <button
              type="button"
              onClick={onNext}
              disabled={nextDisabled}
              className="bg-[#E86517] text-white rounded-lg px-5 py-2.5 font-semibold text-sm hover:bg-[#C4530E] transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {nextLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Objavljujem...
                </>
              ) : (
                <>
                  {nextLabel}
                  {nextIcon || <ArrowRight size={16} />}
                </>
              )}
            </button>
          ) : (
            <div className="w-[88px]" />
          )}
        </div>
      </div>
    </main>
  )
}

// ─── PreviewRow ───────────────────────────────────────────────────────────────

function PreviewRow({ label, value }: { label: string; value: string }) {
  if (!value) return null
  return (
    <div className="flex justify-between items-start gap-4">
      <dt className="text-sm text-[#717171] flex-shrink-0">{label}</dt>
      <dd className="text-sm font-medium text-[#1A1A1A] text-right">{value}</dd>
    </div>
  )
}

// ─── AttributesPreview ────────────────────────────────────────────────────────

function AttributesPreview({
  categorySlug,
  attributes: a,
  evSubcategory,
}: {
  categorySlug:  string
  attributes:    Record<string, unknown>
  evSubcategory: string
}) {
  const rows: [string, string][] = []

  switch (categorySlug) {
    case 'motocikli': {
      if (a.brand)             rows.push(['Marka',          String(a.brand)])
      if (a.model)             rows.push(['Model',          String(a.model)])
      if (a.year)              rows.push(['Godište',        String(a.year)])
      if (a.motorcycle_type)   rows.push(['Tip',            String(a.motorcycle_type)])
      if (a.engine_cc)         rows.push(['Kubikaža',       `${a.engine_cc} cc`])
      if (a.power_kw)          rows.push(['Snaga',          `${a.power_kw} kW`])
      if (a.mileage !== '' && a.mileage !== undefined)
                               rows.push(['Kilometraža',    `${Number(a.mileage).toLocaleString('sr-RS')} km`])
      if (a.transmission)      rows.push(['Menjač',         String(a.transmission)])
      if (a.color)             rows.push(['Boja',           String(a.color)])
      if (a.not_registered)    rows.push(['Registracija',   'Nije registrovan'])
      else if (a.registration_until)
                               rows.push(['Registrovan do', String(a.registration_until)])
      const extra = (a.extra_equipment as string[] | undefined) ?? []
      if (extra.length > 0)    rows.push(['Dodatna oprema', extra.join(', ')])
      break
    }
    case 'elektricna-vozila': {
      if (evSubcategory)       rows.push(['Podkategorija',  evSubcategory.replace(/-/g, ' ')])
      if (a.brand)             rows.push(['Marka',          String(a.brand)])
      if (a.model)             rows.push(['Model',          String(a.model)])
      if (a.year)              rows.push(['Godište',        String(a.year)])
      if (a.battery_kwh)       rows.push(['Baterija',       `${a.battery_kwh} kWh`])
      if (a.range_km)          rows.push(['Domet',          `${a.range_km} km`])
      if (a.power_kw)          rows.push(['Snaga',          `${a.power_kw} kW`])
      if (a.max_speed_kmh)     rows.push(['Maks. brzina',   `${a.max_speed_kmh} km/h`])
      if (a.charging_time)     rows.push(['Vreme punjenja', String(a.charging_time)])
      if (a.charger_type)      rows.push(['Tip punjača',    String(a.charger_type)])
      if (a.battery_warranty)  rows.push(['Garancija bat.', String(a.battery_warranty)])
      break
    }
    case 'kacige': {
      if (a.brand)             rows.push(['Marka',          String(a.brand)])
      if (a.model)             rows.push(['Model',          String(a.model)])
      if (a.helmet_type)       rows.push(['Tip kacige',     String(a.helmet_type)])
      if (a.size)              rows.push(['Veličina',       String(a.size)])
      break
    }
    case 'odeca': {
      if (a.clothing_type)     rows.push(['Tip odeće',      String(a.clothing_type)])
      if (a.brand)             rows.push(['Marka',          String(a.brand)])
      if (a.size)              rows.push(['Veličina',       String(a.size)])
      if (a.gender)            rows.push(['Pol',            String(a.gender)])
      if (a.material)          rows.push(['Materijal',      String(a.material)])
      break
    }
    case 'obuca': {
      if (a.boot_type)         rows.push(['Tip obuće',      String(a.boot_type)])
      if (a.brand)             rows.push(['Marka',          String(a.brand)])
      if (a.size_eu)           rows.push(['Veličina (EU)',  String(a.size_eu)])
      if (a.gender)            rows.push(['Pol',            String(a.gender)])
      break
    }
    case 'gume': {
      if (a.brand)             rows.push(['Proizvođač',     String(a.brand)])
      const w   = a.width        ? String(a.width)        : ''
      const ar  = a.aspect_ratio ? String(a.aspect_ratio) : ''
      const rim = a.rim_size     ? String(a.rim_size)     : ''
      if (w && ar && rim)      rows.push(['Dimenzija',      `${w}/${ar} R${rim}`])
      if (a.position)          rows.push(['Pozicija',       String(a.position)])
      if (a.dot)               rows.push(['DOT oznaka',     String(a.dot)])
      break
    }
    case 'delovi': {
      if (a.compatible_brand)  rows.push(['Kompatibilna marka', String(a.compatible_brand)])
      break
    }
    case 'oprema': {
      if (a.equipment_type)    rows.push(['Tip opreme',     String(a.equipment_type)])
      break
    }
    case 'kvadovi': {
      if (a.brand)             rows.push(['Marka',          String(a.brand)])
      if (a.model)             rows.push(['Model',          String(a.model)])
      if (a.year)              rows.push(['Godište',        String(a.year)])
      if (a.engine_cc)         rows.push(['Kubikaža',       `${a.engine_cc} cc`])
      if (a.power_kw)          rows.push(['Snaga',          `${a.power_kw} kW`])
      if (a.drive_type)        rows.push(['Pogon',          String(a.drive_type)])
      if (a.color)             rows.push(['Boja',           String(a.color)])
      if (a.not_registered)    rows.push(['Registracija',   'Nije registrovan'])
      else if (a.registration_until)
                               rows.push(['Registrovan do', String(a.registration_until)])
      if (a.battery_kwh)       rows.push(['Baterija',       `${a.battery_kwh} kWh`])
      if (a.range_km)          rows.push(['Domet',          `${a.range_km} km`])
      if (a.charging_time)     rows.push(['Vreme punjenja', String(a.charging_time)])
      if (a.charger_type)      rows.push(['Tip punjača',    String(a.charger_type)])
      break
    }
  }

  if (rows.length === 0) {
    return <p className="text-sm text-[#717171]">Nema dodatnih detalja.</p>
  }

  return (
    <dl className="space-y-2">
      {rows.map(([label, value]) => (
        <PreviewRow key={label} label={label} value={value} />
      ))}
    </dl>
  )
}
