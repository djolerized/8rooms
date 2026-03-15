'use client'

import { useState, useEffect, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { User, Building2 } from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'
import { slugify } from '@/lib/utils/slugify'
import { sendWelcome, notifyAdminNewUser } from '@/app/actions/email'

type City = { id: number; name: string; is_popular: boolean }
type AccountType = 'individual' | 'company'

type IndividualForm = {
  displayName: string
  phone: string
  cityId: string
  address: string
}

type CompanyForm = {
  companyName: string
  pib: string
  contactName: string
  phone: string
  cityId: string
  address: string
}

export default function OnboardingPage() {
  const { supabase } = useSupabase()
  const router = useRouter()

  const [authChecking, setAuthChecking] = useState(true)
  const [step, setStep] = useState<1 | 2>(1)
  const [accountType, setAccountType] = useState<AccountType | null>(null)
  const [cities, setCities] = useState<City[]>([])
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [individual, setIndividual] = useState<IndividualForm>({
    displayName: '',
    phone: '',
    cityId: '',
    address: '',
  })

  const [company, setCompany] = useState<CompanyForm>({
    companyName: '',
    pib: '',
    contactName: '',
    phone: '',
    cityId: '',
    address: '',
  })

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.push('/prijava')
      } else {
        setAuthChecking(false)
      }
    })
  }, [supabase, router])

  useEffect(() => {
    supabase
      .from('cities')
      .select('id, name, is_popular')
      .eq('is_active', true)
      .order('is_popular', { ascending: false })
      .order('name')
      .then(({ data }) => { if (data) setCities(data) })
  }, [supabase])

  const popularCities = cities.filter((c) => c.is_popular)
  const otherCities = cities.filter((c) => !c.is_popular)

  const inputCls = (field: string) =>
    `w-full border rounded-lg px-4 py-3 text-sm bg-white focus:outline-none focus:ring-0 placeholder:text-[#AAAAAA] transition-colors ${
      errors[field]
        ? 'border-red-400'
        : 'border-[#EBEBEB] focus:border-[#E86517]'
    }`

  const selectCls = (field: string) =>
    `w-full border rounded-lg px-4 py-3 text-sm bg-white focus:outline-none focus:ring-0 appearance-none transition-colors ${
      errors[field]
        ? 'border-red-400'
        : 'border-[#EBEBEB] focus:border-[#E86517]'
    }`

  function setInd<K extends keyof IndividualForm>(key: K, value: string) {
    setIndividual((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => { const n = { ...prev }; delete n[key]; return n })
  }

  function setCom<K extends keyof CompanyForm>(key: K, value: string) {
    setCompany((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => { const n = { ...prev }; delete n[key]; return n })
  }

  function selectType(type: AccountType) {
    setAccountType(type)
    setStep(2)
    setErrors({})
  }

  function validateIndividual() {
    const e: Record<string, string> = {}
    if (!individual.displayName.trim()) e.displayName = 'Ime i prezime je obavezno'
    if (!individual.cityId) e.cityId = 'Grad je obavezan'
    return e
  }

  function validateCompany() {
    const e: Record<string, string> = {}
    if (!company.companyName.trim()) e.companyName = 'Naziv firme je obavezan'
    if (!company.pib.trim()) e.pib = 'PIB je obavezan'
    else if (!/^\d{9}$/.test(company.pib.trim())) e.pib = 'PIB mora imati 9 cifara'
    if (!company.contactName.trim()) e.contactName = 'Ime kontakt osobe je obavezno'
    if (!company.phone.trim()) e.phone = 'Telefon je obavezan'
    if (!company.cityId) e.cityId = 'Grad je obavezan'
    return e
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setServerError('')

    const errs = accountType === 'individual' ? validateIndividual() : validateCompany()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }

    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/prijava')
        return
      }

      if (accountType === 'individual') {
        const { error } = await supabase
          .from('profiles')
          .update({
            display_name: individual.displayName.trim(),
            phone: individual.phone.trim() || null,
            city_id: individual.cityId ? parseInt(individual.cityId) : null,
            address: individual.address.trim() || null,
            is_company: false,
            onboarding_completed: true,
          })
          .eq('id', user.id)
        if (error) throw error
      } else {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({
            display_name: company.contactName.trim(),
            phone: company.phone.trim(),
            city_id: company.cityId ? parseInt(company.cityId) : null,
            address: company.address.trim() || null,
            is_company: true,
            onboarding_completed: true,
          })
          .eq('id', user.id)
        if (profileError) throw profileError

        const companyNameTrimmed = company.companyName.trim()
        const { error: companyError } = await supabase
          .from('company_profiles')
          .upsert({ user_id: user.id, company_name: companyNameTrimmed, slug: slugify(companyNameTrimmed), pib: company.pib.trim() })
        if (companyError) throw companyError
      }

      // Pošalji welcome email i admin notifikaciju (fire-and-forget)
      sendWelcome()
      notifyAdminNewUser()

      router.push('/')
      router.refresh()
    } catch {
      setServerError('Došlo je do greške. Pokušajte ponovo.')
    } finally {
      setLoading(false)
    }
  }

  if (authChecking) return null

  // --- Progress indikator ---
  const progressBar = (
    <div className="flex items-center justify-center gap-3 mb-8">
      <div className="flex items-center gap-2">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
          step >= 1 ? 'bg-[#E86517] text-white' : 'border border-[#EBEBEB] text-[#717171]'
        }`}>
          1
        </div>
        <span className={`text-xs font-medium ${step >= 1 ? 'text-[#E86517]' : 'text-[#717171]'}`}>
          Tip naloga
        </span>
      </div>
      <div className={`w-12 h-[2px] ${step >= 2 ? 'bg-[#E86517]' : 'bg-[#EBEBEB]'}`} />
      <div className="flex items-center gap-2">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
          step >= 2 ? 'bg-[#E86517] text-white' : 'border border-[#EBEBEB] text-[#717171]'
        }`}>
          2
        </div>
        <span className={`text-xs font-medium ${step >= 2 ? 'text-[#E86517]' : 'text-[#717171]'}`}>
          Podaci
        </span>
      </div>
    </div>
  )

  // --- Korak 1: Izbor tipa naloga ---
  if (step === 1) {
    return (
      <main className="min-h-[calc(100vh-128px)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[480px]">

          <p className="text-center text-xs font-medium text-[#717171] uppercase tracking-[0.05em] mb-2">
            Korak 1 od 2
          </p>
          {progressBar}

          <h2 className="text-[1.5rem] font-bold text-[#1A1A1A] text-center mb-2">Dobro došli!</h2>
          <p className="text-[#717171] text-sm text-center mb-8">Odaberite tip naloga da biste nastavili</p>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => selectType('individual')}
              className={`bg-white rounded-lg p-8 flex flex-col items-center gap-4 transition-all cursor-pointer ${
                accountType === 'individual'
                  ? 'border-2 border-[#E86517] text-[#E86517]'
                  : 'border border-[#EBEBEB] text-[#1A1A1A] hover:border-[#E86517]'
              }`}
            >
              <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                accountType === 'individual' ? 'bg-[#FFF5F0]' : 'bg-[#F7F7F7]'
              }`}>
                <User className={`w-8 h-8 transition-colors ${
                  accountType === 'individual' ? 'text-[#E86517]' : 'text-[#717171]'
                }`} />
              </div>
              <span className="text-base font-semibold">Fizičko lice</span>
            </button>
            <button
              onClick={() => selectType('company')}
              className={`bg-white rounded-lg p-8 flex flex-col items-center gap-4 transition-all cursor-pointer ${
                accountType === 'company'
                  ? 'border-2 border-[#E86517] text-[#E86517]'
                  : 'border border-[#EBEBEB] text-[#1A1A1A] hover:border-[#E86517]'
              }`}
            >
              <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                accountType === 'company' ? 'bg-[#FFF5F0]' : 'bg-[#F7F7F7]'
              }`}>
                <Building2 className={`w-8 h-8 transition-colors ${
                  accountType === 'company' ? 'text-[#E86517]' : 'text-[#717171]'
                }`} />
              </div>
              <span className="text-base font-semibold">Firma / Pravno lice</span>
            </button>
          </div>
        </div>
      </main>
    )
  }

  // --- Korak 2: Unos podataka ---
  return (
    <main className="min-h-[calc(100vh-128px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[480px]">

        <p className="text-center text-xs font-medium text-[#717171] uppercase tracking-[0.05em] mb-2">
          Korak 2 od 2
        </p>
        {progressBar}

        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => { setStep(1); setErrors({}) }}
            className="text-sm text-[#717171] hover:text-[#E86517] transition-colors"
          >
            &larr; Nazad
          </button>
          <h2 className="text-[1.5rem] font-bold text-[#1A1A1A] flex-1">
            {accountType === 'individual' ? 'Vaši podaci' : 'Podaci firme'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} noValidate>

          {serverError && (
            <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {serverError}
            </div>
          )}

          {accountType === 'individual' ? (
            <div className="space-y-4">
              <div>
                <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">
                  Ime i prezime <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={individual.displayName}
                  onChange={(e) => setInd('displayName', e.target.value)}
                  className={inputCls('displayName')}
                  placeholder="Marko Petrović"
                  autoComplete="name"
                />
                {errors.displayName && (
                  <p className="text-xs text-red-500 mt-1">{errors.displayName}</p>
                )}
              </div>

              <div>
                <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">
                  Telefon <span className="font-normal normal-case text-[#AAAAAA]">(opciono)</span>
                </label>
                <input
                  type="tel"
                  value={individual.phone}
                  onChange={(e) => setInd('phone', e.target.value)}
                  className={inputCls('phone')}
                  placeholder="+381 60 123 4567"
                  autoComplete="tel"
                />
              </div>

              <div>
                <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">
                  Grad <span className="text-red-500">*</span>
                </label>
                <select
                  value={individual.cityId}
                  onChange={(e) => setInd('cityId', e.target.value)}
                  className={selectCls('cityId')}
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

              <div>
                <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">
                  Adresa <span className="font-normal normal-case text-[#AAAAAA]">(opciono)</span>
                </label>
                <input
                  type="text"
                  value={individual.address}
                  onChange={(e) => setInd('address', e.target.value)}
                  className={inputCls('address')}
                  placeholder="Ulica i broj"
                  autoComplete="street-address"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">
                  Naziv firme <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={company.companyName}
                  onChange={(e) => setCom('companyName', e.target.value)}
                  className={inputCls('companyName')}
                  placeholder="Moto d.o.o."
                  autoComplete="organization"
                />
                {errors.companyName && (
                  <p className="text-xs text-red-500 mt-1">{errors.companyName}</p>
                )}
              </div>

              <div>
                <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">
                  PIB <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={company.pib}
                  onChange={(e) => setCom('pib', e.target.value.replace(/\D/g, '').slice(0, 9))}
                  className={inputCls('pib')}
                  placeholder="123456789"
                  maxLength={9}
                />
                {errors.pib && (
                  <p className="text-xs text-red-500 mt-1">{errors.pib}</p>
                )}
              </div>

              <div>
                <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">
                  Ime kontakt osobe <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={company.contactName}
                  onChange={(e) => setCom('contactName', e.target.value)}
                  className={inputCls('contactName')}
                  placeholder="Marko Petrović"
                  autoComplete="name"
                />
                {errors.contactName && (
                  <p className="text-xs text-red-500 mt-1">{errors.contactName}</p>
                )}
              </div>

              <div>
                <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">
                  Telefon <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={company.phone}
                  onChange={(e) => setCom('phone', e.target.value)}
                  className={inputCls('phone')}
                  placeholder="+381 11 123 4567"
                  autoComplete="tel"
                />
                {errors.phone && (
                  <p className="text-xs text-red-500 mt-1">{errors.phone}</p>
                )}
              </div>

              <div>
                <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">
                  Grad <span className="text-red-500">*</span>
                </label>
                <select
                  value={company.cityId}
                  onChange={(e) => setCom('cityId', e.target.value)}
                  className={selectCls('cityId')}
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

              <div>
                <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">
                  Adresa <span className="font-normal normal-case text-[#AAAAAA]">(opciono)</span>
                </label>
                <input
                  type="text"
                  value={company.address}
                  onChange={(e) => setCom('address', e.target.value)}
                  className={inputCls('address')}
                  placeholder="Ulica i broj"
                  autoComplete="street-address"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 py-3 px-6 text-sm font-semibold bg-[#E86517] hover:bg-[#C4530E] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            {loading ? 'Čuvanje...' : 'Završi registraciju'}
          </button>
        </form>
      </div>
    </main>
  )
}
