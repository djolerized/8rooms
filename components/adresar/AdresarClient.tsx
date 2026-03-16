'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import dynamic from 'next/dynamic'
import clsx from 'clsx'
import { MapPin, Phone, Map as MapIcon, List, ChevronDown, Info } from 'lucide-react'

// Leaflet mora biti dynamic import bez SSR
const AdresarMap = dynamic(() => import('./AdresarMap'), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-gray-100 flex items-center justify-center">
      <p className="text-sm text-gray-400">Učitavanje mape...</p>
    </div>
  ),
})

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type DirectoryEntry = {
  id: number
  slug: string
  name: string
  type: string
  address: string | null
  city_name: string | null
  lat: number | null
  lng: number | null
  phone: string | null
  website: string | null
  logo_url: string | null
  is_promoted: boolean
}

// ─── Konstante ────────────────────────────────────────────────────────────────

const TYPE_FILTERS = [
  { value: '', label: 'Svi' },
  { value: 'servis', label: 'Servis' },
  { value: 'prodavnica', label: 'Prodavnica' },
  { value: 'skola', label: 'Škola' },
  { value: 'rental', label: 'Rental' },
  { value: 'oprema', label: 'Oprema' },
]

const TYPE_BADGE: Record<string, string> = {
  servis: 'bg-blue-100 text-blue-700',
  prodavnica: 'bg-green-100 text-green-700',
  skola: 'bg-purple-100 text-purple-700',
  rental: 'bg-amber-100 text-amber-700',
  oprema: 'bg-indigo-100 text-indigo-700',
  ostalo: 'bg-gray-100 text-gray-600',
}

const TYPE_LABEL: Record<string, string> = {
  servis: 'Servis',
  prodavnica: 'Prodavnica',
  skola: 'Škola',
  rental: 'Rental',
  oprema: 'Oprema',
  ostalo: 'Ostalo',
}

// ─── Komponenta ───────────────────────────────────────────────────────────────

