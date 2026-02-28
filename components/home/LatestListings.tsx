'use client'

import { useState } from 'react'
import ListingCard, { type ListingCardListing } from '@/components/listings/ListingCard'
import { loadMoreListings } from '@/app/actions'

interface Props {
  initialListings: ListingCardListing[]
}

export default function LatestListings({ initialListings }: Props) {
  const [listings, setListings] = useState(initialListings)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(initialListings.length === 8)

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

      {listings.length === 0 ? (
        <p className="text-gray-500 text-sm">Nema oglasa za prikaz.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}

      {hasMore && (
        <div className="text-center mt-8">
          <button
            onClick={handleLoadMore}
            disabled={loading}
            className="px-8 py-2.5 border border-primary text-primary hover:bg-primary hover:text-white font-semibold text-sm rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? 'Učitavanje...' : 'Učitaj više'}
          </button>
        </div>
      )}
    </section>
  )
}
