'use client'

import { useState, FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, CheckCircle } from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'

export default function NovaLozinkaPage() {
  const { supabase } = useSupabase()
  const router = useRouter()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  function validate() {
    const e: Record<string, string> = {}
    if (!password) e.password = 'Lozinka je obavezna'
    else if (password.length < 8) e.password = 'Lozinka mora imati najmanje 8 karaktera'
    if (!confirmPassword) e.confirmPassword = 'Potvrdite lozinku'
    else if (password !== confirmPassword) e.confirmPassword = 'Lozinke se ne poklapaju'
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
      const { error } = await supabase.auth.updateUser({ password })

      if (error) {
        if (error.message.toLowerCase().includes('session')) {
          setServerError('Link za resetovanje je istekao. Zatražite novi.')
        } else {
          setServerError('Greška pri postavljanju lozinke. Pokušajte ponovo.')
        }
        return
      }

      setSuccess(true)
      setTimeout(() => router.push('/prijava'), 3000)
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

  if (success) {
    return (
      <main className="min-h-[calc(100vh-128px)] bg-gray-50 flex items-center justify-center px-4 py-12">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-9 h-9 text-green-500" />
          </div>
          <h2 className="text-xl font-bold text-dark mb-2">Lozinka je promenjena!</h2>
          <p className="text-gray-500 text-sm leading-relaxed mb-6">
            Vaša lozinka je uspešno promenjena. Za trenutak ćete biti preusmereni na prijavu...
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

  return (
    <main className="min-h-[calc(100vh-128px)] bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full">

        <div className="text-center mb-7">
          <h1 className="text-2xl font-bold text-dark">Nova lozinka</h1>
          <p className="text-gray-500 text-sm mt-1">Unesite novu lozinku za vaš nalog</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8">
          <form onSubmit={handleSubmit} noValidate>

            {serverError && (
              <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {serverError}{' '}
                {serverError.includes('istekao') && (
                  <Link href="/zaboravljena-lozinka" className="underline font-medium">
                    Zatražite novi link.
                  </Link>
                )}
              </div>
            )}

            {/* Nova lozinka */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-dark mb-1">
                Nova lozinka <span className="text-red-500">*</span>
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
            <div className="mb-6">
              <label className="block text-sm font-medium text-dark mb-1">
                Potvrdite lozinku <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); clearError('confirmPassword') }}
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

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              {loading ? 'Čuvanje...' : 'Postavi novu lozinku'}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}
