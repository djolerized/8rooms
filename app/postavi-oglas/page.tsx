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

// ─── Statički podaci ───────────────────────────────────────────────────────────

const CATEGORIES = [
  { id: 1, name: 'Motocikli',          slug: 'motocikli',        Icon: Bike },
  { id: 2, name: 'Električna vozila',  slug: 'elektricna-vozila', Icon: Zap },
  { id: 3, name: 'Kacige',             slug: 'kacige',            Icon: HardHat },
  { id: 4, name: 'Odeća',              slug: 'odeca',             Icon: Shirt },
  { id: 5, name: 'Obuća',              slug: 'obuca',             Icon: Footprints },
  { id: 6, name: 'Gume',               slug: 'gume',              Icon: CircleDot },
  { id: 7, name: 'Delovi',             slug: 'delovi',            Icon: Wrench },
  { id: 8, name: 'Oprema',             slug: 'oprema',            Icon: Package },
] as const

// Samo EUR za motocikle i električna vozila
const EUR_ONLY = new Set(['motocikli', 'elektricna-vozila'])

// ─── Tipovi ───────────────────────────────────────────────────────────────────

type Category = (typeof CATEGORIES)[number]
type City = { id: number; name: string; is_popular: boolean }
type Condition = 'novo' | 'polovno_garancija' | 'polovno'

type Step2Form = {
  condition: Condition
  price: string
  currency: 'EUR' | 'RSD'
  priceOnRequest: boolean
  cityId: string
  description: string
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
  const [step, setStep]                         = useState<1 | 2>(1)
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [cities, setCities]                     = useState<City[]>([])
  const [errors, setErrors]                     = useState<Record<string, string>>({})

  const [form, setForm] = useState<Step2Form>({
    condition:      'polovno',
    price:          '',
    currency:       'EUR',
    priceOnRequest: false,
    cityId:         '',
    description:    '',
  })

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

  // Učitaj gradove i grad iz profila korisnika
  useEffect(() => {
    if (authChecking) return
    async function load() {
      const [citiesRes, userRes] = await Promise.all([
        supabase
          .from('cities')
          .select('id, name, is_popular')
          .eq('is_active', true)
          .order('is_popular', { ascending: false })
          .order('name'),
        supabase.auth.getUser(),
      ])
      if (citiesRes.data) setCities(citiesRes.data)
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

  const eurOnly = selectedCategory ? EUR_ONLY.has(selectedCategory.slug) : false
  const popularCities = cities.filter((c) => c.is_popular)
  const otherCities   = cities.filter((c) => !c.is_popular)

  function selectCategory(cat: Category) {
    setSelectedCategory(cat)
    // Ako kategorija zahteva samo EUR, resetuj valutu
    if (EUR_ONLY.has(cat.slug)) {
      setForm((prev) => ({ ...prev, currency: 'EUR' }))
    }
    setStep(2)
    setErrors({})
  }

  function setField<K extends keyof Step2Form>(key: K, value: Step2Form[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => { const n = { ...prev }; delete n[key]; return n })
  }

  function validateStep2() {
    const e: Record<string, string> = {}
    if (!form.priceOnRequest) {
      if (!form.price.trim())
        e.price = 'Unesite cenu ili označite "Po dogovoru"'
      else if (isNaN(Number(form.price)) || Number(form.price) <= 0)
        e.price = 'Unesite ispravnu cenu'
    }
    if (!form.cityId) e.cityId = 'Odaberite grad'
    return e
  }

  function handleNext() {
    const errs = validateStep2()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    // Korak 3 — biće implementiran u sledećem tasku
    alert('Korak 3 (Detalji) — u razvoju')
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
          onStepClick={(s) => { setStep(s as 1 | 2); setErrors({}) }}
        />

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8 mt-6">
          <div className="space-y-5">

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
            onClick={handleNext}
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
