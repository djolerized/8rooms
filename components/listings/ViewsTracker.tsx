'use client'

import { useEffect } from 'react'
import { incrementViews } from '@/app/oglas/actions'

export default function ViewsTracker({ listingId }: { listingId: number }) {
  useEffect(() => {
    incrementViews(listingId)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
