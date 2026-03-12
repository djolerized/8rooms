export const dynamic = 'force-dynamic'

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { ListingCardListing } from '@/components/listings/ListingCard'
import CategoryPage from '@/components/listings/CategoryPage'

const PER_PAGE = 12

const LISTING_SELECT = `
  id, title, slug, price, price_currency, price_on_request,
  condition, promoted_until, promotion_type, created_at,
  category:categories(name, slug),
  city:cities(name),
  listing_images(url, is_primary)
`

type RawListing = {
  id: number
  title: string
  slug: string
  price: number | null
  price_currency: 'EUR' | 'RSD'
  price_on_request: boolean
  condition: 'novo' | 'polovno_garancija' | 'polovno' | null
  promoted_until: string | null
  promotion_type: string | null
  created_at: string
  category: { name: string; slug: string } | null
  city: { name: string } | null
  listing_images: { url: string; is_primary: boolean }[]
}

function toListingCard(raw: RawListing): ListingCardListing {
  const primaryImg =
    raw.listing_images?.find((img) => img.is_primary) ??
    raw.listing_images?.[0] ??
    null
  return {
    id: raw.id,
    title: raw.title,
    slug: raw.slug,
    price: raw.price,
    price_currency: raw.price_currency,
    price_on_request: raw.price_on_request,
    condition: raw.condition ?? 'polovno',
    promoted_until: raw.promoted_until,
    promotion_type: raw.promotion_type,
    created_at: raw.created_at,
    category: raw.category ?? { name: '', slug: '' },
    city: raw.city ?? { name: '' },
    primary_image: primaryImg ? { url: primaryImg.url } : null,
  }
}

// ─── generateMetadata ─────────────────────────────────────────────────────────

export async function generateMetadata(): Promise<Metadata> {
  const supabase = createClient()

  const { data: category } = await supabase
    .from('categories')
    .select('id')
    .eq('slug', 'kvadovi')
    .single()

  const catId = category?.id ?? 0

  const [{ count }, { data: ogListing }] = await Promise.all([
    supabase
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active')
      .or('expires_at.is.null,expires_at.gt.now()')
      .eq('category_id', catId),
    supabase
      .from('listings')
      .select('listing_images(url)')
      .eq('status', 'active')
      .or('expires_at.is.null,expires_at.gt.now()')
      .eq('category_id', catId)
      .order('promoted_until', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(1)
      .single(),
  ])

  const ogImage =
    (ogListing?.listing_images as unknown as { url: string }[])?.[0]?.url ??
    'https://motooglasi.rs/og-default.jpg'

  const n = count ?? 0
  const title = 'Kvadovi na prodaju | motooglasi.rs'
  const description = `Pogledaj ${n} ${n === 1 ? 'oglas' : 'oglasa'} za kvadove. Kupuj i prodaj kvadove na motooglasi.rs`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: 'https://motooglasi.rs/kvadovi',
      type: 'website',
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function KvadoviPage() {
  const supabase = createClient()

  const { data: category } = await supabase
    .from('categories')
    .select('id, name, slug')
    .eq('slug', 'kvadovi')
    .single()

  if (!category) notFound()

  const [brandsRes, citiesRes, listingsRes] = await Promise.all([
    supabase.rpc('get_active_brands', { p_category_id: category.id }),
    supabase
      .from('cities')
      .select('id, name, slug')
      .eq('is_active', true)
      .order('is_popular', { ascending: false })
      .order('name'),
    supabase
      .from('listings')
      .select(LISTING_SELECT, { count: 'exact' })
      .eq('status', 'active')
      .or('expires_at.is.null,expires_at.gt.now()')
      .eq('category_id', category.id)
      .order('promoted_until', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .range(0, PER_PAGE - 1),
  ])

  const brands = brandsRes.data ?? []
  const cities = citiesRes.data ?? []
  const rawListings = (listingsRes.data ?? []) as unknown as RawListing[]

  // Shuffle promoted listings
  const now = new Date().toISOString()
  let promotedEnd = 0
  for (let i = 0; i < rawListings.length; i++) {
    if (rawListings[i].promoted_until && rawListings[i].promoted_until! > now) {
      promotedEnd = i + 1
    } else {
      break
    }
  }
  if (promotedEnd > 1) {
    for (let i = promotedEnd - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rawListings[i], rawListings[j]] = [rawListings[j], rawListings[i]]
    }
  }

  const initialListings = rawListings.map(toListingCard)
  const initialTotal = listingsRes.count ?? 0

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Kvadovi na prodaju u Srbiji',
    description: 'Oglasi za kvadove na motooglasi.rs',
    url: 'https://motooglasi.rs/kvadovi',
    numberOfItems: initialTotal,
    itemListElement: initialListings.slice(0, 10).map((listing, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `https://motooglasi.rs/oglas/${listing.slug}`,
      name: listing.title,
    })),
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <CategoryPage
        categoryName={category.name}
        categorySlug={category.slug}
        brandName={null}
        brandSlug={null}
        brands={brands}
        cities={cities}
        initialListings={initialListings}
        initialTotal={initialTotal}
      />
    </>
  )
}
