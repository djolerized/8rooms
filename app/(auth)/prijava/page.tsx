'use client'

import { useState, FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff } from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'

export default function PrijavaPage() {
  const { supabase } = useSupabase()
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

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

      router.push('/moj-nalog')
      router.refresh()
    } catch {
      setServerError('Došlo je do greške. Pokušajte ponovo.')
    } finally {
      setLoading(false)
    }
  }

  const inputCls = (field: string) =>
    `w-full px-3 py-2.5 border rounded-lg text-sm text-dark bg-white focus:outline-none focus:ring-2 transition-colors ${
      errors[field]
        ? 'border-red-400 focus:ring-red-200'
        : 'border-gray-300 focus:ring-primary/20 focus:border-primary'
    }`

  return (
    <main className="min-h-[calc(100vh-128px)] bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full">

        <div className="text-center mb-7">
          <h1 className="text-2xl font-bold text-dark">Prijava</h1>
          <p className="text-gray-500 text-sm mt-1">Prijavite se na vaš nalog</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8">
          <form onSubmit={handleSubmit} noValidate>

            {serverError && (
              <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {serverError}
              </div>
            )}

            {/* Email */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-dark mb-1">
                Email adresa <span className="text-red-500">*</span>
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
            <div className="mb-2">
              <label className="block text-sm font-medium text-dark mb-1">
                Lozinka <span className="text-red-500">*</span>
              </label>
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

            {/* Zaboravljena lozinka */}
            <div className="mb-6 text-right">
              <Link href="/zaboravljena-lozinka" className="text-sm text-primary hover:underline">
                Zaboravili ste lozinku?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              {loading ? 'Prijava...' : 'Prijavi se'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Nemate nalog?{' '}
            <Link href="/registracija" className="text-primary hover:underline font-medium">
              Registrujte se
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}
