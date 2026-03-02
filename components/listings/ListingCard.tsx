import Image from 'next/image'
import Link from 'next/link'
import { MapPin, Calendar } from 'lucide-react'

export interface ListingCardListing {
  id: number
  title: string
  slug: string
  price: number | null
  price_currency: 'EUR' | 'RSD'
  price_on_request: boolean
  condition: 'novo' | 'polovno_garancija' | 'polovno'
  promoted_until: string | null
  promotion_type: string | null
  created_at: string
  category: {
    name: string
    slug: string
  }
  city: {
    name: string
  }
  primary_image: {
    url: string
  } | null
}

interface ListingCardProps {
  listing: ListingCardListing
  priority?: boolean
}

const CONDITION_LABELS: Record<ListingCardListing['condition'], string> = {
  novo: 'Novo',
  polovno_garancija: 'Polovno sa garancijom',
  polovno: 'Polovno',
}

const CONDITION_STYLES: Record<ListingCardListing['condition'], string> = {
  novo: 'bg-green-100 text-green-700',
  polovno_garancija: 'bg-yellow-100 text-yellow-700',
  polovno: 'bg-gray-100 text-gray-600',
}

function formatPrice(price: number | null, currency: 'EUR' | 'RSD'): string {
  if (price === null) return ''
  if (currency === 'EUR') {
    return new Intl.NumberFormat('sr-RS', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price)
  }
  return new Intl.NumberFormat('sr-RS', {
    style: 'currency',
    currency: 'RSD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price)
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('sr-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function isPromoted(promotedUntil: string | null): boolean {
  if (!promotedUntil) return false
  return new Date(promotedUntil) > new Date()
}

export default function ListingCard({ listing, priority = false }: ListingCardProps) {
  const promoted = isPromoted(listing.promoted_until)

  return (
    <Link
      href={`/oglas/${listing.slug}`}
      className="group block bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden transition-all duration-200 hover:shadow-md hover:-translate-y-0.5"
    >
      {/* Slika */}
      <div className="relative aspect-[4/3] bg-gray-100">
        {listing.primary_image ? (
          <Image
            src={listing.primary_image.url}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover"
            priority={priority}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-gray-300 text-sm">Nema slike</span>
          </div>
        )}

        {/* Istaknuto badge */}
        {promoted && (
          <span className="absolute top-2 left-2 bg-primary text-white text-xs font-semibold px-2 py-1 rounded-md">
            Istaknuto
          </span>
        )}
      </div>

      {/* Sadržaj */}
      <div className="p-3">
        {/* Kategorija + Stanje */}
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">
            {listing.category.name}
          </span>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-md ${CONDITION_STYLES[listing.condition]}`}>
            {CONDITION_LABELS[listing.condition]}
          </span>
        </div>

        {/* Naslov */}
        <h3 className="text-sm font-semibold text-dark line-clamp-2 leading-snug mb-1.5 group-hover:text-primary transition-colors">
          {listing.title}
        </h3>

        {/* Cena */}
        <p className="text-base font-bold text-dark mb-2">
          {listing.price_on_request
            ? 'Po dogovoru'
            : formatPrice(listing.price, listing.price_currency)}
        </p>

        {/* Grad + datum */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <MapPin size={12} className="shrink-0" />
            {listing.city.name}
          </span>
          <span className="flex items-center gap-1">
            <Calendar size={12} className="shrink-0" />
            {formatDate(listing.created_at)}
          </span>
        </div>
      </div>
    </Link>
  )
}
