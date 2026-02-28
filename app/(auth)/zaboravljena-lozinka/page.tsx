'use client'

import { useState, FormEvent } from 'react'
import Link from 'next/link'
import { CheckCircle } from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'

export default function ZaboravljenaLozinkaPage() {
  const { supabase } = useSupabase()

  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setServerError('')
    setEmailError('')

    if (!email.trim()) {
      setEmailError('Email adresa je obavezna')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Unesite ispravnu email adresu')
      return
    }

    setLoading(true)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/confirm?next=/nova-lozinka`,
      })

      if (error) {
        setServerError('Došlo je do greške. Pokušajte ponovo.')
        return
      }

      setSuccess(true)
    } catch {
      setServerError('Došlo je do greške. Pokušajte ponovo.')
    } finally {
      setLoading(false)
    }
  }

  const inputCls = emailError
    ? 'w-full px-3 py-2.5 border border-red-400 focus:ring-red-200 rounded-lg text-sm text-dark bg-white focus:outline-none focus:ring-2 transition-colors'
    : 'w-full px-3 py-2.5 border border-gray-300 focus:ring-primary/20 focus:border-primary rounded-lg text-sm text-dark bg-white focus:outline-none focus:ring-2 transition-colors'

  if (success) {
    return (
      <main className="min-h-[calc(100vh-128px)] bg-gray-50 flex items-center justify-center px-4 py-12">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-9 h-9 text-green-500" />
          </div>
          <h2 className="text-xl font-bold text-dark mb-2">Email je poslat!</h2>
          <p className="text-gray-500 text-sm leading-relaxed mb-1">
            Poslali smo link za resetovanje lozinke na:
          </p>
          <p className="text-sm font-medium text-dark mb-5">{email}</p>
          <p className="text-gray-400 text-xs mb-6">
            Ako ne vidite email, proverite spam folder. Link važi 60 minuta.
          </p>
          <Link
            href="/prijava"
            className="inline-block w-full py-2.5 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark text-white rounded-lg transition-colors text-center"
          >
            Nazad na prijavu
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-[calc(100vh-128px)] bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full">

        <div className="text-center mb-7">
          <h1 className="text-2xl font-bold text-dark">Zaboravljena lozinka</h1>
          <p className="text-gray-500 text-sm mt-1">
            Unesite email i poslaćemo vam link za resetovanje
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8">
          <form onSubmit={handleSubmit} noValidate>

            {serverError && (
              <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {serverError}
              </div>
            )}

            <div className="mb-6">
              <label className="block text-sm font-medium text-dark mb-1">
                Email adresa <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setEmailError('') }}
                className={inputCls}
                placeholder="marko@email.com"
                autoComplete="email"
              />
              {emailError && (
                <p className="text-xs text-red-500 mt-1">{emailError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-6 text-sm font-semibold bg-primary hover:bg-primary-dark disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              {loading ? 'Slanje...' : 'Pošalji link za resetovanje'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Setili ste se lozinke?{' '}
            <Link href="/prijava" className="text-primary hover:underline font-medium">
              Prijavite se
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}
