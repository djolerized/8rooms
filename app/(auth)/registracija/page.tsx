'use client'

import { useState, useEffect, FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, CheckCircle } from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'

type City = { id: number; name: string; is_popular: boolean }

type FormData = {
  email: string
  password: string
  confirmPassword: string
  firstName: string
  lastName: string
  phone: string
  cityId: string
  address: string
  isCompany: boolean
  companyName: string
  pib: string
  termsAccepted: boolean
}

function validate(d: FormData): Record<string, string> {
  const e: Record<string, string> = {}

  if (!d.email) e.email = 'Email adresa je obavezna'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) e.email = 'Unesite ispravnu email adresu'

  if (!d.password) e.password = 'Lozinka je obavezna'
  else if (d.password.length < 8) e.password = 'Lozinka mora imati najmanje 8 karaktera'

  if (!d.confirmPassword) e.confirmPassword = 'Potvrdite lozinku'
  else if (d.password !== d.confirmPassword) e.confirmPassword = 'Lozinke se ne poklapaju'

  if (!d.firstName.trim()) e.firstName = 'Ime je obavezno'
  if (!d.lastName.trim()) e.lastName = 'Prezime je obavezno'

  if (!d.cityId) e.cityId = 'Grad je obavezan'

  if (d.isCompany) {
    if (!d.companyName.trim()) e.companyName = 'Naziv firme je obavezan'
    if (!d.pib.trim()) e.pib = 'PIB je obavezan'
    else if (!/^\d{9}$/.test(d.pib.trim())) e.pib = 'PIB mora imati 9 cifara'
  }

  if (!d.termsAccepted) e.termsAccepted = 'Morate prihvatiti uslove korišćenja'

  return e
}

