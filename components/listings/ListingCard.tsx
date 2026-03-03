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
  novo: 'bg-white border border-green-500 text-green-600',
  polovno_garancija: 'bg-white border border-yellow-500 text-yellow-600',
  polovno: 'bg-white border border-gray-300 text-gray-500',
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
      className="group block bg-white rounded-xl overflow-hidden shadow-sm border border-[#EBEBEB] hover:shadow-md transition-shadow duration-200"
    >
      {/* Slika */}
      <div className="relative aspect-[4/3] bg-gray-100 rounded-xl overflow-hidden">
        {listing.primary_image ? (
          <Image
            src={listing.primary_image.url}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            priority={priority}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-gray-300 text-sm">Nema slike</span>
          </div>
        )}

        {/* Badge stanja — gornji levi ugao */}
        <span className={`absolute top-2 left-2 text-[11px] font-medium px-2 py-0.5 rounded-full ${CONDITION_STYLES[listing.condition]}`}>
          {CONDITION_LABELS[listing.condition]}
        </span>

        {/* Istaknuto badge — gornji desni ugao */}
        {promoted && (
          <span className="absolute top-2 right-2 bg-primary text-white text-[11px] font-medium px-2 py-0.5 rounded-full">
            Istaknuto
          </span>
        )}
      </div>

      {/* Sadržaj */}
      <div className="pt-2.5 pb-1">
        {/* Kategorija */}
        <span className="text-[11px] font-medium text-primary">
          {listing.category.name}
        </span>

        {/* Naslov */}
        <h3 className="text-[15px] font-medium text-[#1A1A1A] line-clamp-2 leading-snug mt-0.5 mb-1.5">
          {listing.title}
        </h3>

        {/* Cena */}
        <p className="text-[15px] font-bold text-[#1A1A1A] mb-1.5">
          {listing.price_on_request
            ? 'Po dogovoru'
            : formatPrice(listing.price, listing.price_currency)}
        </p>

        {/* Grad + datum */}
        <div className="flex items-center justify-between text-[13px] text-[#717171]">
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