export default function AdresarClient({
  listings,
  initialSlug,
}: {
  listings: DirectoryEntry[]
  initialSlug: string | null
}) {
  const initialEntry = initialSlug
    ? (listings.find((l) => l.slug === initialSlug) ?? null)
    : null

  const [selectedEntry, setSelectedEntry] = useState<DirectoryEntry | null>(initialEntry)
  const [typeFilter, setTypeFilter] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [mobileTab, setMobileTab] = useState<'map' | 'list'>('map')

  // ─── URL menadžment ─────────────────────────────────────────────────────────

  const selectEntry = useCallback((entry: DirectoryEntry | null) => {
    setSelectedEntry(entry)
    const url = entry ? `/adresar/${entry.slug}` : '/adresar'
    window.history.pushState({ slug: entry?.slug ?? null }, '', url)
  }, [])

  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      const slug: string | null = e.state?.slug ?? null
      setSelectedEntry(slug ? (listings.find((l) => l.slug === slug) ?? null) : null)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [listings])

  // ─── Filteri ────────────────────────────────────────────────────────────────

  const cities = useMemo(() => {
    const seen = new Set<string>()
    for (const l of listings) {
      if (l.city_name) seen.add(l.city_name)
    }
    return Array.from(seen).sort()
  }, [listings])

  const filtered = useMemo(
    () =>
      listings.filter((l) => {
        if (typeFilter && l.type !== typeFilter) return false
        if (cityFilter && l.city_name !== cityFilter) return false
        return true
      }),
    [listings, typeFilter, cityFilter]
  )

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden relative">
      {/* ── Sidebar ── */}
      <aside
        className={clsx(
          'flex-shrink-0 bg-white border-r border-gray-200 flex flex-col',
          // Desktop: uvek vidljiv, fiksna širina
          'md:w-80 md:flex',
          // Mobilni: fullscreen kada je Lista tab aktivan, inače sakriven
          mobileTab === 'list'
            ? 'flex w-full pb-16' // pb-16 zbog tab bara
            : 'hidden'
        )}
      >
        {/* Info banner */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 flex gap-2 items-start text-sm text-gray-500 m-4 mb-0">
          <Info size={16} className="mt-0.5 shrink-0" />
          <p>
            Podaci o firmama u Moto adresaru prikupljeni su iz javno
            dostupnih izvora. motooglasi.rs ne garantuje tačnost ni
            ažurnost podataka. Ukoliko želite da ažurirate, dopunite
            ili uklonite podatke o vašoj firmi, kontaktirajte nas na{' '}
            <a href="mailto:info@motooglasi.rs" className="text-primary hover:underline">
              info@motooglasi.rs
            </a>
          </p>
        </div>

        {/* Filteri */}
        <div className="p-4 border-b border-gray-100 space-y-3 flex-shrink-0">
          {/* Filter po tipu */}
          <div className="flex flex-wrap gap-1.5">
            {TYPE_FILTERS.map((t) => (
              <button
                key={t.value}
                onClick={() => setTypeFilter(t.value)}
                className={clsx(
                  'px-3 py-1 text-xs font-medium rounded-full transition-colors',
                  typeFilter === t.value
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Filter po gradu */}
          <div className="relative">
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full appearance-none pl-3 pr-8 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            >
              <option value="">Svi gradovi</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
          </div>
        </div>

        {/* Broj rezultata */}
        <p className="px-4 py-2 text-xs text-gray-400 border-b border-gray-100 flex-shrink-0">
          {filtered.length}{' '}
          {filtered.length === 1 ? 'lokacija' : 'lokacija'}
        </p>

        {/* Lista kartica */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-16 px-4">
              Nema rezultata za odabrane filtere.
            </p>
          ) : (
            filtered.map((entry) => {
              const isSelected = selectedEntry?.id === entry.id
              return (
                <button
                  key={entry.id}
                  onClick={() => {
                    selectEntry(entry)
                    setMobileTab('map')
                  }}
                  className={clsx(
                    'w-full text-left px-4 py-3 border-b border-gray-100 transition-colors',
                    'hover:bg-orange-50',
                    isSelected
                      ? 'bg-orange-50 border-l-2 border-l-primary'
                      : 'border-l-2 border-l-transparent'
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    {/* Logo ili placeholder */}
                    {entry.logo_url ? (
                      <img
                        src={entry.logo_url}
                        alt={entry.name}
                        className="h-9 w-9 rounded object-contain border border-gray-100 bg-gray-50 flex-shrink-0 mt-0.5"
                      />
                    ) : (
                      <div className="h-9 w-9 rounded bg-gray-100 flex-shrink-0 mt-0.5 flex items-center justify-center">
                        <MapPin size={14} className="text-gray-400" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-dark text-sm leading-tight truncate">
                        {entry.name}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span
                          className={clsx(
                            'inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium',
                            TYPE_BADGE[entry.type] ?? 'bg-gray-100 text-gray-600'
                          )}
                        >
                          {TYPE_LABEL[entry.type] ?? entry.type}
                        </span>
                        {entry.city_name && (
                          <span className="text-[11px] text-gray-400">{entry.city_name}</span>
                        )}
                      </div>
                      {entry.phone && (
                        <p className="text-[11px] text-gray-500 mt-0.5 flex items-center gap-1">
                          <Phone size={9} className="flex-shrink-0" />
                          {entry.phone}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </aside>

      {/* ── Mapa ── */}
      <div
        className={clsx(
          'flex-1 relative',
          mobileTab === 'map' ? 'block' : 'hidden md:block'
        )}
      >
        <AdresarMap
          entries={filtered}
          selectedId={selectedEntry?.id ?? null}
          onMarkerClick={(entry) => selectEntry(entry)}
        />
      </div>

      {/* ── Mobilni tab bar ── */}
      <nav className="fixed bottom-0 left-0 right-0 md:hidden bg-white border-t border-gray-200 flex z-[1001]">
        <button
          onClick={() => setMobileTab('map')}
          className={clsx(
            'flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors',
            mobileTab === 'map'
              ? 'text-primary border-t-2 border-primary -mt-px'
              : 'text-gray-500'
          )}
        >
          <MapIcon size={16} />
          Mapa
        </button>
        <button
          onClick={() => setMobileTab('list')}
          className={clsx(
            'flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors',
            mobileTab === 'list'
              ? 'text-primary border-t-2 border-primary -mt-px'
              : 'text-gray-500'
          )}
        >
          <List size={16} />
          Lista
        </button>
      </nav>
    </div>
  )
}