export default function RegistracijaPage() {
  const { supabase } = useSupabase()
  const router = useRouter()

  const [cities, setCities] = useState<City[]>([])
  const [form, setForm] = useState<FormData>({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    phone: '',
    cityId: '',
    address: '',
    isCompany: false,
    companyName: '',
    pib: '',
    termsAccepted: false,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    supabase
      .from('cities')
      .select('id, name, is_popular')
      .eq('is_active', true)
      .order('is_popular', { ascending: false })
      .order('name')
      .then(({ data }) => {
        if (data) setCities(data)
      })
  }, [supabase])

  function setField<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setServerError('')

    const errs = validate(form)
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }

    setLoading(true)

    try {
      const displayName = `${form.firstName.trim()} ${form.lastName.trim()}`

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: { display_name: displayName },
        },
      })

      if (authError) {
        if (authError.message.toLowerCase().includes('already registered')) {
          setServerError('Email adresa je već registrovana.')
        } else {
          setServerError('Došlo je do greške. Pokušajte ponovo.')
        }
        return
      }

      if (!authData.user) {
        setServerError('Došlo je do greške. Pokušajte ponovo.')
        return
      }

      // Upsert profil — trigger kreira red, mi ažuriramo sva polja
      await supabase.from('profiles').upsert({
        id: authData.user.id,
        display_name: displayName,
        phone: form.phone.trim() || null,
        city_id: form.cityId ? parseInt(form.cityId) : null,
        address: form.address.trim() || null,
        is_company: form.isCompany,
      })

      // Firmeni profil
      if (form.isCompany) {
        await supabase.from('company_profiles').insert({
          user_id: authData.user.id,
          company_name: form.companyName.trim(),
          pib: form.pib.trim() || null,
        })
      }

      if (authData.session) {
        router.push('/moj-nalog')
        router.refresh()
      } else {
        // Email potvrda je potrebna
        setSuccess(true)
      }
    } catch {
      setServerError('Došlo je do greške. Pokušajte ponovo.')
    } finally {
      setLoading(false)
    }
  }

  const popularCities = cities.filter((c) => c.is_popular)
  const otherCities = cities.filter((c) => !c.is_popular)

  const inputCls = (field: string) =>
    `w-full px-3 py-2.5 border rounded-lg text-sm text-dark bg-white focus:outline-none focus:ring-2 transition-colors ${
      errors[field]
        ? 'border-red-400 focus:ring-red-200'
        : 'border-gray-300 focus:ring-primary/20 focus:border-primary'
    }`

  // --- Ekran uspešne registracije ---
  if (success) {
    return (
      <main className="min-h-[calc(100vh-128px)] bg-gray-50 flex items-center justify-center px-4 py-12">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-9 h-9 text-green-500" />
          </div>
          <h2 className="text-xl font-bold text-dark mb-2">Nalog je kreiran!</h2>
          <p className="text-gray-500 text-sm leading-relaxed mb-6">
            Proverite email da biste potvrdili registraciju, pa se prijavite.
          </p>
          <Link
            href="/prijava"
            className="inline-block w-full py-2.5 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark text-white rounded-lg transition-colors text-center"
          >
            Idi na prijavu
          </Link>
        </div>
      </main>
    )
  }

  // --- Forma ---
  return (
    <main className="min-h-[calc(100vh-128px)] bg-gray-50 py-10 px-4">
      <div className="max-w-lg mx-auto">

        {/* Zaglavlje */}
        <div className="text-center mb-7">
          <h1 className="text-2xl font-bold text-dark">Registracija</h1>
          <p className="text-gray-500 text-sm mt-1">Kreirajte besplatan nalog</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8">
          <form onSubmit={handleSubmit} noValidate>

            {/* Greška sa servera */}
            {serverError && (
              <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {serverError}
              </div>
            )}

            {/* Ime i Prezime */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-sm font-medium text-dark mb-1">
                  Ime <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={(e) => setField('firstName', e.target.value)}
                  className={inputCls('firstName')}
                  placeholder="Marko"
                  autoComplete="given-name"
                />
                {errors.firstName && (
                  <p className="text-xs text-red-500 mt-1">{errors.firstName}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-dark mb-1">
                  Prezime <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={(e) => setField('lastName', e.target.value)}
                  className={inputCls('lastName')}
                  placeholder="Petrović"
                  autoComplete="family-name"
                />
                {errors.lastName && (
                  <p className="text-xs text-red-500 mt-1">{errors.lastName}</p>
                )}
              </div>
            </div>

            {/* Email */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-dark mb-1">
                Email adresa <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                className={inputCls('email')}
                placeholder="marko@email.com"
                autoComplete="email"
              />
              {errors.email && (
                <p className="text-xs text-red-500 mt-1">{errors.email}</p>
              )}
            </div>

            {/* Lozinka */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-dark mb-1">
                Lozinka <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setField('password', e.target.value)}
                  className={`${inputCls('password')} pr-10`}
                  placeholder="Min. 8 karaktera"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute inset-y-0 right-0 px-3 text-gray-400 hover:text-gray-600 transition-colors"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Sakrij lozinku' : 'Prikaži lozinku'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-500 mt-1">{errors.password}</p>
              )}
            </div>

            {/* Potvrda lozinke */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-dark mb-1">
                Potvrdite lozinku <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={(e) => setField('confirmPassword', e.target.value)}
                  className={`${inputCls('confirmPassword')} pr-10`}
                  placeholder="Ponovite lozinku"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((s) => !s)}
                  className="absolute inset-y-0 right-0 px-3 text-gray-400 hover:text-gray-600 transition-colors"
                  tabIndex={-1}
                  aria-label={showConfirmPassword ? 'Sakrij lozinku' : 'Prikaži lozinku'}
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-xs text-red-500 mt-1">{errors.confirmPassword}</p>
              )}
            </div>

            {/* Telefon */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-dark mb-1">
                Telefon{' '}
                <span className="text-gray-400 font-normal">(opciono)</span>
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setField('phone', e.target.value)}
                className={inputCls('phone')}
                placeholder="+381 60 123 4567"
                autoComplete="tel"
              />
            </div>

            {/* Grad */}
            <div className="mb-4">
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
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                {otherCities.length > 0 && (
                  <optgroup label="Svi gradovi">
                    {otherCities.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              {errors.cityId && (
                <p className="text-xs text-red-500 mt-1">{errors.cityId}</p>
              )}
            </div>

            {/* Adresa */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-dark mb-1">
                Adresa{' '}
                <span className="text-gray-400 font-normal">(opciono)</span>
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setField('address', e.target.value)}
                className={inputCls('address')}
                placeholder="Ulica i broj"
                autoComplete="street-address"
              />
            </div>

            <hr className="border-gray-100 mb-5" />

            {/* Checkbox: Firma */}
            <div className="mb-4">
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={form.isCompany}
                  onChange={(e) => setField('isCompany', e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-gray-300 accent-primary cursor-pointer"
                />
                <span className="text-sm font-medium text-dark group-hover:text-primary transition-colors">
                  Registrujem se kao firma
                </span>
              </label>
            </div>

            {/* Polja za firmu */}
            {form.isCompany && (
              <div className="mb-5 pl-7 space-y-3">
                <div>
                  <label className="block text-sm font-medium text-dark mb-1">
                    Naziv firme <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.companyName}
                    onChange={(e) => setField('companyName', e.target.value)}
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
                    value={form.pib}
                    onChange={(e) =>
                      setField('pib', e.target.value.replace(/\D/g, '').slice(0, 9))
                    }
                    className={inputCls('pib')}
                    placeholder="123456789"
                    maxLength={9}
                  />
                  {errors.pib && (
                    <p className="text-xs text-red-500 mt-1">{errors.pib}</p>
                  )}
                </div>
              </div>
            )}

            <hr className="border-gray-100 mb-5" />

            {/* Checkbox: Uslovi korišćenja */}
            <div className="mb-6">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.termsAccepted}
                  onChange={(e) => setField('termsAccepted', e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-gray-300 accent-primary cursor-pointer"
                />
                <span className="text-sm text-dark">
                  Prihvatam{' '}
                  <Link
                    href="/uslovi-koriscenja"
                    className="text-primary hover:underline font-medium"
                    target="_blank"
                  >
                    uslove korišćenja
                  </Link>
                </span>
              </label>
              {errors.termsAccepted && (
                <p className="text-xs text-red-500 mt-1 pl-7">{errors.termsAccepted}</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              {loading ? 'Registracija...' : 'Registruj se'}
            </button>
          </form>

          {/* Link na prijavu */}
          <p className="text-center text-sm text-gray-500 mt-5">
            Već imate nalog?{' '}
            <Link href="/prijava" className="text-primary hover:underline font-medium">
              Prijavite se
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}
