'use client'

import { useState, useMemo } from 'react'
import { Search } from 'lucide-react'
import ListingCard from '@/components/listings/ListingCard'
import type { ListingCardListing } from '@/components/listings/ListingCard'

type Brand = { name: string; slug: string }

type Props = {
  listings: ListingCardListing[]
  categories: { name: string; slug: string }[]
  brands: Brand[]
}

export default function FirmaClient({ listings, categories, brands }: Props) {
  const [category, setCategory] = useState('')
  const [brand, setBrand] = useState('')
  const [priceFrom, setPriceFrom] = useState('')
  const [priceTo, setPriceTo] = useState('')

  const filtered = useMemo(() => {
    return listings.filter((l) => {
      if (category && l.category?.slug !== category) return false
      if (brand && !l.title.toLowerCase().includes(brand.toLowerCase())) return false
      const price = l.price ?? 0
      if (priceFrom && price < Number(priceFrom)) return false
      if (priceTo && price > Number(priceTo)) return false
      return true
    })
  }, [listings, category, brand, priceFrom, priceTo])

  function handleReset() {
    setCategory('')
    setBrand('')
    setPriceFrom('')
    setPriceTo('')
  }

  const hasFilters = category || brand || priceFrom || priceTo

  return (
    <>
      {/* ── Mini filter ── */}
      <div className="border border-[#EBEBEB] rounded-xl p-4 mb-6">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
          {/* Kategorija */}
          <div className="flex-1 min-w-0">
            <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#717171] mb-1">
              Kategorija
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-[#EBEBEB] rounded-lg px-3 py-2.5 text-sm bg-white focus:border-[#E86517] focus:outline-none"
            >
              <option value="">Sve kategorije</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Marka */}
          <div className="flex-1 min-w-0">
            <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#717171] mb-1">
              Marka
            </label>
            <select
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="w-full border border-[#EBEBEB] rounded-lg px-3 py-2.5 text-sm bg-white focus:border-[#E86517] focus:outline-none"
            >
              <option value="">Sve marke</option>
              {brands.map((b) => (
                <option key={b.slug} value={b.name}>{b.name}</option>
              ))}
            </select>
          </div>

          {/* Cena od */}
          <div className="flex-1 min-w-0">
            <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#717171] mb-1">
              Cena od (€)
            </label>
            <input
              type="number"
              min="0"
              value={priceFrom}
              onChange={(e) => setPriceFrom(e.target.value)}
              placeholder="Od"
              className="w-full border border-[#EBEBEB] rounded-lg px-3 py-2.5 text-sm bg-white focus:border-[#E86517] focus:outline-none placeholder:text-[#AAAAAA]"
            />
          </div>

          {/* Cena do */}
          <div className="flex-1 min-w-0">
            <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#717171] mb-1">
              Cena do (€)
            </label>
            <input
              type="number"
              min="0"
              value={priceTo}
              onChange={(e) => setPriceTo(e.target.value)}
              placeholder="Do"
              className="w-full border border-[#EBEBEB] rounded-lg px-3 py-2.5 text-sm bg-white focus:border-[#E86517] focus:outline-none placeholder:text-[#AAAAAA]"
            />
          </div>

          {/* Pretraži / Reset */}
          <div className="flex gap-2 sm:flex-shrink-0">
            {hasFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2.5 border border-[#EBEBEB] text-[#717171] text-sm font-medium rounded-lg hover:border-[#1A1A1A] transition-colors"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              className="flex items-center gap-2 px-5 py-2.5 bg-[#E86517] text-white text-sm font-semibold rounded-lg hover:bg-[#C4530E] transition-colors"
            >
              <Search size={15} />
              <span className="hidden sm:inline">Pretraži</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Listings grid ── */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      ) : (
        <p className="text-[#717171] text-sm py-12 text-center">
          {hasFilters
            ? 'Nema oglasa koji odgovaraju filterima.'
            : 'Ova firma nema aktivnih oglasa.'}
        </p>
      )}
    </>
  )
}
