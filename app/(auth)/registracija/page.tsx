'use client'

import { useState, FormEvent } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff, CheckCircle } from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'

export default function RegistracijaPage() {
  const { supabase } = useSupabase()
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get('redirect')
  const claimId = searchParams.get('claim')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  function clearError(field: string) {
    setErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  function validate() {
    const e: Record<string, string> = {}
    if (!email) e.email = 'Email adresa je obavezna'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Unesite ispravnu email adresu'
    if (!password) e.password = 'Lozinka je obavezna'
    else if (password.length < 8) e.password = 'Lozinka mora imati najmanje 8 karaktera'
    return e
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setServerError('')

    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }

    setLoading(true)
    try {
      // Build post-auth redirect: onboarding first, then final destination
      let callbackNext = '/onboarding'
      if (redirectTo) {
        const finalUrl = claimId ? `${redirectTo}?claim=${claimId}` : redirectTo
        callbackNext = `/onboarding?redirect=${encodeURIComponent(finalUrl)}`
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(callbackNext)}`,
        },
      })

      if (error) {
        if (error.message.toLowerCase().includes('already registered')) {
          setServerError('Email adresa je već registrovana.')
        } else {
          setServerError(`Greška: ${error.message}`)
        }
        return
      }

      if (data.session) {
        router.push(callbackNext)
        router.refresh()
        return
      }

      setSuccess(true)
    } catch {
      setServerError('Došlo je do greške. Pokušajte ponovo.')
    } finally {
      setLoading(false)
    }
  }

  const inputCls = (field: string) =>
    `w-full border rounded-lg px-4 py-3 text-sm bg-white focus:outline-none focus:ring-0 placeholder:text-[#AAAAAA] transition-colors ${
      errors[field]
        ? 'border-red-400'
        : 'border-[#EBEBEB] focus:border-[#E86517]'
    }`

  if (success) {
    return (
      <main className="min-h-[calc(100vh-128px)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[400px] text-center">
          <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-9 h-9 text-green-500" />
          </div>
          <h2 className="text-xl font-bold text-[#1A1A1A] mb-2">Proverite email</h2>
          <p className="text-[#717171] text-sm leading-relaxed mb-6">
            Proverite email i kliknite na link za potvrdu.
          </p>
          <Link
            href="/prijava"
            className="inline-block w-full py-3 px-6 text-sm font-semibold bg-[#E86517] hover:bg-[#C4530E] text-white rounded-lg transition-colors text-center"
          >
            Idi na prijavu
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-[calc(100vh-128px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[400px]">

        <h2 className="text-[1.5rem] font-bold text-[#1A1A1A] mb-6">Registruj se</h2>

        <form onSubmit={handleSubmit} noValidate>

          {serverError && (
            <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {serverError}
            </div>
          )}

          {/* Email */}
          <div className="mb-4">
            <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">
              Email adresa
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); clearError('email') }}
              className={inputCls('email')}
              placeholder="marko@email.com"
              autoComplete="email"
            />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>

          {/* Lozinka */}
          <div className="mb-6">
            <label className="block uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em] mb-1.5">
              Lozinka
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => { setPassword(e.target.value); clearError('password') }}
                className={`${inputCls('password')} pr-10`}
                placeholder="Min. 8 karaktera"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute inset-y-0 right-0 px-3 text-[#AAAAAA] hover:text-[#717171] transition-colors"
                tabIndex={-1}
                aria-label={showPassword ? 'Sakrij lozinku' : 'Prikaži lozinku'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-6 text-sm font-semibold bg-[#E86517] hover:bg-[#C4530E] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            {loading ? 'Registracija...' : 'Registruj se'}
          </button>
        </form>

        <p className="text-center text-sm text-[#717171] mt-6">
          Već imaš nalog?{' '}
          <Link
            href={redirectTo ? `/prijava?redirect=${encodeURIComponent(redirectTo)}${claimId ? `&claim=${claimId}` : ''}` : '/prijava'}
            className="text-[#E86517] hover:underline font-medium"
          >
            Prijavi se
          </Link>
        </p>
      </div>
    </main>
  )
}
