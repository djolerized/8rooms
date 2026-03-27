'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import {
  Bike,
  Zap,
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
  Lock,
} from 'lucide-react'
import { BaseballHelmet } from '@phosphor-icons/react'
import { useSupabase } from '@/components/providers/SupabaseProvider'
import { revalidateListingPaths, deleteImagesFromStorage, adminUpdateListing, adminDeleteListingImages, adminUpdateListingImage, adminInsertListingImages } from '@/app/oglas/actions'
import { isValidYouTubeUrl } from '@/lib/youtube'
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

// ─── Statički podaci ───────────────────────────────────────────────────────────

const CATEGORIES = [
  { id: 1,  name: 'Motocikli',         slug: 'motocikli',         Icon: Bike },
  { id: 10, name: 'Skuteri',           slug: 'skuteri',           Icon: Bike },
  { id: 9,  name: 'Kvadovi',           slug: 'kvadovi',           Icon: Bike },
  { id: 2,  name: 'Električna vozila', slug: 'elektricna-vozila', Icon: Zap },
  { id: 3,  name: 'Kacige',            slug: 'kacige',            Icon: BaseballHelmet },
  { id: 4,  name: 'Odeća',             slug: 'odeca',             Icon: Shirt },
  { id: 5,  name: 'Obuća',             slug: 'obuca',             Icon: Footprints },
  { id: 6,  name: 'Gume',              slug: 'gume',              Icon: CircleDot },
  { id: 7,  name: 'Delovi',            slug: 'delovi',            Icon: Wrench },
  { id: 8,  name: 'Oprema',            slug: 'oprema',            Icon: Package },
] as const

const EUR_ONLY = new Set(['motocikli', 'skuteri', 'elektricna-vozila', 'kvadovi'])

const CONDITIONS: { value: Condition; label: string }[] = [
  { value: 'novo',              label: 'Novo' },
  { value: 'polovno_garancija', label: 'Polovno sa garancijom' },
  { value: 'polovno',           label: 'Polovno' },
]

const STEP_LABELS = ['Osnovno', 'Detalji', 'Slike', 'Pregled']

const MAX_IMAGES    = 12
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 MB

// ─── Tipovi ───────────────────────────────────────────────────────────────────

type Category  = (typeof CATEGORIES)[number]
type City      = { id: number; name: string; is_popular: boolean }
type Brand     = { id: number; name: string; category_id: number }
type Condition = 'novo' | 'polovno_garancija' | 'polovno'
type Step      = 1 | 2 | 3 | 4

type StepForm = {
  condition:      Condition
  title:          string
  price:          string
  currency:       'EUR' | 'RSD'
  priceOnRequest: boolean
  cityId:         string
  description:    string
}

type ExistingImage = {
  kind:      'existing'
  dbId:      number
  url:       string
  isPrimary: boolean
}

type NewImage = {
  kind:      'new'
  tempId:    string
  file:      File
  preview:   string
  isPrimary: boolean
}

type DisplayImage = ExistingImage | NewImage

// ─── Title helper ─────────────────────────────────────────────────────────────

function generateTitle(params: {
  categorySlug:  string
  attributes:    Record<string, unknown>
  formTitle:     string
  evSubcategory: string
}): string {
  const { categorySlug, attributes: a, formTitle } = params
  const brand = String(a.brand || '')
  const model = String(a.model || '')
  const year  = String(a.year  || '')

  let titleParts: string[]

  switch (categorySlug) {
    case 'motocikli':
    case 'skuteri':
    case 'kvadovi':
    case 'elektricna-vozila':
      titleParts = [brand, model, year].filter(Boolean)
      break
    case 'kacige':
      titleParts = [brand, String(a.helmet_type || '')].filter(Boolean)
      break
    case 'odeca':
      titleParts = [brand, String(a.clothing_type || ''), String(a.gender || '')].filter(Boolean)
      break
    case 'obuca':
      titleParts = [brand, String(a.boot_type || '')].filter(Boolean)
      break
    case 'gume': {
      const w   = String(a.width        || '')
      const ar  = String(a.aspect_ratio || '')
      const rim = String(a.rim_size     || '')
      const dim = w && ar && rim ? `${w}/${ar} R${rim}` : ''
      titleParts = [dim].filter(Boolean)
      break
    }
    case 'delovi':
      titleParts = [String(a.compatible_brand || ''), formTitle].filter(Boolean)
      break
    case 'oprema':
      titleParts = [String(a.equipment_type || ''), formTitle].filter(Boolean)
      break
    default:
      titleParts = [formTitle].filter(Boolean)
  }

  return titleParts.join(' ')
}

