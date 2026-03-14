export const dynamic = 'force-dynamic'

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { ListingCardListing } from '@/components/listings/ListingCard'
import CategoryPage from '@/components/listings/CategoryPage'
import { CATEGORIES_WITH_BRAND_PAGES } from '@/lib/constants'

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

// ─── Params ───────────────────────────────────────────────────────────────────

interface Params {
  kategorija: string
  marka: string
}

// ─── generateStaticParams ─────────────────────────────────────────────────────

export async function generateStaticParams(): Promise<Params[]> {
  try {
    const supabase = createClient()

    // Dohvati samo kategorije koje imaju URL stranice za marke
    const { data: categories } = await supabase
      .from('categories')
      .select('id, slug')
      .in('slug', CATEGORIES_WITH_BRAND_PAGES)

    if (!categories?.length) return []

    const categoryIds = categories.map((c) => c.id)
    const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c.slug]))

    const { data: brands } = await supabase
      .from('brands')
      .select('slug, category_id')
      .in('category_id', categoryIds)
      .eq('is_active', true)

    return (brands ?? []).map((b) => ({
      kategorija: categoryMap[b.category_id],
      marka: b.slug,
    }))
  } catch {
    return []
  }
}

// ─── generateMetadata ─────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Params
}): Promise<Metadata> {
  const supabase = createClient()

  const [categoryRes, brandRes] = await Promise.all([
    supabase.from('categories').select('id, name').eq('slug', params.kategorija).single(),
    supabase
      .from('brands')
      .select('id, name')
      .eq('slug', params.marka)
      .single(),
  ])

  const category = categoryRes.data
  const brand = brandRes.data

  if (!category || !brand) {
    return { title: 'Stranica nije pronađena | motooglasi.rs' }
  }

  const [{ count }, { data: ogListing }] = await Promise.all([
    supabase
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active')
      .or('expires_at.is.null,expires_at.gt.now()')
      .eq('category_id', category.id)
      .eq('brand_id', brand.id),
    supabase
      .from('listings')
      .select('listing_images(url)')
      .eq('status', 'active')
      .or('expires_at.is.null,expires_at.gt.now()')
      .eq('category_id', category.id)
      .eq('brand_id', brand.id)
      .order('promoted_until', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(1)
      .single(),
  ])

  const ogImage =
    (ogListing?.listing_images as unknown as { url: string }[])?.[0]?.url ??
    'https://motooglasi.rs/og-default.jpg'

  const n = count ?? 0
  const isEmpty = n === 0

  if (isEmpty) {
    return {
      title: `${brand.name} ${category.name.toLowerCase()} | motooglasi.rs`,
      robots: { index: false, follow: false },
    }
  }

  const title = `${brand.name} ${category.name.toLowerCase()} na prodaju | motooglasi.rs`
  const description = `${n} ${n === 1 ? 'oglas' : 'oglasa'} za ${brand.name} ${category.name.toLowerCase()}. Pronađi polovne i nove ${brand.name} modele na motooglasi.rs`

  return {
    title,
    description,
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: `https://motooglasi.rs/${params.kategorija}/${params.marka}`,
      type: 'website',
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function MarkaPage({
  params,
  searchParams,
}: {
  params: Params
  searchParams: { year_from?: string; year_to?: string; city?: string }
}) {
  // Kategorije bez URL stranica po marki vraćaju 404
  if (!CATEGORIES_WITH_BRAND_PAGES.includes(params.kategorija)) {
    notFound()
  }

  const supabase = createClient()

  // Dohvati kategoriju i gradove paralelno
  const [categoryRes, citiesRes] = await Promise.all([
    supabase
      .from('categories')
      .select('id, name, slug')
      .eq('slug', params.kategorija)
      .single(),
    supabase
      .from('cities')
      .select('id, name, slug')
      .eq('is_active', true)
      .order('is_popular', { ascending: false })
      .order('name'),
  ])

  const category = categoryRes.data
  if (!category) notFound()

  // Dohvati konkretnu marku za ovu kategoriju
  const { data: brand } = await supabase
    .from('brands')
    .select('id, name, slug')
    .eq('category_id', category.id)
    .eq('slug', params.marka)
    .single()

  if (!brand) notFound()

  // Dohvati samo marke koje imaju aktivan oglas u ovoj kategoriji
  const { data: categoryBrands } = await supabase.rpc('get_active_brands', {
    p_category_id: category.id,
  })

  // Dohvati početne listinge filtrirane po kategoriji i marki
  const { data: listingsData, count } = await supabase
    .from('listings')
    .select(LISTING_SELECT, { count: 'exact' })
    .eq('status', 'active')
    .or('expires_at.is.null,expires_at.gt.now()')
    .eq('category_id', category.id)
    .eq('brand_id', brand.id)
    .order('promoted_until', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .range(0, PER_PAGE - 1)

  const rawListings = (listingsData ?? []) as unknown as RawListing[]

  // Shuffle promoted listings within the page results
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
  const initialTotal = count ?? 0
  const isEmpty = initialTotal === 0

  if (isEmpty) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-16 text-center">
        <h1 className="mb-4 text-2xl font-bold text-dark">
          Trenutno nema oglasa za {brand.name} u kategoriji {category.name}
        </h1>
        <p className="mb-8 text-gray-600">
          Proverite ponovo kasnije ili pogledajte sve oglase u ovoj kategoriji.
        </p>
        <a
          href={`/${category.slug}`}
          className="inline-block rounded-lg bg-primary px-6 py-3 font-semibold text-white transition-colors hover:bg-primary-dark"
        >
          Pogledaj sve {category.name} →
        </a>
      </main>
    )
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${brand.name} ${category.name.toLowerCase()} na prodaju u Srbiji`,
    description: `Oglasi za ${brand.name} ${category.name.toLowerCase()} na motooglasi.rs`,
    url: `https://motooglasi.rs/${category.slug}/${brand.slug}`,
    numberOfItems: initialTotal,
    itemListElement: initialListings.slice(0, 10).map((listing, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `https://motooglasi.rs/oglas/${listing.slug}`,
      name: listing.title,
    })),
  }

  // Build initial filters from URL search params
  const initialFilters: Record<string, string> = {}
  if (searchParams.year_from) initialFilters.year_min = searchParams.year_from
  if (searchParams.year_to) initialFilters.year_max = searchParams.year_to
  if (searchParams.city) initialFilters.city = searchParams.city
  const hasFilters = Object.keys(initialFilters).length > 0

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <CategoryPage
        categoryName={category.name}
        categorySlug={category.slug}
        brandName={brand.name}
        brandSlug={brand.slug}
        brands={categoryBrands ?? []}
        cities={citiesRes.data ?? []}
        initialListings={initialListings}
        initialTotal={initialTotal}
        {...(hasFilters ? { initialFilters } : {})}
      />
    </>
  )
}
