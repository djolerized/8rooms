'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Bike,
  Zap,
  HardHat,
  Shirt,
  Footprints,
  CircleDot,
  Wrench,
  Package,
  ChevronRight,
  Upload,
  X,
  Star,
  ImageIcon,
  Loader2,
  CheckCircle,
} from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'
import MotoForm from '@/components/postavi-oglas/MotoForm'
import EVForm from '@/components/postavi-oglas/EVForm'
import {
  KacigaForm,
  OdecaForm,
  ObucaForm,
  GumaForm,
  DeloviForm,
  OpremaForm,
} from '@/components/postavi-oglas/CategoryForms'

// ─── Statički podaci ───────────────────────────────────────────────────────────

const CATEGORIES = [
  { id: 1, name: 'Motocikli',          slug: 'motocikli',         Icon: Bike },
  { id: 2, name: 'Električna vozila',  slug: 'elektricna-vozila', Icon: Zap },
  { id: 3, name: 'Kacige',             slug: 'kacige',            Icon: HardHat },
  { id: 4, name: 'Odeća',              slug: 'odeca',             Icon: Shirt },
  { id: 5, name: 'Obuća',              slug: 'obuca',             Icon: Footprints },
  { id: 6, name: 'Gume',               slug: 'gume',              Icon: CircleDot },
  { id: 7, name: 'Delovi',             slug: 'delovi',            Icon: Wrench },
  { id: 8, name: 'Oprema',             slug: 'oprema',            Icon: Package },
] as const

const EUR_ONLY = new Set(['motocikli', 'elektricna-vozila'])

const CONDITIONS: { value: Condition; label: string }[] = [
  { value: 'novo',              label: 'Novo' },
  { value: 'polovno_garancija', label: 'Polovno sa garancijom' },
  { value: 'polovno',           label: 'Polovno' },
]

