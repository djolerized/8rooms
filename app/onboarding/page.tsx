'use client'

import { useState, useEffect, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { User, Building2 } from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'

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

  // Proveravamo sesiju bez provere email_confirmed_at — korisnici bez potvrđenog
  // emaila su dozvoljeni da završe onboarding.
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
    `w-full px-3 py-2.5 border rounded-lg text-sm text-dark bg-white focus:outline-none focus:ring-2 transition-colors ${
      errors[field]
        ? 'border-red-400 focus:ring-red-200'
        : 'border-gray-300 focus:ring-primary/20 focus:border-primary'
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
        if (error) {
          console.error('[Onboarding] profiles UPDATE error:', error)
          throw error
        }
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
        if (profileError) {
          console.error('[Onboarding] profiles UPDATE error:', profileError)
          throw profileError
        }

        const { error: companyError } = await supabase
          .from('company_profiles')
          .upsert({ user_id: user.id, company_name: company.companyName.trim(), pib: company.pib.trim() })
        if (companyError) {
          console.error('[Onboarding] company_profiles UPSERT error:', companyError)
          throw companyError
        }
      }

      router.push('/')
      router.refresh()
    } catch (err) {
      console.error('[Onboarding] handleSubmit greška:', err)
      setServerError('Došlo je do greške. Pokušajte ponovo.')
    } finally {
      setLoading(false)
    }
  }

  if (authChecking) return null

  // --- Korak 1: Izbor tipa naloga ---
  if (step === 1) {
    return (
      <main className="min-h-[calc(100vh-128px)] bg-gray-50 flex items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-dark">Dobrodošli!</h1>
            <p className="text-gray-500 text-sm mt-2">Odaberite tip naloga da biste nastavili</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => selectType('individual')}
              className="bg-white rounded-xl border-2 border-gray-200 hover:border-primary p-8 flex flex-col items-center gap-4 transition-all group cursor-pointer"
            >
              <div className="w-16 h-16 rounded-full bg-gray-50 group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                <User className="w-8 h-8 text-gray-400 group-hover:text-primary transition-colors" />
              </div>
              <span className="text-base font-semibold text-dark">Fizičko lice</span>
            </button>
            <button
              onClick={() => selectType('company')}
              className="bg-white rounded-xl border-2 border-gray-200 hover:border-primary p-8 flex flex-col items-center gap-4 transition-all group cursor-pointer"
            >
              <div className="w-16 h-16 rounded-full bg-gray-50 group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                <Building2 className="w-8 h-8 text-gray-400 group-hover:text-primary transition-colors" />
              </div>
              <span className="text-base font-semibold text-dark">Firma / Pravno lice</span>
            </button>
          </div>
        </div>
      </main>
    )
  }

  // --- Korak 2: Unos podataka ---
  return (
    <main className="min-h-[calc(100vh-128px)] bg-gray-50 py-10 px-4">
      <div className="max-w-lg mx-auto">

        <div className="flex items-center gap-3 mb-7">
          <button
            onClick={() => { setStep(1); setErrors({}) }}
            className="text-sm text-gray-400 hover:text-primary transition-colors flex-shrink-0"
          >
            ← Nazad
          </button>
          <div className="text-center flex-1">
            <h1 className="text-2xl font-bold text-dark">
              {accountType === 'individual' ? 'Vaši podaci' : 'Podaci firme'}
            </h1>
            <p className="text-gray-500 text-sm mt-1">Popunite osnovne informacije</p>
          </div>
          <div className="w-14 flex-shrink-0" />
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8">
          <form onSubmit={handleSubmit} noValidate>

            {serverError && (
              <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {serverError}
              </div>
            )}

            {accountType === 'individual' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-dark mb-1">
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
                  <label className="block text-sm font-medium text-dark mb-1">
                    Telefon <span className="text-gray-400 font-normal">(opciono)</span>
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
                  <label className="block text-sm font-medium text-dark mb-1">
                    Grad <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={individual.cityId}
                    onChange={(e) => setInd('cityId', e.target.value)}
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

                <div>
                  <label className="block text-sm font-medium text-dark mb-1">
                    Adresa <span className="text-gray-400 font-normal">(opciono)</span>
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
                  <label className="block text-sm font-medium text-dark mb-1">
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
                  <label className="block text-sm font-medium text-dark mb-1">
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
                  <label className="block text-sm font-medium text-dark mb-1">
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
                  <label className="block text-sm font-medium text-dark mb-1">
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
                  <label className="block text-sm font-medium text-dark mb-1">
                    Grad <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={company.cityId}
                    onChange={(e) => setCom('cityId', e.target.value)}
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

                <div>
                  <label className="block text-sm font-medium text-dark mb-1">
                    Adresa <span className="text-gray-400 font-normal">(opciono)</span>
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
              className="w-full mt-6 py-2.5 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              {loading ? 'Čuvanje...' : 'Završi registraciju'}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}
