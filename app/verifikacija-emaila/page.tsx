'use client'

import { useState } from 'react'
import { Mail, CheckCircle } from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'

export default function VerifikacijaEmailaPage() {
  const { supabase } = useSupabase()
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function handleResend() {
    setError('')
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user?.email) {
        setError('Nismo uspeli da pronađemo vašu email adresu.')
        return
      }

      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: user.email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      })

      if (resendError) {
        setError(`Greška: ${resendError.message}`)
        return
      }

      setSent(true)
    } catch {
      setError('Došlo je do greške. Pokušajte ponovo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-[calc(100vh-128px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[400px] text-center">
        <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <Mail className="w-9 h-9 text-[#E86517]" />
        </div>

        <h2 className="text-xl font-bold text-[#1A1A1A] mb-2">Potvrdite email adresu</h2>
        <p className="text-[#717171] text-sm leading-relaxed mb-6">
          Poslali smo vam verifikacioni link na email. Kliknite na link u poruci da biste potvrdili svoju email adresu i nastavili sa korišćenjem platforme.
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {sent ? (
          <div className="flex items-center justify-center gap-2 text-green-600 text-sm font-medium mb-4">
            <CheckCircle className="w-5 h-5" />
            <span>Email je ponovo poslat!</span>
          </div>
        ) : (
          <button
            onClick={handleResend}
            disabled={loading}
            className="w-full py-3 px-6 text-sm font-semibold bg-[#E86517] hover:bg-[#C4530E] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            {loading ? 'Slanje...' : 'Pošalji ponovo'}
          </button>
        )}
      </div>
    </main>
  )
}
