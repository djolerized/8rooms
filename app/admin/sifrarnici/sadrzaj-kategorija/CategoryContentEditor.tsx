'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, AlertTriangle, Save } from 'lucide-react'
import clsx from 'clsx'
import type { CategoryWithContent } from './page'
import { adminUpsertCategoryContent } from './actions'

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

// ─── CategoryForm ─────────────────────────────────────────────────────────────

function CategoryForm({
  item,
  onSave,
}: {
  item: CategoryWithContent
  onSave: (id: number, data: { h1_line1: string; h1_highlight: string; h1_line2: string; tagline: string }) => Promise<void>
}) {
  const [line1, setLine1] = useState(item.h1_line1)
  const [highlight, setHighlight] = useState(item.h1_highlight)
  const [line2, setLine2] = useState(item.h1_line2)
  const [tagline, setTagline] = useState(item.tagline)
  const [saving, setSaving] = useState(false)

  const inputClass =
    'w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary'

  async function handleSave() {
    setSaving(true)
    await onSave(item.id, { h1_line1: line1, h1_highlight: highlight, h1_line2: line2, tagline })
    setSaving(false)
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h3 className="font-semibold text-dark mb-4">{item.name}</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Leva strana — Polja */}
        <div className="flex flex-col gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">H1 Linija 1</label>
            <input
              type="text"
              value={line1}
              onChange={(e) => setLine1(e.target.value)}
              placeholder="npr. Kupi ili prodaj"
              className={inputClass}
              maxLength={200}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              H1 Narandžasta reč
            </label>
            <input
              type="text"
              value={highlight}
              onChange={(e) => setHighlight(e.target.value)}
              placeholder="npr. motocikl"
              className={inputClass}
              maxLength={100}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">H1 Linija 2</label>
            <input
              type="text"
              value={line2}
              onChange={(e) => setLine2(e.target.value)}
              placeholder="npr. u Srbiji"
              className={inputClass}
              maxLength={200}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="npr. Najveći izbor motocikala"
              className={inputClass}
              maxLength={300}
            />
          </div>
          <div className="flex justify-end pt-1">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark disabled:opacity-60 transition-colors"
            >
              <Save size={14} />
              {saving ? 'Čuvanje...' : 'Sačuvaj'}
            </button>
          </div>
        </div>

        {/* Desna strana — Preview */}
        <div className="p-4 bg-gray-50 rounded-lg flex flex-col justify-center">
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Preview</p>
          <h1 className="text-2xl md:text-3xl font-bold text-dark leading-tight">
            {line1}{' '}
            <span className="text-primary">{highlight}</span>
            {line2 && (
              <>
                <br />
                {line2}
              </>
            )}
          </h1>
          {tagline && <p className="text-gray-500 mt-2 text-sm">{tagline}</p>}
        </div>
      </div>
    </div>
  )
}

// ─── Glavna komponenta ────────────────────────────────────────────────────────

export default function CategoryContentEditor({ items }: { items: CategoryWithContent[] }) {
  const router = useRouter()
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [, startTransition] = useTransition()

  function showToast(type: 'success' | 'error', message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  async function handleSave(
    categoryId: number,
    data: { h1_line1: string; h1_highlight: string; h1_line2: string; tagline: string }
  ) {
    const result = await adminUpsertCategoryContent(categoryId, data)
    if (result.error) {
      showToast('error', result.error)
    } else {
      showToast('success', 'Sačuvano.')
      startTransition(() => router.refresh())
    }
  }

  return (
    <>
      <p className="text-sm text-gray-500 mb-4">
        Podesi H1 naslov i tagline koji se prikazuju na stranici svake kategorije.
      </p>

      <div className="flex flex-col gap-4">
        {items.map((item) => (
          <CategoryForm key={item.id} item={item} onSave={handleSave} />
        ))}
      </div>

      {toast && <Toast type={toast.type} message={toast.message} />}
    </>
  )
}
