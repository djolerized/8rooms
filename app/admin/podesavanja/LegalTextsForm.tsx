'use client'

import { useState } from 'react'
import { Check, AlertTriangle } from 'lucide-react'
import clsx from 'clsx'
import { adminUpdateSetting } from './actions'

type LegalTexts = {
  terms_of_service: string
  privacy_policy: string
}

const FIELDS: { key: keyof LegalTexts; label: string }[] = [
  { key: 'terms_of_service', label: 'Uslovi korišćenja' },
  { key: 'privacy_policy', label: 'Politika privatnosti' },
]

export default function LegalTextsForm({ legalTexts }: { legalTexts: LegalTexts }) {
  return (
    <div className="space-y-8">
      {FIELDS.map((f) => (
        <LegalTextArea key={f.key} fieldKey={f.key} label={f.label} initialValue={legalTexts[f.key]} />
      ))}
    </div>
  )
}

function LegalTextArea({
  fieldKey,
  label,
  initialValue,
}: {
  fieldKey: string
  label: string
  initialValue: string
}) {
  const [value, setValue] = useState(initialValue)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  async function handleSave() {
    setLoading(true)
    const result = await adminUpdateSetting(fieldKey, value)
    setLoading(false)
    if (result.error) {
      setToast({ type: 'error', message: result.error })
    } else {
      setToast({ type: 'success', message: 'Sačuvano.' })
    }
    setTimeout(() => setToast(null), 3000)
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="px-6 py-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-dark">{label}</p>
          <p className="text-xs text-gray-400 mt-0.5">Podržava HTML sadržaj</p>
        </div>
        <div className="flex items-center gap-3">
          {toast && (
            <p
              className={clsx(
                'text-xs flex items-center gap-1',
                toast.type === 'success' ? 'text-green-600' : 'text-red-500'
              )}
            >
              {toast.type === 'success' ? <Check size={11} /> : <AlertTriangle size={11} />}
              {toast.message}
            </p>
          )}
          <button
            onClick={handleSave}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {loading ? 'Čuvanje...' : 'Sačuvaj'}
          </button>
        </div>
      </div>
      <div className="p-6">
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-full min-h-64 px-4 py-3 text-sm font-mono border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-y"
          placeholder={`Unesite HTML sadržaj za "${label}"...`}
        />
      </div>
    </div>
  )
}
