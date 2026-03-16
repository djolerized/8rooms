'use client'

import { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { DirectoryEntry, DirectoryLocation } from './AdresarClient'

// ─── Konstante ────────────────────────────────────────────────────────────────

const SERBIA_CENTER: [number, number] = [44.0165, 21.0059]
const SERBIA_ZOOM = 7

const TYPE_LABELS: Record<string, string> = {
  servis: 'Servis motocikala',
  prodavnica: 'Prodavnica i salon',
  skola: 'Škola vožnje',
  rental: 'Iznajmljivanje',
  oprema: 'Oprema i delovi',
  ostalo: 'Ostalo',
}

// ─── Custom marker ikone ──────────────────────────────────────────────────────

function makeIcon(promoted: boolean) {
  const size = promoted ? 32 : 24
  const tail = promoted ? 40 : 30
  const color = promoted ? '#E86517' : '#9CA3AF'
  const stroke = promoted ? '2' : '1.5'
  const r = promoted ? 6 : 4.5
  const cx = size / 2
  const cy = size * 0.46

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${tail}" viewBox="0 0 ${size} ${tail}">
    <path d="M${cx} 0C${(cx * 0.55).toFixed(1)} 0 0 ${(cx * 0.55).toFixed(1)} 0 ${cx}c0 ${(cx * 0.69).toFixed(1)} ${cx} ${(cx * 0.5).toFixed(1)} ${cx} ${(cx * 0.5).toFixed(1)}S${size} ${(cx + cx * 0.69).toFixed(1)} ${size} ${cx}C${size} ${(cx * 0.55).toFixed(1)} ${(size - cx * 0.55).toFixed(1)} 0 ${cx} 0z" fill="${color}" stroke="white" stroke-width="${stroke}"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="white" opacity="0.9"/>
  </svg>`

  return L.divIcon({
    className: '',
    html: svg,
    iconSize: [size, tail],
    iconAnchor: [size / 2, tail],
    popupAnchor: [0, -tail],
  })
}

const REGULAR_ICON = makeIcon(false)
const PROMOTED_ICON = makeIcon(true)

// Ikona za poslovnicu (plava)
const BRANCH_ICON = (() => {
  const size = 20
  const tail = 26
  const color = '#3B82F6'
  const cx = size / 2
  const cy = size * 0.46

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${tail}" viewBox="0 0 ${size} ${tail}">
    <path d="M${cx} 0C${(cx * 0.55).toFixed(1)} 0 0 ${(cx * 0.55).toFixed(1)} 0 ${cx}c0 ${(cx * 0.69).toFixed(1)} ${cx} ${(cx * 0.5).toFixed(1)} ${cx} ${(cx * 0.5).toFixed(1)}S${size} ${(cx + cx * 0.69).toFixed(1)} ${size} ${cx}C${size} ${(cx * 0.55).toFixed(1)} ${(size - cx * 0.55).toFixed(1)} 0 ${cx} 0z" fill="${color}" stroke="white" stroke-width="1.5"/>
    <circle cx="${cx}" cy="${cy}" r="3.5" fill="white" opacity="0.9"/>
  </svg>`

  return L.divIcon({
    className: '',
    html: svg,
    iconSize: [size, tail],
    iconAnchor: [size / 2, tail],
    popupAnchor: [0, -tail],
  })
})()

// ─── MapController ────────────────────────────────────────────────────────────

function MapController({ entry }: { entry: DirectoryEntry | null }) {
  const map = useMap()
  const prevIdRef = useRef<number | null>(null)

  useEffect(() => {
    if (entry?.lat && entry?.lng && entry.id !== prevIdRef.current) {
      prevIdRef.current = entry.id
      map.flyTo([entry.lat, entry.lng], 15, { animate: true, duration: 0.8 })
    } else if (!entry && prevIdRef.current !== null) {
      prevIdRef.current = null
      map.flyTo(SERBIA_CENTER, SERBIA_ZOOM, { animate: true, duration: 0.8 })
    }
  }, [entry, map])

  return null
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

  // Promoted markeri se renderuju posle (pojavljuju se iznad)
  const sorted = [...entries]
    .filter((e) => e.lat && e.lng)
    .sort((a, b) => (a.is_promoted ? 1 : 0) - (b.is_promoted ? 1 : 0))

  return (
    <MapContainer
      center={SERBIA_CENTER}
      zoom={SERBIA_ZOOM}
      className="h-full w-full"
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <MapController entry={selectedEntry} />

      {sorted.map((entry) => (
        <Marker
          key={entry.id}
          position={[entry.lat!, entry.lng!]}
          icon={entry.is_promoted ? PROMOTED_ICON : REGULAR_ICON}
          zIndexOffset={entry.is_promoted ? 1000 : 0}
          eventHandlers={{ click: () => onMarkerClick(entry) }}
        >
          <Popup>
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
            </div>
          </Popup>
        </Marker>
      ))}
      {/* Markeri poslovnica (plavi) */}
      {locations.map((loc) => (
        <Marker
          key={`loc-${loc.id}`}
          position={[loc.lat!, loc.lng!]}
          icon={BRANCH_ICON}
          zIndexOffset={500}
        >
          <Popup>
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
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
