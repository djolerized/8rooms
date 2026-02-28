'use client'

import { useState, useEffect } from 'react'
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

// ─── Tipovi ───────────────────────────────────────────────────────────────────

type Category = (typeof CATEGORIES)[number]
type City     = { id: number; name: string; is_popular: boolean }
type Brand    = { id: number; name: string; category_id: number }
type Condition = 'novo' | 'polovno_garancija' | 'polovno'

type Step2Form = {
  condition:      Condition
  title:          string
  price:          string
  currency:       'EUR' | 'RSD'
  priceOnRequest: boolean
  cityId:         string
  description:    string
}

const CONDITIONS: { value: Condition; label: string }[] = [
  { value: 'novo',              label: 'Novo' },
  { value: 'polovno_garancija', label: 'Polovno sa garancijom' },
  { value: 'polovno',           label: 'Polovno' },
]

const STEP_LABELS = ['Kategorija', 'Osnovno', 'Detalji', 'Slike', 'Pregled']

// ─── Komponenta ───────────────────────────────────────────────────────────────

export default function PostaviOglasPage() {
  const { supabase } = useSupabase()
  const router = useRouter()

  const [authChecking, setAuthChecking]         = useState(true)
  const [step, setStep]                         = useState<1 | 2 | 3>(1)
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

  function selectCategory(cat: Category) {
    setSelectedCategory(cat)
    if (EUR_ONLY.has(cat.slug)) {
      setForm((prev) => ({ ...prev, currency: 'EUR' }))
    }
    // Reset step 3 state when category changes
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
      if (!brandId)               e.brand           = 'Odaberite marku'
      if (!a.model)               e.model           = 'Unesite model'
      if (!a.year)                e.year            = 'Odaberite godište'
      if (!a.motorcycle_type)     e.motorcycle_type = 'Odaberite tip motocikla'
      if (a.mileage === '' || a.mileage === undefined)
                                  e.mileage         = 'Unesite kilometražu'
      if (!a.transmission)        e.transmission    = 'Odaberite tip menjača'
    }

    if (catId === 2) {
      if (!evSubcategory)         e.evSubcategory = 'Odaberite podkategoriju'
      const brandOk = evSubcategory === 'elektricni-motor' ? !!brandId : !!(a.brand as string)?.trim()
      if (!brandOk)               e.brand         = 'Unesite marku'
      if (!a.year)                e.year          = 'Odaberite godište'
    }

    if (catId === 3) {
      if (!brandId)               e.brand       = 'Odaberite marku'
      if (!a.helmet_type)         e.helmet_type = 'Odaberite tip kacige'
      if (!a.size)                e.size        = 'Unesite veličinu'
    }

    if (catId === 4) {
      if (!a.clothing_type)       e.clothing_type = 'Odaberite tip odeće'
      if (!a.size)                e.size          = 'Unesite veličinu'
      if (!a.gender)              e.gender        = 'Odaberite pol'
      if (!a.material)            e.material      = 'Odaberite materijal'
    }

    if (catId === 5) {
      if (!a.boot_type)           e.boot_type = 'Odaberite tip obuće'
      if (!a.size_eu)             e.size_eu   = 'Unesite veličinu'
      if (!a.gender)              e.gender    = 'Odaberite pol'
    }

    if (catId === 6) {
      if (!(a.brand as string)?.trim()) e.brand        = 'Unesite proizvođača'
      if (!a.width)                     e.width        = 'Unesite širinu'
      if (!a.aspect_ratio)              e.aspect_ratio = 'Unesite visinu profila'
      if (!a.rim_size)                  e.rim_size     = 'Unesite prečnik felge'
      if (!a.position)                  e.position     = 'Odaberite poziciju'
    }

    // catId === 7 (Delovi): compatible_brand je opciono

    if (catId === 8) {
      if (!a.equipment_type)      e.equipment_type = 'Odaberite tip opreme'
    }

    return e
  }

  function handleNextFromStep2() {
    const errs = validateStep2()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setErrors({})
    setStep(3)
  }

  function handleNextFromStep3() {
    const errs = validateStep3()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    // Korak 4 — Slike (biće implementiran u sledećem tasku)
    alert('Korak 4 (Slike) — u razvoju')
  }

  const inputCls = (field: string) =>
    `w-full px-3 py-2.5 border rounded-lg text-sm text-dark bg-white focus:outline-none focus:ring-2 transition-colors ${
      errors[field]
        ? 'border-red-400 focus:ring-red-200'
        : 'border-gray-300 focus:ring-primary/20 focus:border-primary'
    }`

  if (authChecking) return null

  // ─── Korak 1: Odabir kategorije ────────────────────────────────────────────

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

  // ─── Korak 2: Osnovno ──────────────────────────────────────────────────────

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
            onStepClick={(s) => { setStep(s as 1 | 2 | 3); setErrors({}) }}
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

  // ─── Korak 3: Detalji ──────────────────────────────────────────────────────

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
          onStepClick={(s) => { setStep(s as 1 | 2 | 3); setErrors({}) }}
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
            <OdecaForm
              attrs={attributes}
              onChange={setAttributes}
              errors={errors}
            />
          )}

          {catId === 5 && (
            <ObucaForm
              attrs={attributes}
              onChange={setAttributes}
              errors={errors}
            />
          )}

          {catId === 6 && (
            <GumaForm
              attrs={attributes}
              onChange={setAttributes}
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
            <OpremaForm
              attrs={attributes}
              onChange={setAttributes}
              errors={errors}
            />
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

// ─── Step indicator ────────────────────────────────────────────────────────────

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
        const num = i + 1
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
