'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { MapPin, Heart, TrendingUp } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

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
  polovno_garancija: 'Garancija',
  polovno: 'Polovno',
}

const CONDITION_STYLES: Record<ListingCardListing['condition'], string> = {
  novo: 'bg-[#22C55E] text-white',
  polovno_garancija: 'bg-[#F59E0B] text-white',
  polovno: 'bg-[#6B7280] text-white',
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

function isPromoted(promotedUntil: string | null): boolean {
  if (!promotedUntil) return false
  return new Date(promotedUntil) > new Date()
}

export default function ListingCard({ listing, priority = false }: ListingCardProps) {
  const promoted = isPromoted(listing.promoted_until)
  const [userId, setUserId] = useState<string | null>(null)
  const [isFavorite, setIsFavorite] = useState(false)

  useEffect(() => {
    const supabase = createClient()

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      setUserId(user.id)

      supabase
        .from('listing_favorites')
        .select('id')
        .eq('user_id', user.id)
        .eq('listing_id', listing.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) setIsFavorite(true)
        })
    })
  }, [listing.id])

  const toggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!userId) return

    const prev = isFavorite
    setIsFavorite(!prev)

    const supabase = createClient()
    if (prev) {
      const { error } = await supabase
        .from('listing_favorites')
        .delete()
        .eq('user_id', userId)
        .eq('listing_id', listing.id)
      if (error) setIsFavorite(prev)
    } else {
      const { error } = await supabase
        .from('listing_favorites')
        .insert({ user_id: userId, listing_id: listing.id })
      if (error) setIsFavorite(prev)
    }
  }

  return (
    <Link
      href={`/oglas/${listing.slug}`}
      className={`group block bg-white rounded-xl overflow-hidden transition-shadow duration-200 hover:shadow-md ${
        promoted ? 'border-2 border-[#E86517]' : 'border border-[#EBEBEB]'
      }`}
    >
      {/* Slika */}
      <div className="relative aspect-[4/3] bg-gray-100 overflow-hidden">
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

        {/* Badges — gornji levi ugao */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${CONDITION_STYLES[listing.condition]}`}>
            {CONDITION_LABELS[listing.condition]}
          </span>
          {promoted && (
            <span className="bg-[#E86517] text-white text-xs font-semibold px-2 py-1 rounded-full flex items-center gap-1">
              <TrendingUp size={11} />
              PROMOVISANO
            </span>
          )}
        </div>

        {/* Heart — gornji desni ugao (samo za ulogovane) */}
        {userId && (
          <button
            className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white border border-[#EBEBEB] flex items-center justify-center hover:border-[#E86517] transition-colors"
            onClick={toggleFavorite}
            aria-label={isFavorite ? 'Ukloni iz omiljenih' : 'Sačuvaj oglas'}
          >
            <Heart
              size={15}
              className={isFavorite ? 'text-primary fill-current' : 'text-gray-400'}
            />
          </button>
        )}

        {/* ID badge — donji desni ugao */}
        <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[11px] font-medium px-2 py-0.5 rounded-full">
          #{listing.id}
        </span>
      </div>

      {/* Info deo */}
      <div className={`px-3 pt-2.5 pb-3 ${promoted ? 'bg-[#FFF9F5]' : ''}`}>
        {/* Naslov */}
        <h3 className="text-[15px] font-semibold text-[#1A1A1A] line-clamp-2 leading-snug mb-1">
          {listing.title}
        </h3>

        {/* Grad */}
        <p className="flex items-center gap-1 text-[13px] text-[#717171] mb-2">
          <MapPin size={12} className="shrink-0" />
          {listing.city.name}
        </p>

        {/* Cena + Pogledaj */}
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] text-[#717171] mb-0.5">Cena</p>
            <p className={`text-[16px] font-bold ${listing.price_on_request ? 'text-[#E86517]' : 'text-[#1A1A1A]'}`}>
              {listing.price_on_request
                ? 'Po dogovoru'
                : formatPrice(listing.price, listing.price_currency)}
            </p>
          </div>
          <span className="border border-[#E86517] text-[#E86517] text-sm rounded-lg px-3 py-1.5 hover:bg-[#FFF5F0] transition-colors shrink-0">
            Pogledaj
          </span>
        </div>
      </div>
    </Link>
  )
}
