'use client'

import { useState } from 'react'
import ListingCard, { type ListingCardListing } from '@/components/listings/ListingCard'
import ListingCardSkeleton from '@/components/ui/ListingCardSkeleton'
import ErrorBoundary from '@/components/ui/ErrorBoundary'
import { loadMoreListings } from '@/app/actions'

interface Props {
  initialListings: ListingCardListing[]
  priorityCount?: number
  filterCategorySlug?: string | null
}

function LatestListingsInner({ initialListings, priorityCount = 0, filterCategorySlug }: Props) {
  const [listings, setListings] = useState(initialListings)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(initialListings.length === 8)

  const displayedListings = filterCategorySlug
    ? listings.filter((l) => l.category.slug === filterCategorySlug)
    : listings

  async function handleLoadMore() {
    setLoading(true)
    try {
      const more = await loadMoreListings(page)
      setListings((prev) => [...prev, ...more])
      setPage((prev) => prev + 1)
      if (more.length < 8) setHasMore(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section>
      <h2 className="text-2xl font-bold text-dark mb-6">Najnoviji oglasi</h2>

      {displayedListings.length === 0 ? (
        <p className="text-gray-500 text-sm">Nema oglasa za prikaz.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {displayedListings.map((listing, i) => (
            <ListingCard key={listing.id} listing={listing} priority={i < priorityCount} />
          ))}
          {loading && Array.from({ length: 8 }).map((_, i) => (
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
    </section>
  )
}

export default function LatestListings(props: Props) {
  return (
    <ErrorBoundary>
      <LatestListingsInner {...props} />
    </ErrorBoundary>
  )
}
