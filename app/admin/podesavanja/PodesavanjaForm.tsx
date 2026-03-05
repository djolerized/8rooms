'use client'

import { useState } from 'react'
import { Check, AlertTriangle } from 'lucide-react'
import clsx from 'clsx'
import { adminUpdateSetting } from './actions'

// ─── Tipovi ───────────────────────────────────────────────────────────────────

type Setting = {
  key: string
  value: string
  label: string
  description: string
  type: 'text' | 'number'
  placeholder?: string
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ type, message }: { type: 'success' | 'error'; message: string }) {
  return (
    <div
      className={clsx(
        'fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-sm font-medium animate-in slide-in-from-bottom-2',
        type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
      )}
    >
      {type === 'success' ? <Check size={15} /> : <AlertTriangle size={15} />}
      {message}
    </div>
  )
}

// ─── Pojedinačan red podešavanja ──────────────────────────────────────────────

function SettingRow({
  setting,
  onSave,
}: {
  setting: Setting
  onSave: (key: string, value: string) => Promise<{ error?: string }>
}) {
  const [val, setVal] = useState(setting.value)
  const [loading, setLoading] = useState(false)
  const [rowToast, setRowToast] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  )

  function showRowToast(type: 'success' | 'error', message: string) {
    setRowToast({ type, message })
    setTimeout(() => setRowToast(null), 3000)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    let saveValue = val.trim()
    if (setting.type === 'number') {
      const num = parseInt(val, 10)
      if (isNaN(num) || num < 1) {
        showRowToast('error', 'Unesite pozitivan broj.')
        return
      }
      saveValue = String(num)
    }
    setLoading(true)
    const result = await onSave(setting.key, saveValue)
    setLoading(false)
    if (result.error) showRowToast('error', result.error)
    else showRowToast('success', 'Sačuvano.')
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-4 py-5 border-b border-gray-100 last:border-0">
      {/* Label + opis */}
      <div className="flex-1">
        <p className="text-sm font-medium text-dark">{setting.label}</p>
        <p className="text-xs text-gray-400 mt-0.5">{setting.description}</p>
        {rowToast && (
          <p
            className={clsx(
              'text-xs mt-1 flex items-center gap-1',
              rowToast.type === 'success' ? 'text-green-600' : 'text-red-500'
            )}
          >
            {rowToast.type === 'success' ? (
              <Check size={11} />
            ) : (
              <AlertTriangle size={11} />
            )}
            {rowToast.message}
          </p>
        )}
      </div>

      {/* Input + dugme */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2 flex-shrink-0">
        <input
          type={setting.type === 'number' ? 'number' : 'text'}
          min={setting.type === 'number' ? 1 : undefined}
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder={setting.placeholder}
          className={clsx(
            'px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary',
            setting.type === 'number' ? 'w-24 text-center' : 'w-44'
          )}
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark disabled:opacity-60 transition-colors whitespace-nowrap"
        >
          {loading ? 'Čuvanje...' : 'Sačuvaj'}
        </button>
      </form>
    </div>
  )
}

// ─── Glavna komponenta ────────────────────────────────────────────────────────

export default function PodesavanjaForm({ settings }: { settings: Setting[] }) {
  const [globalToast, setGlobalToast] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  async function handleSave(key: string, value: string) {
    const result = await adminUpdateSetting(key, value)
    if (!result.error) {
      setGlobalToast({ type: 'success', message: 'Podešavanje sačuvano.' })
      setTimeout(() => setGlobalToast(null), 3000)
    }
    return result
  }

  return (
    <>
      <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100 overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
          <p className="text-xs text-gray-500">
            Promene stupaju na snagu odmah za nove oglase i korisnike.
          </p>
        </div>
        <div className="px-6">
          {settings.map((s) => (
            <SettingRow key={s.key} setting={s} onSave={handleSave} />
          ))}
        </div>
      </div>

      {globalToast && <Toast type={globalToast.type} message={globalToast.message} />}
    </>
  )
}
