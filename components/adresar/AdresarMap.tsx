'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow, useMap } from '@vis.gl/react-google-maps'
import Link from 'next/link'
import type { DirectoryEntry, DirectoryLocation } from './AdresarClient'

// ─── Konstante ────────────────────────────────────────────────────────────────

const SERBIA_CENTER = { lat: 44.0165, lng: 21.0059 }
const SERBIA_ZOOM = 7
const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? ''

const TYPE_LABELS: Record<string, string> = {
  servis: 'Servis motocikala',
  prodavnica: 'Prodavnica i salon',
  skola: 'Škola vožnje',
  rental: 'Iznajmljivanje',
  oprema: 'Oprema i delovi',
  ostalo: 'Ostalo',
}

// ─── MapController ────────────────────────────────────────────────────────────

function MapController({ entry }: { entry: DirectoryEntry | null }) {
  const map = useMap()
  const prevIdRef = useRef<number | null>(null)

  useEffect(() => {
    if (!map) return

    if (entry?.lat && entry?.lng && entry.id !== prevIdRef.current) {
      prevIdRef.current = entry.id
      map.panTo({ lat: entry.lat, lng: entry.lng })
      map.setZoom(15)
    } else if (!entry && prevIdRef.current !== null) {
      prevIdRef.current = null
      map.panTo(SERBIA_CENTER)
      map.setZoom(SERBIA_ZOOM)
    }
  }, [entry, map])

  return null
}

// ─── InfoWindow sadržaj za entry ──────────────────────────────────────────────

function EntryInfoContent({ entry }: { entry: DirectoryEntry }) {
  return (
    <div className="min-w-[180px] max-w-[220px]">
      {entry.logo_url && (
        <img
          src={entry.logo_url}
          alt={entry.name}
          className="h-10 w-auto mb-2 object-contain"
        />
      )}
      <p className="font-semibold text-sm text-gray-900 leading-tight">{entry.name}</p>
      <p className="text-xs text-gray-500 mt-0.5">
        {TYPE_LABELS[entry.type] ?? entry.type}
      </p>
      {entry.address && (
        <p className="text-xs text-gray-600 mt-1">{entry.address}</p>
      )}
      {entry.phone && (
        <p className="text-xs text-gray-600 mt-1">
          <a href={`tel:${entry.phone}`} className="hover:text-primary">
            {entry.phone}
          </a>
        </p>
      )}
      {entry.website && (
        <a
          href={entry.website}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-xs text-primary mt-1 hover:underline truncate"
        >
          {entry.website.replace(/^https?:\/\//, '')}
        </a>
      )}
      <Link
        href={`/adresar/${entry.slug}`}
        className="block text-xs text-primary font-medium mt-2 hover:underline"
      >
        Pogledaj profil →
      </Link>
    </div>
  )
}

// ─── InfoWindow sadržaj za lokaciju ───────────────────────────────────────────

function LocationInfoContent({ loc }: { loc: DirectoryLocation }) {
  return (
    <div className="min-w-[160px] max-w-[200px]">
      <p className="font-semibold text-xs text-gray-900 leading-tight">
        {loc.name || 'Poslovnica'}
      </p>
      {loc.address && (
        <p className="text-xs text-gray-600 mt-1">{loc.address}</p>
      )}
      {loc.phone && (
        <p className="text-xs text-gray-600 mt-0.5">
          <a href={`tel:${loc.phone}`} className="hover:text-primary">{loc.phone}</a>
        </p>
      )}
      {loc.working_hours && (
        <p className="text-xs text-gray-500 mt-0.5">{loc.working_hours}</p>
      )}
    </div>
  )
}

// ─── Komponenta ───────────────────────────────────────────────────────────────

export default function AdresarMap({
  entries,
  selectedId,
  onMarkerClick,
  locations = [],
}: {
  entries: DirectoryEntry[]
  selectedId: number | null
  onMarkerClick: (entry: DirectoryEntry) => void
  locations?: DirectoryLocation[]
}) {
  const selectedEntry = entries.find((e) => e.id === selectedId) ?? null

  const [infoEntry, setInfoEntry] = useState<DirectoryEntry | null>(null)
  const [infoLocation, setInfoLocation] = useState<DirectoryLocation | null>(null)

  // Promoted markeri se renderuju posle (pojavljuju se iznad)
  const sorted = [...entries]
    .filter((e) => e.lat && e.lng)
    .sort((a, b) => (a.is_promoted ? 1 : 0) - (b.is_promoted ? 1 : 0))

  const handleEntryClick = useCallback((entry: DirectoryEntry) => {
    setInfoLocation(null)
    setInfoEntry(entry)
    onMarkerClick(entry)
  }, [onMarkerClick])

  const handleLocationClick = useCallback((loc: DirectoryLocation) => {
    setInfoEntry(null)
    setInfoLocation(loc)
  }, [])

  // Zatvori info window kad se promeni selekcija spolja
  useEffect(() => {
    setInfoEntry(null)
    setInfoLocation(null)
  }, [selectedId])

  return (
    <APIProvider apiKey={API_KEY}>
      <Map
        defaultCenter={SERBIA_CENTER}
        defaultZoom={SERBIA_ZOOM}
        mapId="motooglasi-adresar"
        style={{ width: '100%', height: '100%' }}
        gestureHandling="cooperative"
        disableDefaultUI={false}
      >
        <MapController entry={selectedEntry} />

        {sorted.map((entry) => (
          <AdvancedMarker
            key={entry.id}
            position={{ lat: entry.lat!, lng: entry.lng! }}
            zIndex={entry.is_promoted ? 1000 : 0}
            onClick={() => handleEntryClick(entry)}
          >
            <Pin
              background={entry.is_promoted ? '#E86517' : '#9CA3AF'}
              borderColor={entry.is_promoted ? '#C4530E' : '#6B7280'}
              glyphColor="#FFFFFF"
              scale={entry.is_promoted ? 1.2 : 0.9}
            />
          </AdvancedMarker>
        ))}

        {/* Markeri poslovnica (plavi) */}
        {locations.map((loc) => (
          <AdvancedMarker
            key={`loc-${loc.id}`}
            position={{ lat: loc.lat!, lng: loc.lng! }}
            zIndex={500}
            onClick={() => handleLocationClick(loc)}
          >
            <Pin
              background="#3B82F6"
              borderColor="#2563EB"
              glyphColor="#FFFFFF"
              scale={0.8}
            />
          </AdvancedMarker>
        ))}

        {/* InfoWindow za entry */}
        {infoEntry && infoEntry.lat && infoEntry.lng && (
          <InfoWindow
            position={{ lat: infoEntry.lat, lng: infoEntry.lng }}
            onCloseClick={() => setInfoEntry(null)}
            pixelOffset={[0, -35]}
          >
            <EntryInfoContent entry={infoEntry} />
          </InfoWindow>
        )}

        {/* InfoWindow za lokaciju */}
        {infoLocation && infoLocation.lat && infoLocation.lng && (
          <InfoWindow
            position={{ lat: infoLocation.lat, lng: infoLocation.lng }}
            onCloseClick={() => setInfoLocation(null)}
            pixelOffset={[0, -30]}
          >
            <LocationInfoContent loc={infoLocation} />
          </InfoWindow>
        )}
      </Map>
    </APIProvider>
  )
}