const STEP_LABELS = ['Kategorija', 'Osnovno', 'Detalji', 'Slike', 'Pregled']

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
      titleParts = [brand, model, year, cityName].filter(Boolean)
      slugParts  = titleParts.map(s)
      break
    }
    case 'kacige': {
      const tip  = String(a.helmet_type || '')
      titleParts = [brand, tip, cityName].filter(Boolean)
      slugParts  = titleParts.map(s)
      break
    }
    case 'odeca': {
      const tip  = String(a.clothing_type || '')
      const pol  = String(a.gender        || '')
      titleParts = [brand, tip, pol, cityName].filter(Boolean)
      slugParts  = titleParts.map(s)
      break
    }
    case 'obuca': {
      const tip  = String(a.boot_type || '')
      titleParts = [brand, tip, cityName].filter(Boolean)
      slugParts  = titleParts.map(s)
      break
    }
    case 'gume': {
      const w   = String(a.width        || '')
      const ar  = String(a.aspect_ratio || '')
      const rim = String(a.rim_size     || '')
      const dimTitle = w && ar && rim ? `${w}/${ar} R${rim}` : ''
      const dimSlug  = w && ar && rim ? `${w}-${ar}-r${rim}` : ''
      titleParts = [dimTitle, cityName].filter(Boolean)
      slugParts  = [dimSlug,  s(cityName)].filter(Boolean)
      break
    }
    case 'delovi': {
      const compatBrand = String(a.compatible_brand || '')
      titleParts = [compatBrand, formTitle, cityName].filter(Boolean)
      slugParts  = titleParts.map(s)
      break
    }
    case 'oprema': {
      const tip  = String(a.equipment_type || '')
      titleParts = [tip, formTitle, cityName].filter(Boolean)
      slugParts  = titleParts.map(s)
      break
    }
    default:
      titleParts = [formTitle, cityName].filter(Boolean)
      slugParts  = titleParts.map(s)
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

  // Step 4 — Slike
  const [images, setImages]             = useState<UploadedImage[]>([])
  const [draggingOver, setDraggingOver] = useState(false)
  const [draggedIdx, setDraggedIdx]     = useState<number | null>(null)
  const [imageErrors, setImageErrors]   = useState<string[]>([])
  const fileInputRef                    = useRef<HTMLInputElement>(null)

  // Step 5 — Objava
  const [publishing, setPublishing]     = useState(false)
  const [publishError, setPublishError] = useState('')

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

  // Učitaj gradove, brendove i grad iz profila
  useEffect(() => {
    if (authChecking) return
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
          .in('category_id', [1, 2, 3])
          .eq('is_active', true)
          .order('sort_order', { ascending: true })
          .order('name', { ascending: true }),
        supabase.auth.getUser(),
      ])
      if (citiesRes.data) setCities(citiesRes.data)
      if (brandsRes.data) setBrands(brandsRes.data)
      if (userRes.data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('city_id')
          .eq('id', userRes.data.user.id)
          .single()
        if (profile?.city_id) {
          setForm((prev) => ({ ...prev, cityId: String(profile.city_id) }))
        }
      }
    }
    load()
  }, [supabase, authChecking])

  const eurOnly       = selectedCategory ? EUR_ONLY.has(selectedCategory.slug) : false
  const popularCities = cities.filter((c) => c.is_popular)
  const otherCities   = cities.filter((c) => !c.is_popular)
  const motoBrands    = brands.filter((b) => b.category_id === 1)
  const evBrands      = brands.filter((b) => b.category_id === 2)
  const kacigaBrands  = brands.filter((b) => b.category_id === 3)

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

  function validateStep2() {
    const e: Record<string, string> = {}
    const catId = selectedCategory?.id
    if ((catId === 7 || catId === 8) && !form.title.trim())
      e.title = 'Unesite naziv'
    if (!form.priceOnRequest) {
      if (!form.price.trim())
        e.price = 'Unesite cenu ili označite "Po dogovoru"'
      else if (isNaN(Number(form.price)) || Number(form.price) <= 0)
        e.price = 'Unesite ispravnu cenu'
    }
    if (!form.cityId) e.cityId = 'Odaberite grad'
    return e
  }

  function validateStep3(): Record<string, string> {
    const e: Record<string, string> = {}
    const a = attributes
    const catId = selectedCategory?.id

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
      const listingBrandId = [1, 2, 3].includes(catId) && brandId ? parseInt(brandId) : null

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
          const ext  = img.file.name.split('.').pop() || 'jpg'
          const path = `${user.id}/${listing.id}_${i}_${Date.now()}.${ext}`

          const { error: uploadError } = await supabase.storage
            .from('listing-images')
            .upload(path, img.file, { upsert: false })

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

      router.push(`/oglas/${listing.slug}`)
    } catch (err) {
      console.error(err)
      setPublishError('Greška pri objavljivanju oglasa. Pokušajte ponovo.')
      setPublishing(false)
    }
  }

  const inputCls = (field: string) =>
    `w-full px-3 py-2.5 border rounded-lg text-sm text-dark bg-white focus:outline-none focus:ring-2 transition-colors ${
      errors[field]
        ? 'border-red-400 focus:ring-red-200'
        : 'border-gray-300 focus:ring-primary/20 focus:border-primary'
    }`

  if (authChecking) return null

  // ─── Korak 1: Odabir kategorije ───────────────────────────────────────────────

  if (step === 1) {
    return (
      <main className="min-h-[calc(100vh-128px)] bg-gray-50 py-10 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-dark">Postavi oglas</h1>
            <p className="text-gray-500 text-sm mt-1">Odaberite kategoriju za vaš oglas</p>
          </div>

          <StepIndicator currentStep={1} onStepClick={() => {}} />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-8">
            {CATEGORIES.map((cat) => {
              const { Icon } = cat
              return (
                <button
                  key={cat.id}
                  onClick={() => selectCategory(cat)}
                  className="bg-white rounded-xl border-2 border-gray-200 hover:border-primary p-5 flex flex-col items-center gap-3 transition-all group cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-full bg-gray-50 group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                    <Icon className="w-6 h-6 text-gray-400 group-hover:text-primary transition-colors" />
                  </div>
                  <span className="text-sm font-semibold text-dark text-center leading-tight">
                    {cat.name}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </main>
    )
  }

  // ─── Korak 2: Osnovno ─────────────────────────────────────────────────────────

  if (step === 2) {
    return (
      <main className="min-h-[calc(100vh-128px)] bg-gray-50 py-10 px-4">
        <div className="max-w-lg mx-auto">

          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => { setStep(1); setErrors({}) }}
              className="text-sm text-gray-400 hover:text-primary transition-colors flex-shrink-0"
            >
              ← Nazad
            </button>
            <div className="text-center flex-1">
              <h1 className="text-2xl font-bold text-dark">Osnovno</h1>
              {selectedCategory && (
                <p className="text-gray-500 text-sm mt-0.5">
                  Kategorija:{' '}
                  <span className="font-medium text-dark">{selectedCategory.name}</span>
                </p>
              )}
            </div>
            <div className="w-14 flex-shrink-0" />
          </div>

          <StepIndicator
            currentStep={2}
            onStepClick={(s) => { setStep(s as Step); setErrors({}) }}
          />

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8 mt-6">
            <div className="space-y-5">

              {/* Naziv (samo za Delovi i Oprema) */}
              {(selectedCategory?.id === 7 || selectedCategory?.id === 8) && (
                <div>
                  <label className="block text-sm font-medium text-dark mb-1">
                    Naziv <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="npr. Auspuh, GPS nosač..."
                    value={form.title}
                    onChange={(e) => setField('title', e.target.value)}
                    className={inputCls('title')}
                  />
                  {errors.title && (
                    <p className="text-xs text-red-500 mt-1">{errors.title}</p>
                  )}
                </div>
              )}

              {/* Stanje */}
              <div>
                <label className="block text-sm font-medium text-dark mb-2">
                  Stanje <span className="text-red-500">*</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  {CONDITIONS.map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setField('condition', value)}
                      className={`flex-1 px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                        form.condition === value
                          ? 'bg-primary border-primary text-white'
                          : 'bg-white border-gray-300 text-dark hover:border-gray-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cena */}
              <div>
                <label className="block text-sm font-medium text-dark mb-2">
                  Cena <span className="text-red-500">*</span>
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
                    className={`${inputCls('price')} flex-1 disabled:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-400`}
                  />
                  {eurOnly ? (
                    <div className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-500 bg-gray-50 flex-shrink-0">
                      EUR
                    </div>
                  ) : (
                    <select
                      value={form.currency}
                      onChange={(e) => setField('currency', e.target.value as 'EUR' | 'RSD')}
                      disabled={form.priceOnRequest}
                      className="px-3 py-2.5 border border-gray-300 rounded-lg text-sm text-dark bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed flex-shrink-0"
                    >
                      <option value="EUR">EUR</option>
                      <option value="RSD">RSD</option>
                    </select>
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
                    className="accent-primary w-4 h-4"
                  />
                  <span className="text-sm text-gray-600">Po dogovoru</span>
                </label>
                {errors.price && (
                  <p className="text-xs text-red-500 mt-1">{errors.price}</p>
                )}
              </div>

              {/* Grad */}
              <div>
                <label className="block text-sm font-medium text-dark mb-1">
                  Grad <span className="text-red-500">*</span>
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
                  <p className="text-xs text-red-500 mt-1">{errors.cityId}</p>
                )}
              </div>

              {/* Opis */}
              <div>
                <label className="block text-sm font-medium text-dark mb-1">
                  Opis{' '}
                  <span className="text-gray-400 font-normal">(opciono)</span>
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setField('description', e.target.value)}
                  rows={5}
                  placeholder="Opišite vaš oglas — stanje, istorija, dodatna oprema..."
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm text-dark bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors resize-none"
                />
              </div>

            </div>

            <button
              onClick={handleNextFromStep2}
              className="w-full mt-6 py-2.5 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark text-white rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              Dalje
              <ChevronRight size={16} />
            </button>
          </div>

        </div>
      </main>
    )
  }

  // ─── Korak 3: Detalji ─────────────────────────────────────────────────────────

  if (step === 3) {
    const catId = selectedCategory?.id
    return (
      <main className="min-h-[calc(100vh-128px)] bg-gray-50 py-10 px-4">
        <div className="max-w-lg mx-auto">

          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => { setStep(2); setErrors({}) }}
              className="text-sm text-gray-400 hover:text-primary transition-colors flex-shrink-0"
            >
              ← Nazad
            </button>
            <div className="text-center flex-1">
              <h1 className="text-2xl font-bold text-dark">Detalji</h1>
              {selectedCategory && (
                <p className="text-gray-500 text-sm mt-0.5">
                  Kategorija:{' '}
                  <span className="font-medium text-dark">{selectedCategory.name}</span>
                </p>
              )}
            </div>
            <div className="w-14 flex-shrink-0" />
          </div>

          <StepIndicator
            currentStep={3}
            onStepClick={(s) => { setStep(s as Step); setErrors({}) }}
          />

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8 mt-6">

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
              <GumaForm attrs={attributes} onChange={setAttributes} errors={errors} />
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

            <button
              onClick={handleNextFromStep3}
              className="w-full mt-6 py-2.5 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark text-white rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              Dalje
              <ChevronRight size={16} />
            </button>

          </div>
        </div>
      </main>
    )
  }

  // ─── Korak 4: Slike ───────────────────────────────────────────────────────────

  if (step === 4) {
    return (
      <main className="min-h-[calc(100vh-128px)] bg-gray-50 py-10 px-4">
        <div className="max-w-lg mx-auto">

          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => { setStep(3); setErrors({}) }}
              className="text-sm text-gray-400 hover:text-primary transition-colors flex-shrink-0"
            >
              ← Nazad
            </button>
            <div className="text-center flex-1">
              <h1 className="text-2xl font-bold text-dark">Slike</h1>
              <p className="text-gray-500 text-sm mt-0.5">
                Opciono · max {MAX_IMAGES} slika · JPG, PNG, WebP · max 5MB
              </p>
            </div>
            <div className="w-14 flex-shrink-0" />
          </div>

          <StepIndicator
            currentStep={4}
            onStepClick={(s) => { setStep(s as Step); setErrors({}) }}
          />

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8 mt-6 space-y-5">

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
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors select-none ${
                  draggingOver
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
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
                <Upload className="w-8 h-8 text-gray-400 mx-auto mb-3" />
                <p className="text-sm font-medium text-dark">
                  Prevucite slike ovde ili{' '}
                  <span className="text-primary">kliknite za odabir</span>
                </p>
                <p className="text-xs text-gray-400 mt-1">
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
                        img.isPrimary ? 'border-primary' : 'border-transparent hover:border-gray-300'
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
                        <div className="absolute top-1 left-1 bg-primary text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow">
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
                            className="p-1.5 bg-white/95 hover:bg-white rounded-full text-primary transition-colors shadow"
                          >
                            <Star size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); removeImage(img.id) }}
                          title="Ukloni sliku"
                          className="p-1.5 bg-white/95 hover:bg-white rounded-full text-red-500 transition-colors shadow"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-gray-400 text-center">
                  Prevucite slike da promenite redosled · Pređite mišem da vidite opcije
                  <br />
                  <span className="font-medium">{images.length}/{MAX_IMAGES}</span> slika dodato
                </p>
              </>
            )}

            {images.length === 0 && (
              <div className="flex items-center gap-2 text-sm text-gray-400 justify-center py-2">
                <ImageIcon size={15} />
                <span>Niste dodali nijednu sliku</span>
              </div>
            )}

          </div>

          <button
            onClick={() => setStep(5)}
            className="w-full mt-4 py-2.5 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark text-white rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            Dalje — Pregled
            <ChevronRight size={16} />
          </button>

        </div>
      </main>
    )
  }

  // ─── Korak 5: Pregled i objava ────────────────────────────────────────────────

  const cityName      = cities.find((c) => String(c.id) === form.cityId)?.name ?? ''
  const conditionLabel = CONDITIONS.find((c) => c.value === form.condition)?.label ?? ''
  const primaryImage  = images.find((img) => img.isPrimary) ?? images[0]

  return (
    <main className="min-h-[calc(100vh-128px)] bg-gray-50 py-10 px-4">
      <div className="max-w-lg mx-auto">

        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => setStep(4)}
            className="text-sm text-gray-400 hover:text-primary transition-colors flex-shrink-0"
          >
            ← Nazad
          </button>
          <div className="text-center flex-1">
            <h1 className="text-2xl font-bold text-dark">Pregled i objava</h1>
            <p className="text-gray-500 text-sm mt-0.5">Pregledajte oglas pre objave</p>
          </div>
          <div className="w-14 flex-shrink-0" />
        </div>

        <StepIndicator
          currentStep={5}
          onStepClick={(s) => setStep(s as Step)}
        />

        <div className="space-y-4 mt-6">

          {/* Naslovna slika + thumbnails */}
          {primaryImage && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={primaryImage.preview}
                alt="Naslovna slika"
                className="w-full h-52 sm:h-64 object-cover"
              />
              {images.length > 1 && (
                <div className="flex gap-1.5 p-3 overflow-x-auto">
                  {images.slice(0, 7).map((img) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={img.id}
                      src={img.preview}
                      alt=""
                      className={`h-14 w-14 object-cover rounded flex-shrink-0 ${
                        img.isPrimary ? 'ring-2 ring-primary' : 'opacity-80'
                      }`}
                    />
                  ))}
                  {images.length > 7 && (
                    <div className="h-14 w-14 bg-gray-100 rounded flex items-center justify-center text-xs text-gray-500 flex-shrink-0 font-medium">
                      +{images.length - 7}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {images.length === 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex items-center gap-3 text-gray-400">
              <ImageIcon size={20} />
              <span className="text-sm">Bez slika</span>
            </div>
          )}

          {/* Osnovno */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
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
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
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
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                Opis
              </h2>
              <p className="text-sm text-dark whitespace-pre-wrap leading-relaxed">
                {form.description}
              </p>
            </div>
          )}

          {/* Greška pri objavi */}
          {publishError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-600">{publishError}</p>
            </div>
          )}

          {/* Dugme objave */}
          <button
            onClick={handlePublish}
            disabled={publishing}
            className="w-full py-3 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark disabled:bg-primary/60 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {publishing ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Objavljujem oglas...
              </>
            ) : (
              <>
                <CheckCircle size={16} />
                Objavi oglas
              </>
            )}
          </button>

        </div>
      </div>
    </main>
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
    <div className="flex items-center justify-center gap-0">
      {STEP_LABELS.map((label, i) => {
        const num      = i + 1
        const isActive = num === currentStep
        const isDone   = num < currentStep
        const pill = (
          <div
            className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              isActive
                ? 'bg-primary text-white'
                : isDone
                ? 'bg-primary/15 text-primary cursor-pointer hover:bg-primary/25'
                : 'bg-gray-100 text-gray-400'
            }`}
          >
            <span className="w-4 text-center">{num}</span>
            <span className="hidden sm:inline">{label}</span>
          </div>
        )
        return (
          <div key={num} className="flex items-center">
            {num > 1 && (
              <div
                className={`h-px w-5 sm:w-8 flex-shrink-0 ${
                  isDone ? 'bg-primary' : 'bg-gray-200'
                }`}
              />
            )}
            {isDone ? (
              <button type="button" onClick={() => onStepClick(num)}>
                {pill}
              </button>
            ) : (
              pill
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── PreviewRow ───────────────────────────────────────────────────────────────

function PreviewRow({ label, value }: { label: string; value: string }) {
  if (!value) return null
  return (
    <div className="flex justify-between items-start gap-4">
      <dt className="text-sm text-gray-500 flex-shrink-0">{label}</dt>
      <dd className="text-sm font-medium text-dark text-right">{value}</dd>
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
  }

  if (rows.length === 0) {
    return <p className="text-sm text-gray-400">Nema dodatnih detalja.</p>
  }

  return (
    <dl className="space-y-2">
      {rows.map(([label, value]) => (
        <PreviewRow key={label} label={label} value={value} />
      ))}
    </dl>
  )
}
