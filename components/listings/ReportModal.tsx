'use client'

import { useState } from 'react'
import { Flag, X, Loader2, CheckCircle } from 'lucide-react'
import { submitReport } from '@/app/oglas/actions'

const REASONS = [
  { value: 'incorrect_info', label: 'Netačni podaci' },
  { value: 'already_sold', label: 'Oglas je već prodat' },
  { value: 'fraud', label: 'Sumnja na prevaru' },
  { value: 'duplicate', label: 'Više stvari na jednom oglasu' },
  { value: 'other', label: 'Ostalo' },
]

interface ReportModalProps {
  listingId: number
}

export default function ReportModal({ listingId }: ReportModalProps) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('incorrect_info')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setSubmitting(true)
    setError('')
    const result = await submitReport(listingId, { reason, reporter_email: email, message })
    setSubmitting(false)
    if (result.error) {
      setError(result.error)
    } else {
      setSubmitted(true)
    }
  }

  const handleClose = () => {
    setOpen(false)
    setSubmitted(false)
    setError('')
    setEmail('')
    setMessage('')
    setReason('incorrect_info')
  }

  return (
    <>
      {/* Dugme za otvaranje */}
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-red-500 transition-colors"
      >
        <Flag size={14} />
        Prijavi oglas
      </button>

      {/* Modal overlay */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={handleClose}
        >
          <div
            className="bg-white rounded-xl shadow-xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-dark">Prijavi oglas</h2>
              <button
                onClick={handleClose}
                className="text-gray-400 hover:text-dark transition-colors"
                aria-label="Zatvori"
              >
                <X size={20} />
              </button>
            </div>

            {submitted ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle size={48} className="mx-auto text-green-500" />
                <p className="font-semibold text-dark">Prijava je uspešno poslata!</p>
                <p className="text-sm text-gray-500">
                  Naš tim će pregledati vaš zahtev.
                </p>
                <button
                  onClick={handleClose}
                  className="mt-2 px-6 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors"
                >
                  Zatvori
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Razlog */}
                <div>
                  <p className="text-sm font-medium text-dark mb-2">Razlog prijave</p>
                  <div className="space-y-2">
                    {REASONS.map((r) => (
                      <label key={r.value} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="reason"
                          value={r.value}
                          checked={reason === r.value}
                          onChange={() => setReason(r.value)}
                          className="accent-primary"
                        />
                        <span className="text-sm text-dark">{r.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-dark mb-1" htmlFor="report-email">
                    Vaš email <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="report-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@primer.rs"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                  />
                </div>

                {/* Poruka */}
                <div>
                  <label className="block text-sm font-medium text-dark mb-1" htmlFor="report-message">
                    Poruka <span className="text-gray-400">(opciono)</span>
                  </label>
                  <textarea
                    id="report-message"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Dodatni detalji..."
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                  />
                </div>

                {error && <p className="text-sm text-red-500">{error}</p>}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-dark hover:bg-gray-50 transition-colors"
                  >
                    Otkaži
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !email}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
                  >
                    {submitting && <Loader2 size={14} className="animate-spin" />}
                    Pošalji prijavu
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
