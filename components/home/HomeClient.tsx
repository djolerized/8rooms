'use client'

import { useState } from 'react'
import HeroSearch from './HeroSearch'
import LatestListings from './LatestListings'
import ListingCard from '@/components/listings/ListingCard'
import type { ListingCardListing } from '@/components/listings/ListingCard'

interface Category {
  id: number
  name: string
  slug: string
  icon: string
}

interface City {
  id: number
  name: string
}

interface HomeClientProps {
  categories: Category[]
  cities: City[]
  initialCount: number
  featured: ListingCardListing[]
  latest: ListingCardListing[]
}

export default function HomeClient({
  categories,
  cities,
  initialCount,
  featured,
  latest,
}: HomeClientProps) {
  const [filterSlug, setFilterSlug] = useState<string | null>(null)

  const filteredFeatured = filterSlug
    ? featured.filter((l) => l.category.slug === filterSlug)
    : featured

  return (
    <>
      <HeroSearch
        categories={categories}
        cities={cities}
        initialCount={initialCount}
        onCategoryChange={(cat) => setFilterSlug(cat?.slug ?? null)}
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 space-y-12">
        {filteredFeatured.length > 0 && (
          <section>
            <h2 className="text-2xl font-bold text-dark mb-6">Istaknuti oglasi</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredFeatured.map((listing, i) => (
                <ListingCard key={listing.id} listing={listing} priority={i < 4} />
              ))}
            </div>
          </section>
        )}

        <LatestListings
          initialListings={latest}
          priorityCount={filteredFeatured.length === 0 ? 4 : 0}
          filterCategorySlug={filterSlug}
        />
      </div>
    </>
  )
}
