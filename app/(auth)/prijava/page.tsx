'use client'

import { useState, FormEvent } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff, Mail } from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'

export default function PrijavaPage() {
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
  const [showResend, setShowResend] = useState(false)
  const [resendEmail, setResendEmail] = useState('')
  const [resendLoading, setResendLoading] = useState(false)
  const [resendMessage, setResendMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  function validate() {
    const e: Record<string, string> = {}
    if (!email) e.email = 'Email adresa je obavezna'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Unesite ispravnu email adresu'
    if (!password) e.password = 'Lozinka je obavezna'
    return e
  }

  function clearError(field: string) {
    setErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      return next
    })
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
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        if (
          error.message.toLowerCase().includes('invalid') ||
          error.message.toLowerCase().includes('credentials')
        ) {
          setServerError('Pogrešan email ili lozinka.')
        } else if (error.message.toLowerCase().includes('email not confirmed')) {
          setServerError('Email adresa nije potvrđena. Proverite inbox.')
        } else {
          setServerError('Došlo je do greške. Pokušajte ponovo.')
        }
        return
      }

      const dest = redirectTo
        ? (claimId ? `${redirectTo}?claim=${claimId}` : redirectTo)
        : '/moj-nalog'
      router.push(dest)
      router.refresh()
    } catch {
      setServerError('Došlo je do greške. Pokušajte ponovo.')
    } finally {
      setLoading(false)
    }
  }

  async function handleResend(e: FormEvent) {
    e.preventDefault()
    setResendMessage(null)

    const trimmed = resendEmail.trim()
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setResendMessage({ type: 'error', text: 'Unesite ispravnu email adresu.' })
      return
    }

    setResendLoading(true)
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: trimmed,
      })

      if (error) {
        setResendMessage({ type: 'error', text: 'Korisnik ne postoji ili je već verifikovan.' })
      } else {
        setResendMessage({ type: 'success', text: `Verifikacioni email je poslat na ${trimmed}` })
      }
    } catch {
      setResendMessage({ type: 'error', text: 'Došlo je do greške. Pokušajte ponovo.' })
    } finally {
      setResendLoading(false)
    }
  }

  const inputCls = (field: string) =>
    `w-full border rounded-lg px-4 py-3 text-sm bg-white focus:outline-none focus:ring-0 placeholder:text-[#AAAAAA] transition-colors ${
      errors[field]
        ? 'border-red-400'
        : 'border-[#EBEBEB] focus:border-[#E86517]'
    }`

  return (
    <main className="min-h-[calc(100vh-128px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[400px]">

        <h2 className="text-[1.5rem] font-bold text-[#1A1A1A] mb-6">Prijavi se</h2>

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
            {errors.email && (
              <p className="text-xs text-red-500 mt-1">{errors.email}</p>
            )}
          </div>

          {/* Lozinka */}
          <div className="mb-5">
            <div className="flex items-center justify-between mb-1.5">
              <label className="uppercase text-[11px] font-semibold text-[#717171] tracking-[0.05em]">
                Lozinka
              </label>
              <Link href="/zaboravljena-lozinka" className="text-[12px] text-[#E86517] hover:underline font-medium">
                Zaboravili ste lozinku?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => { setPassword(e.target.value); clearError('password') }}
                className={`${inputCls('password')} pr-10`}
                placeholder="Vaša lozinka"
                autoComplete="current-password"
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
            {errors.password && (
              <p className="text-xs text-red-500 mt-1">{errors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-6 text-sm font-semibold bg-[#E86517] hover:bg-[#C4530E] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            {loading ? 'Prijava...' : 'Prijavi se'}
          </button>
        </form>

        <p className="text-center text-sm text-[#717171] mt-6">
          Nemaš nalog?{' '}
          <Link
            href={redirectTo ? `/registracija?redirect=${encodeURIComponent(redirectTo)}${claimId ? `&claim=${claimId}` : ''}` : '/registracija'}
            className="text-[#E86517] hover:underline font-medium"
          >
            Registruj se
          </Link>
        </p>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => { setShowResend((s) => !s); setResendMessage(null) }}
            className="text-[12px] text-[#717171] hover:text-[#E86517] transition-colors inline-flex items-center gap-1"
          >
            <Mail size={13} />
            Nisam dobio verifikacioni email
          </button>

          {showResend && (
            <form onSubmit={handleResend} className="mt-3 p-4 border border-[#EBEBEB] rounded-lg bg-[#FAFAFA]">
              <input
                type="email"
                value={resendEmail}
                onChange={(e) => { setResendEmail(e.target.value); setResendMessage(null) }}
                className="w-full border border-[#EBEBEB] rounded-lg px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-[#E86517] placeholder:text-[#AAAAAA] transition-colors"
                placeholder="Vaša email adresa"
                autoComplete="email"
              />
              <button
                type="submit"
                disabled={resendLoading}
                className="w-full mt-2.5 py-2.5 px-4 text-sm font-semibold bg-[#1A1A1A] hover:bg-[#333] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
              >
                {resendLoading ? 'Slanje...' : 'Pošalji ponovo'}
              </button>
              {resendMessage && (
                <p className={`text-xs mt-2 ${resendMessage.type === 'success' ? 'text-green-600' : 'text-red-500'}`}>
                  {resendMessage.text}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
