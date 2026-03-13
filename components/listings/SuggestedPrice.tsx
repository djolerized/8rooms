'use client'

import { useEffect, useRef, useState } from 'react'

type Props = {
  categoryId: number | undefined
  brandId: string
  year: number | undefined
  onApply: (price: number) => void
}

type Result = { median: number | null; average: number | null; count: number }

export default function SuggestedPrice({ categoryId, brandId, year, onApply }: Props) {
  const [data, setData] = useState<Result | null>(null)
  const [loading, setLoading] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setData(null)

    if (!categoryId || !brandId || !year) return

    if (timerRef.current) clearTimeout(timerRef.current)

    timerRef.current = setTimeout(() => {
      setLoading(true)
      fetch(
        `/api/suggested-price?category_id=${categoryId}&brand_id=${brandId}&year=${year}`
      )
        .then((r) => r.json())
        .then((d: Result) => setData(d))
        .catch(() => setData(null))
        .finally(() => setLoading(false))
    }, 500)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [categoryId, brandId, year])

  if (!categoryId || !brandId || !year) return null

  if (loading) {
    return (
      <div className="mt-2 rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-700 animate-pulse">
        Učitavanje predložene cene…
      </div>
    )
  }

  if (!data || data.count < 3 || data.median == null) return null

  return (
    <div className="mt-2 rounded-lg border border-orange-200 bg-orange-50 px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm">
          <p className="font-medium text-orange-800">
            💡 Predložena cena: {data.median.toLocaleString('sr-Latn')} €
          </p>
          <p className="text-orange-600 mt-0.5">
            Na osnovu {data.count} oglasa · Prosek: {data.average!.toLocaleString('sr-Latn')} €
          </p>
        </div>
        <button
          type="button"
          onClick={() => onApply(data.median!)}
          className="flex-shrink-0 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-dark transition-colors"
        >
          Primeni
        </button>
      </div>
    </div>
  )
}