// ─── Komponenta ───────────────────────────────────────────────────────────────

export default function UrediOglasPage() {
  const { supabase } = useSupabase()
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const listingId = Number(params.id)

  const [loading, setLoading]     = useState(true)
  const [loadError, setLoadError] = useState('')
  const [listingSlug, setListingSlug] = useState('')
  const [isAdmin, setIsAdmin]     = useState(false)

  const [step, setStep]                         = useState<Step>(1)
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [cities, setCities]                     = useState<City[]>([])
  const [brands, setBrands]                     = useState<Brand[]>([])
  const [errors, setErrors]                     = useState<Record<string, string>>({})

  // Step 1 — Osnovno
  const [form, setForm] = useState<StepForm>({
    condition:      'polovno',
    title:          '',
    price:          '',
    currency:       'EUR',
    priceOnRequest: false,
    cityId:         '',
    description:    '',
  })

  // Step 2 — Detalji
  const [attributes, setAttributes]       = useState<Record<string, unknown>>({})
  const [brandId, setBrandId]             = useState<string>('')
  const [evSubcategory, setEvSubcategory] = useState<string>('')
  const [quadType, setQuadType]           = useState<string>('')

  // Step 3 — Slike
  const [displayImages, setDisplayImages]           = useState<DisplayImage[]>([])
  const [deletedExistingIds, setDeletedExistingIds] = useState<number[]>([])
  const [deletedExistingUrls, setDeletedExistingUrls] = useState<string[]>([])
  const [draggingOver, setDraggingOver]             = useState(false)
  const [draggedIdx, setDraggedIdx]                 = useState<number | null>(null)
  const [imageErrors, setImageErrors]               = useState<string[]>([])
  const [youtubeUrl, setYoutubeUrl]                 = useState('')
  const fileInputRef                                = useRef<HTMLInputElement>(null)

  // Step 4 — Čuvanje
  const [saving, setSaving]       = useState(false)
  const [saveError, setSaveError] = useState('')

  // Cleanup object URL-ova pri unmount
  useEffect(() => {
    return () => {
      setDisplayImages((prev) => {
        prev.forEach((img) => {
          if (img.kind === 'new') URL.revokeObjectURL(img.preview)
        })
        return prev
      })
    }
  }, [])

  // Učitaj oglas + resurse
  useEffect(() => {
    if (isNaN(listingId) || listingId <= 0) {
      setLoadError('Neispravni ID oglasa.')
      setLoading(false)
      return
    }

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/prijava?callbackUrl=/moj-nalog')
        return
      }

      const [citiesRes, brandsRes, listingRes] = await Promise.all([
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
        supabase
          .from('listings')
          .select(
            'id, slug, category_id, brand_id, title, description, price, price_currency, price_on_request, city_id, condition, ev_subcategory, quad_type, youtube_url, attributes, user_id'
          )
          .eq('id', listingId)
          .single(),
      ])

      if (citiesRes.data) setCities(citiesRes.data)
      if (brandsRes.data) setBrands(brandsRes.data)

      // Proveri admin status
      const { data: profile } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', user.id)
        .single()
      const userIsAdmin = !!profile?.is_admin
      setIsAdmin(userIsAdmin)

      if (listingRes.error || !listingRes.data) {
        setLoadError('Oglas nije pronađen.')
        setLoading(false)
        return
      }

      const listing = listingRes.data

      // Proveri da li je korisnik vlasnik (admin može da uređuje sve)
      if (!userIsAdmin && listing.user_id !== user.id) {
        setLoadError('Nemate dozvolu za uređivanje ovog oglasa.')
        setLoading(false)
        return
      }

      // Postavi kategoriju
      const cat = CATEGORIES.find((c) => c.id === listing.category_id) ?? null
      setSelectedCategory(cat)
      setListingSlug(listing.slug)

      // Postavi formu
      setForm({
        condition:      (listing.condition as Condition) ?? 'polovno',
        title:          listing.title ?? '',
        price:          listing.price != null ? String(listing.price) : '',
        currency:       (listing.price_currency as 'EUR' | 'RSD') ?? 'EUR',
        priceOnRequest: listing.price_on_request ?? false,
        cityId:         listing.city_id != null ? String(listing.city_id) : '',
        description:    listing.description ?? '',
      })

      // Postavi atribute i podkategoriju
      setAttributes((listing.attributes as Record<string, unknown>) ?? {})
      setEvSubcategory(listing.ev_subcategory ?? '')
      setQuadType(listing.quad_type ?? '')
      setYoutubeUrl(listing.youtube_url ?? '')

      // Postavi brandId za kategorije koje ga koriste kao dropdown
      const catId = listing.category_id
      const loadedBrands = brandsRes.data ?? []

      if ([1, 3, 9, 10].includes(catId) && listing.brand_id) {
        setBrandId(String(listing.brand_id))
      } else if (catId === 2 && listing.ev_subcategory === 'elektricni-motor' && listing.brand_id) {
        setBrandId(String(listing.brand_id))
      } else if (catId === 7) {
        // Za Delovi: nađi brand po imenu iz attributes.compatible_brand
        const compatName = (listing.attributes as Record<string, unknown>)?.compatible_brand as string
        const matched = loadedBrands.find((b) => b.name === compatName && b.category_id === 1)
        if (matched) setBrandId(String(matched.id))
      }

      // Učitaj slike
      const { data: imagesData } = await supabase
        .from('listing_images')
        .select('id, url, order, is_primary')
        .eq('listing_id', listingId)
        .order('order')

      if (imagesData) {
        setDisplayImages(
          imagesData.map((img) => ({
            kind:      'existing' as const,
            dbId:      img.id,
            url:       img.url,
            isPrimary: img.is_primary,
          }))
        )
      }

      setLoading(false)
    }

    load()
  }, [supabase, router, listingId])

  const eurOnly       = selectedCategory ? EUR_ONLY.has(selectedCategory.slug) : false
  const popularCities = cities.filter((c) => c.is_popular)
  const otherCities   = cities.filter((c) => !c.is_popular)
  const motoBrands    = brands.filter((b) => b.category_id === 1)
  const evBrands      = brands.filter((b) => b.category_id === 2)
  const kacigaBrands  = brands.filter((b) => b.category_id === 3)
  const gumeBrands    = brands.filter((b) => b.category_id === 6)

  function setField<K extends keyof StepForm>(key: K, value: StepForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => { const n = { ...prev }; delete n[key]; return n })
  }

  // ─── Validacija ───────────────────────────────────────────────────────────────

  function validateStep1() {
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

  function validateStep2(): Record<string, string> {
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

    return e
  }

  // ─── Navigation ───────────────────────────────────────────────────────────────

  function handleNextFromStep1() {
    const errs = validateStep1()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setErrors({})
    setStep(2)
  }

  function handleNextFromStep2() {
    const errs = validateStep2()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setErrors({})
    setStep(3)
  }

  // ─── Image handlers ───────────────────────────────────────────────────────────

  function addFiles(files: FileList | File[]) {
    const errs: string[] = []
    const newImgs: NewImage[] = []

    for (const file of Array.from(files)) {
      if (displayImages.length + newImgs.length >= MAX_IMAGES) {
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
      newImgs.push({
        kind:      'new',
        tempId:    Math.random().toString(36).slice(2),
        file,
        preview:   URL.createObjectURL(file),
        isPrimary: displayImages.length === 0 && newImgs.length === 0,
      })
    }

    setImageErrors(errs)
    if (newImgs.length > 0) setDisplayImages((prev) => [...prev, ...newImgs])
  }

  function removeImage(idx: number) {
    setDisplayImages((prev) => {
      const img  = prev[idx]
      const next = prev.filter((_, i) => i !== idx)

      if (img.kind === 'existing') {
        setDeletedExistingIds((ids) => [...ids, img.dbId])
        setDeletedExistingUrls((urls) => [...urls, img.url])
      } else {
        URL.revokeObjectURL(img.preview)
      }

      // Ako je uklonjena naslovna i ima još slika, prva postaje naslovna
      if (img.isPrimary && next.length > 0) {
        next[0] = { ...next[0], isPrimary: true }
      }

      return next
    })
  }

  function setPrimary(idx: number) {
    setDisplayImages((prev) => prev.map((img, i) => ({ ...img, isPrimary: i === idx })))
  }

  function reorderImages(fromIdx: number, toIdx: number) {
    if (fromIdx === toIdx) return
    setDisplayImages((prev) => {
      const next = [...prev]
      const [item] = next.splice(fromIdx, 1)
      next.splice(toIdx, 0, item)
      return next
    })
  }

  function handleZoneDrop(e: React.DragEvent) {
    e.preventDefault()
    setDraggingOver(false)
    if (e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files)
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      addFiles(e.target.files)
      e.target.value = ''
    }
  }

  // ─── Čuvanje oglasa ───────────────────────────────────────────────────────────

  async function handleSave() {
    setSaving(true)
    setSaveError('')

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/prijava'); return }

      const newTitle = generateTitle({
        categorySlug:  selectedCategory!.slug,
        attributes,
        formTitle:     form.title,
        evSubcategory,
      })

      const catId = selectedCategory!.id
      const listingBrandId =
        [1, 3, 6, 9, 10].includes(catId) && brandId
          ? parseInt(brandId)
          : catId === 2 && evSubcategory === 'elektricni-motor' && brandId
            ? parseInt(brandId)
            : null

      // UPDATE listings (slug se ne menja)
      const updateData = {
        brand_id:         listingBrandId,
        title:            newTitle || form.title,
        description:      form.description || null,
        price:            form.priceOnRequest ? null : parseFloat(form.price),
        price_currency:   form.currency,
        price_on_request: form.priceOnRequest,
        city_id:          parseInt(form.cityId),
        condition:        form.condition,
        ev_subcategory:   evSubcategory || null,
        quad_type:        quadType || null,
        youtube_url:      youtubeUrl && isValidYouTubeUrl(youtubeUrl) ? youtubeUrl : null,
        attributes,
        updated_at:       new Date().toISOString(),
      }

      if (isAdmin) {
        const result = await adminUpdateListing(listingId, updateData)
        if (result.error) throw new Error(result.error)
      } else {
        const { error: updateError } = await supabase
          .from('listings')
          .update(updateData)
          .eq('id', listingId)
          .eq('user_id', user.id)
        if (updateError) throw updateError
      }

      // 1. Obriši označene slike (iz baze i Storage)
      if (deletedExistingIds.length > 0) {
        await deleteImagesFromStorage(deletedExistingUrls)
        if (isAdmin) {
          const result = await adminDeleteListingImages(deletedExistingIds)
          if (result.error) throw new Error(result.error)
        } else {
          const { error: delErr } = await supabase
            .from('listing_images')
            .delete()
            .in('id', deletedExistingIds)
          if (delErr) throw delErr
        }
      }

      // 2. Ažuriraj redosled i naslovnu za preostale existing slike
      const existingUpdates = displayImages
        .map((img, order) => img.kind === 'existing' ? { img, order } : null)
        .filter(Boolean) as { img: ExistingImage; order: number }[]

      for (const { img, order } of existingUpdates) {
        if (isAdmin) {
          const result = await adminUpdateListingImage(img.dbId, { order, is_primary: img.isPrimary })
          if (result.error) throw new Error(result.error)
        } else {
          await supabase
            .from('listing_images')
            .update({ order, is_primary: img.isPrimary })
            .eq('id', img.dbId)
        }
      }

      // 3. Upload novih slika i INSERT
      const newInserts: { listing_id: number; url: string; order: number; is_primary: boolean }[] = []

      for (let i = 0; i < displayImages.length; i++) {
        const img = displayImages[i]
        if (img.kind !== 'new') continue

        const path = `${user.id}/${listingId}_${Date.now()}_${i}.jpg`

        // Apply watermark via server API
        const formData = new FormData()
        formData.append('image', img.file)
        const wmRes = await fetch('/api/watermark', { method: 'POST', body: formData })
        if (!wmRes.ok) throw new Error('Watermark failed')
        const watermarkedBlob = await wmRes.blob()

        const { error: uploadErr } = await supabase.storage
          .from('listing-images')
          .upload(path, watermarkedBlob, { upsert: false, contentType: 'image/jpeg' })
        if (uploadErr) throw uploadErr

        const { data: { publicUrl } } = supabase.storage
          .from('listing-images')
          .getPublicUrl(path)

        newInserts.push({ listing_id: listingId, url: publicUrl, order: i, is_primary: img.isPrimary })
      }

      if (newInserts.length > 0) {
        if (isAdmin) {
          const result = await adminInsertListingImages(newInserts)
          if (result.error) throw new Error(result.error)
        } else {
          const { error: insertErr } = await supabase.from('listing_images').insert(newInserts)
          if (insertErr) throw insertErr
        }
      }

      await revalidateListingPaths(listingSlug, selectedCategory!.slug)
      router.push(`/oglas/${listingSlug}`)
    } catch (err) {
      console.error(err)
      setSaveError('Greška pri čuvanju oglasa. Pokušajte ponovo.')
      setSaving(false)
    }
  }

  const inputCls = (field: string) =>
    `w-full px-3 py-2.5 border rounded-lg text-sm text-dark bg-white focus:outline-none focus:ring-2 transition-colors ${
      errors[field]
        ? 'border-red-400 focus:ring-red-200'
        : 'border-gray-300 focus:ring-primary/20 focus:border-primary'
    }`

  // ─── Loading / Error ──────────────────────────────────────────────────────────

  if (loading) {
    return (
      <main className="min-h-[calc(100vh-128px)] bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </main>
    )
  }

  if (loadError) {
    return (
      <main className="min-h-[calc(100vh-128px)] bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-dark font-semibold mb-3">{loadError}</p>
          <button
            onClick={() => router.back()}
            className="text-sm text-primary hover:underline"
          >
            ← Nazad
          </button>
        </div>
      </main>
    )
  }

  // ─── Derived state ────────────────────────────────────────────────────────────

  const conditionLabel = CONDITIONS.find((c) => c.value === form.condition)?.label ?? ''
  const cityName       = cities.find((c) => String(c.id) === form.cityId)?.name ?? ''
  const primaryImage   = displayImages.find((img) => img.isPrimary) ?? displayImages[0]
  const primaryUrl     = primaryImage?.kind === 'existing'
    ? primaryImage.url
    : primaryImage?.kind === 'new'
      ? primaryImage.preview
      : null

  const prevStep = step > 1 ? (step - 1) as Step : null

  // ─── Render ───────────────────────────────────────────────────────────────────

  return (
    <main className="min-h-[calc(100vh-128px)] bg-gray-50 py-10 px-4">
      <div className="max-w-lg mx-auto">

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          {prevStep !== null ? (
            <button
              onClick={() => { setStep(prevStep); setErrors({}) }}
              className="text-sm text-gray-400 hover:text-primary transition-colors flex-shrink-0"
            >
              ← Nazad
            </button>
          ) : (
            <button
              onClick={() => router.push(`/oglas/${listingSlug}`)}
              className="text-sm text-gray-400 hover:text-primary transition-colors flex-shrink-0"
            >
              ← Odustani
            </button>
          )}
          <div className="text-center flex-1">
            <h1 className="text-2xl font-bold text-dark">Uredi oglas</h1>
          </div>
          <div className="w-16 flex-shrink-0" />
        </div>

        {/* Kategorija badge — zaključana */}
        {selectedCategory && (() => {
          const { Icon } = selectedCategory
          return (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 rounded-full text-sm text-gray-500 w-fit mx-auto mb-4">
              <Icon className="w-4 h-4" />
              <span className="font-medium">{selectedCategory.name}</span>
              <Lock className="w-3 h-3 text-gray-400" />
            </div>
          )
        })()}

        <StepIndicator
          currentStep={step}
          onStepClick={(s) => { setStep(s as Step); setErrors({}) }}
        />

        {/* ─── Korak 1: Osnovno ──────────────────────────────────────────────── */}

        {step === 1 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8 mt-6">
            <div className="space-y-5">

              {/* Naziv — samo Delovi i Oprema */}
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
                  {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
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
                    className="accent-primary w-4 h-4"
                  />
                  <span className="text-sm text-gray-600">Po dogovoru</span>
                </label>
                {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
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
                {errors.cityId && <p className="text-xs text-red-500 mt-1">{errors.cityId}</p>}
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
              onClick={handleNextFromStep1}
              className="w-full mt-6 py-2.5 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark text-white rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              Dalje
              <ChevronRight size={16} />
            </button>
          </div>
        )}

        {/* ─── Korak 2: Detalji ──────────────────────────────────────────────── */}

        {step === 2 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8 mt-6">

            {selectedCategory?.id === 1 && (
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

            {selectedCategory?.id === 2 && (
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

            {selectedCategory?.id === 3 && (
              <KacigaForm
                attrs={attributes}
                onChange={setAttributes}
                brandId={brandId}
                onBrandChange={setBrandId}
                brands={kacigaBrands}
                errors={errors}
              />
            )}

            {selectedCategory?.id === 4 && (
              <OdecaForm attrs={attributes} onChange={setAttributes} errors={errors} />
            )}

            {selectedCategory?.id === 5 && (
              <ObucaForm attrs={attributes} onChange={setAttributes} errors={errors} />
            )}

            {selectedCategory?.id === 6 && (
              <GumaForm
                attrs={attributes}
                onChange={setAttributes}
                brandId={brandId}
                onBrandChange={setBrandId}
                brands={gumeBrands}
                errors={errors}
              />
            )}

            {selectedCategory?.id === 7 && (
              <DeloviForm
                attrs={attributes}
                onChange={setAttributes}
                brandId={brandId}
                onBrandChange={setBrandId}
                motoBrands={motoBrands}
                errors={errors}
              />
            )}

            {selectedCategory?.id === 8 && (
              <OpremaForm attrs={attributes} onChange={setAttributes} errors={errors} />
            )}

            {selectedCategory?.id === 9 && (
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

            {selectedCategory?.id === 10 && (
              <SkuteriForm
                value={attributes}
                onChange={setAttributes}
                brandId={brandId}
                onBrandChange={setBrandId}
                errors={errors}
              />
            )}

            <button
              onClick={handleNextFromStep2}
              className="w-full mt-6 py-2.5 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark text-white rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              Dalje
              <ChevronRight size={16} />
            </button>
          </div>
        )}

        {/* ─── Korak 3: Slike ────────────────────────────────────────────────── */}

        {step === 3 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8 mt-6 space-y-5">

            <p className="text-xs text-gray-400 text-center">
              max {MAX_IMAGES} slika · JPG, PNG, WebP · max 5MB po slici
            </p>

            {/* Upload zona */}
            {displayImages.length < MAX_IMAGES && (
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
                <p className="text-xs text-gray-400 mt-1">JPG, PNG ili WebP · max 5MB</p>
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
            {displayImages.length > 0 ? (
              <>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {displayImages.map((img, idx) => {
                    const src = img.kind === 'existing' ? img.url : img.preview
                    const key = img.kind === 'existing' ? `e-${img.dbId}` : `n-${img.tempId}`

                    return (
                      <div
                        key={key}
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
                          src={src}
                          alt=""
                          className="w-full h-full object-cover"
                          draggable={false}
                        />

                        {img.isPrimary && (
                          <div className="absolute top-1 left-1 bg-primary text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow">
                            Naslovna
                          </div>
                        )}

                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-end gap-1 p-1.5">
                          {!img.isPrimary && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setPrimary(idx) }}
                              title="Postavi kao naslovnu sliku"
                              className="p-1.5 bg-white/95 hover:bg-white rounded-full text-primary transition-colors shadow"
                            >
                              <Star size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); removeImage(idx) }}
                            title="Ukloni sliku"
                            className="p-1.5 bg-white/95 hover:bg-white rounded-full text-red-500 transition-colors shadow"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <p className="text-xs text-gray-400 text-center">
                  Prevucite slike da promenite redosled · Pređite mišem da vidite opcije
                  <br />
                  <span className="font-medium">{displayImages.length}/{MAX_IMAGES}</span> slika
                </p>
              </>
            ) : (
              <div className="flex items-center gap-2 text-sm text-gray-400 justify-center py-2">
                <ImageIcon size={15} />
                <span>Nema slika</span>
              </div>
            )}

            {/* YouTube video */}
            <div className="border-t border-gray-200 pt-5">
              <label className="block text-sm font-medium text-dark mb-1.5">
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
                    : 'border-gray-300 focus:border-primary'
                }`}
              />
              {youtubeUrl && !isValidYouTubeUrl(youtubeUrl) ? (
                <p className="text-xs text-red-500 mt-1">Unesite validan YouTube URL</p>
              ) : (
                <p className="text-xs text-gray-400 mt-1">Dodajte video prezentaciju vašeg oglasa</p>
              )}
            </div>

            <button
              onClick={() => setStep(4)}
              className="w-full py-2.5 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark text-white rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              Dalje — Pregled
              <ChevronRight size={16} />
            </button>

          </div>
        )}

        {/* ─── Korak 4: Pregled i čuvanje ────────────────────────────────────── */}

        {step === 4 && (
          <div className="space-y-4 mt-6">

            {/* Naslovna slika + thumbnails */}
            {primaryUrl ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={primaryUrl}
                  alt="Naslovna slika"
                  className="w-full h-52 sm:h-64 object-cover"
                />
                {displayImages.length > 1 && (
                  <div className="flex gap-1.5 p-3 overflow-x-auto">
                    {displayImages.slice(0, 7).map((img) => {
                      const src = img.kind === 'existing' ? img.url : img.preview
                      const key = img.kind === 'existing' ? `e-${img.dbId}` : `n-${img.tempId}`
                      return (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={key}
                          src={src}
                          alt=""
                          className={`h-14 w-14 object-cover rounded flex-shrink-0 ${
                            img.isPrimary ? 'ring-2 ring-primary' : 'opacity-80'
                          }`}
                        />
                      )
                    })}
                    {displayImages.length > 7 && (
                      <div className="h-14 w-14 bg-gray-100 rounded flex items-center justify-center text-xs text-gray-500 flex-shrink-0 font-medium">
                        +{displayImages.length - 7}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex items-center gap-3 text-gray-400">
                <ImageIcon size={20} />
                <span className="text-sm">Bez slika</span>
              </div>
            )}

            {/* Osnovno */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Osnovno</h2>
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
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Detalji</h2>
              <AttributesPreview
                categorySlug={selectedCategory?.slug ?? ''}
                attributes={attributes}
                evSubcategory={evSubcategory}
              />
            </div>

            {/* Opis */}
            {form.description && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Opis</h2>
                <p className="text-sm text-dark whitespace-pre-wrap leading-relaxed">{form.description}</p>
              </div>
            )}

            {/* Greška pri čuvanju */}
            {saveError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-600">{saveError}</p>
              </div>
            )}

            {/* Dugme čuvanja */}
            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-3 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark disabled:bg-primary/60 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Čuvam oglas...
                </>
              ) : (
                <>
                  <CheckCircle size={16} />
                  Sačuvaj oglas
                </>
              )}
            </button>

          </div>
        )}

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
              <div className={`h-px w-5 sm:w-8 flex-shrink-0 ${isDone ? 'bg-primary' : 'bg-gray-200'}`} />
            )}
            {isDone ? (
              <button type="button" onClick={() => onStepClick(num)}>{pill}</button>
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
      if (a.brand)           rows.push(['Marka',          String(a.brand)])
      if (a.model)           rows.push(['Model',          String(a.model)])
      if (a.year)            rows.push(['Godište',        String(a.year)])
      if (a.motorcycle_type) rows.push(['Tip',            String(a.motorcycle_type)])
      if (a.engine_cc)       rows.push(['Kubikaža',       `${a.engine_cc} cc`])
      if (a.power_kw)        rows.push(['Snaga',          `${a.power_kw} kW`])
      if (a.mileage !== '' && a.mileage !== undefined)
                             rows.push(['Kilometraža',    `${Number(a.mileage).toLocaleString('sr-RS')} km`])
      if (a.transmission)    rows.push(['Menjač',         String(a.transmission)])
      if (a.color)           rows.push(['Boja',           String(a.color)])
      if (a.not_registered)  rows.push(['Registracija',   'Nije registrovan'])
      else if (a.registration_until)
                             rows.push(['Registrovan do', String(a.registration_until)])
      const extra = (a.extra_equipment as string[] | undefined) ?? []
      if (extra.length > 0)  rows.push(['Dodatna oprema', extra.join(', ')])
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
      if (a.brand)       rows.push(['Marka',      String(a.brand)])
      if (a.model)       rows.push(['Model',      String(a.model)])
      if (a.helmet_type) rows.push(['Tip kacige', String(a.helmet_type)])
      if (a.size)        rows.push(['Veličina',   String(a.size)])
      break
    }
    case 'odeca': {
      if (a.clothing_type) rows.push(['Tip odeće', String(a.clothing_type)])
      if (a.brand)         rows.push(['Marka',     String(a.brand)])
      if (a.size)          rows.push(['Veličina',  String(a.size)])
      if (a.gender)        rows.push(['Pol',       String(a.gender)])
      if (a.material)      rows.push(['Materijal', String(a.material)])
      break
    }
    case 'obuca': {
      if (a.boot_type) rows.push(['Tip obuće',     String(a.boot_type)])
      if (a.brand)     rows.push(['Marka',         String(a.brand)])
      if (a.size_eu)   rows.push(['Veličina (EU)', String(a.size_eu)])
      if (a.gender)    rows.push(['Pol',           String(a.gender)])
      break
    }
    case 'gume': {
      if (a.brand) rows.push(['Proizvođač', String(a.brand)])
      const w   = a.width        ? String(a.width)        : ''
      const ar  = a.aspect_ratio ? String(a.aspect_ratio) : ''
      const rim = a.rim_size     ? String(a.rim_size)     : ''
      if (w && ar && rim) rows.push(['Dimenzija', `${w}/${ar} R${rim}`])
      if (a.position) rows.push(['Pozicija',   String(a.position)])
      if (a.dot)      rows.push(['DOT oznaka', String(a.dot)])
      break
    }
    case 'delovi': {
      if (a.compatible_brand) rows.push(['Kompatibilna marka', String(a.compatible_brand)])
      break
    }
    case 'oprema': {
      if (a.equipment_type) rows.push(['Tip opreme', String(a.equipment_type)])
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
