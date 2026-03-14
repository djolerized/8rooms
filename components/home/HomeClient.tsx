'use client'

import { useState } from 'react'
import HeroSearch from './HeroSearch'
import ListingCard from '@/components/listings/ListingCard'
import ListingCardSkeleton from '@/components/ui/ListingCardSkeleton'
import type { ListingCardListing } from '@/components/listings/ListingCard'
import { loadMoreListings } from '@/app/actions'

interface Category {
  id: number
  name: string
  slug: string
  icon: string
}

interface City {
  id: number
  name: string
  slug: string
}

interface HomeClientProps {
  categories: Category[]
  cities: City[]
  initialCount: number
  listings: ListingCardListing[]
  initialNonPromotedCount: number
  heroH1?: { line1: string; highlight: string; line2: string }
  tagline?: string
}

export default function HomeClient({
  categories,
  cities,
  initialCount,
  listings,
  initialNonPromotedCount,
  heroH1,
  tagline,
}: HomeClientProps) {
  const [displayListings, setDisplayListings] = useState(listings)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(initialNonPromotedCount === 8)

  async function handleLoadMore() {
    setLoading(true)
    try {
      const more = await loadMoreListings(page)
      setDisplayListings((prev) => [...prev, ...more])
      setPage((prev) => prev + 1)
      if (more.length < 8) setHasMore(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <HeroSearch
        categories={categories}
        cities={cities}
        initialCount={initialCount}
        onCategoryChange={() => {}}
        heroH1={heroH1}
        tagline={tagline}
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12">
        {displayListings.length === 0 && !loading ? (
          <p className="text-gray-500 text-sm">Nema oglasa za prikaz.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayListings.map((listing, i) => (
              <ListingCard key={listing.id} listing={listing} priority={i < 4} />
            ))}
            {loading &&
              Array.from({ length: 8 }).map((_, i) => (
                <ListingCardSkeleton key={`skel-${i}`} />
              ))}
          </div>
        )}

        {hasMore && !loading && (
          <div className="text-center mt-8">
            <button
              onClick={handleLoadMore}
              className="px-8 py-2.5 border border-primary text-primary hover:bg-primary hover:text-white font-semibold text-sm rounded-lg transition-colors"
            >
              Učitaj više
            </button>
          </div>
        )}
      </div>
    </>
  )
}
