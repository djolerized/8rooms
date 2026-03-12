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

// ─── Statički tipovi kvadova ─────────────────────────────────────────────────

const QUAD_TYPE_SLUGS = ['sportski', 'radni', 'deciji', 'elektricni'] as const
type QuadTypeSlug = (typeof QUAD_TYPE_SLUGS)[number]

const QUAD_TYPE_LABELS: Record<QuadTypeSlug, string> = {
  sportski: 'Sportski',
  radni: 'Radni',
  deciji: 'Dečiji',
  elektricni: 'Električni',
}

function isQuadType(slug: string): slug is QuadTypeSlug {
  return (QUAD_TYPE_SLUGS as readonly string[]).includes(slug)
}

// ─── Params ──────────────────────────────────────────────────────────────────

interface Params {
  slug: string
}

// ─── generateStaticParams ────────────────────────────────────────────────────

export async function generateStaticParams(): Promise<Params[]> {
  try {
    const supabase = createClient()

    // Statički tipovi
    const typeParams = QUAD_TYPE_SLUGS.map((s) => ({ slug: s }))

    // Marke za category_id = 9
    const { data: brands } = await supabase
      .from('brands')
      .select('slug')
      .eq('category_id', 9)
      .eq('is_active', true)

    const brandParams = (brands ?? []).map((b) => ({ slug: b.slug }))

    return [...typeParams, ...brandParams]
  } catch {
    return []
  }
}

// ─── generateMetadata ────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Params
}): Promise<Metadata> {
  const { slug } = params

  const supabase = createClient()

  if (isQuadType(slug)) {
    const label = QUAD_TYPE_LABELS[slug]
    const title = `${label} kvadovi na prodaju | motooglasi.rs`
    const description = `Pronađi ${label.toLowerCase()} kvadove na motooglasi.rs. Kupuj i prodaj polovne i nove ${label.toLowerCase()} kvadove.`

    const { data: ogListing } = await supabase
      .from('listings')
      .select('listing_images(url)')
      .eq('status', 'active')
      .eq('category_id', 9)
      .eq('quad_type', slug)
      .order('promoted_until', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    const ogImage =
      (ogListing?.listing_images as unknown as { url: string }[])?.[0]?.url ??
      'https://motooglasi.rs/og-default.jpg'

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: `https://motooglasi.rs/kvadovi/${slug}`,
        type: 'website',
        images: [{ url: ogImage, width: 1200, height: 630 }],
      },
    }
  }

  // Marka
  const { data: brand } = await supabase
    .from('brands')
    .select('id, name')
    .eq('category_id', 9)
    .eq('slug', slug)
    .single()

  if (!brand) {
    return { title: 'Stranica nije pronađena | motooglasi.rs' }
  }

  const { data: ogListing } = await supabase
    .from('listings')
    .select('listing_images(url)')
    .eq('status', 'active')
    .eq('category_id', 9)
    .eq('brand_id', brand.id)
    .order('promoted_until', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  const ogImage =
    (ogListing?.listing_images as unknown as { url: string }[])?.[0]?.url ??
    'https://motooglasi.rs/og-default.jpg'

  const title = `${brand.name} kvadovi na prodaju | motooglasi.rs`
  const description = `Pronađi ${brand.name} kvadove na motooglasi.rs. Kupuj i prodaj polovne i nove ${brand.name} kvadove.`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `https://motooglasi.rs/kvadovi/${slug}`,
      type: 'website',
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
  }
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default async function KvadoviSlugPage({ params }: { params: Params }) {
  const { slug } = params
  const supabase = createClient()

  // Dohvati kategoriju Kvadovi
  const { data: category } = await supabase
    .from('categories')
    .select('id, name, slug')
    .eq('slug', 'kvadovi')
    .single()

  if (!category) notFound()

  // Gradovi (potrebni za oba slučaja)
  const citiesPromise = supabase
    .from('cities')
    .select('id, name, slug')
    .eq('is_active', true)
    .order('is_popular', { ascending: false })
    .order('name')

  // Marke za sidebar
  const brandsPromise = supabase.rpc('get_active_brands', {
    p_category_id: category.id,
  })

  if (isQuadType(slug)) {
    // ─── TIP stranica ──────────────────────────────────────────────────

    const label = QUAD_TYPE_LABELS[slug]

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let listingsQuery: any

    if (slug === 'elektricni') {
      // Cross-category: kvadovi elektricni + EV elektricni-kvad
      const { data: evCategory } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', 'elektricna-vozila')
        .single()
      const evCatId = evCategory?.id ?? 0

      listingsQuery = supabase
        .from('listings')
        .select(LISTING_SELECT, { count: 'exact' })
        .eq('status', 'active')
        .or(
          `and(category_id.eq.${category.id},quad_type.eq.elektricni),and(category_id.eq.${evCatId},ev_subcategory.eq.elektricni-kvad)`
        )
        .order('promoted_until', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .range(0, PER_PAGE - 1)
    } else {
      listingsQuery = supabase
        .from('listings')
        .select(LISTING_SELECT, { count: 'exact' })
        .eq('status', 'active')
        .eq('category_id', category.id)
        .eq('quad_type', slug)
        .order('promoted_until', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .range(0, PER_PAGE - 1)
    }

    const [brandsRes, citiesRes, listingsRes] = await Promise.all([
      brandsPromise,
      citiesPromise,
      listingsQuery,
    ])

    const rawListings = (listingsRes.data ?? []) as unknown as RawListing[]
    shufflePromoted(rawListings)

    const initialListings = rawListings.map(toListingCard)
    const initialTotal = listingsRes.count ?? 0

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${label} kvadovi na prodaju u Srbiji`,
      description: `Oglasi za ${label.toLowerCase()} kvadove na motooglasi.rs`,
      url: `https://motooglasi.rs/kvadovi/${slug}`,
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
          brandName={label}
          brandSlug={null}
          brands={brandsRes.data ?? []}
          cities={citiesRes.data ?? []}
          initialListings={initialListings}
          initialTotal={initialTotal}
          fixedApiParams={{ quad_type: slug }}
        />
      </>
    )
  }

  // ─── MARKA stranica ────────────────────────────────────────────────────

  const { data: brand } = await supabase
    .from('brands')
    .select('id, name, slug')
    .eq('category_id', category.id)
    .eq('slug', slug)
    .single()

  if (!brand) notFound()

  const [brandsRes, citiesRes, listingsRes] = await Promise.all([
    brandsPromise,
    citiesPromise,
    supabase
      .from('listings')
      .select(LISTING_SELECT, { count: 'exact' })
      .eq('status', 'active')
      .eq('category_id', category.id)
      .eq('brand_id', brand.id)
      .order('promoted_until', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .range(0, PER_PAGE - 1),
  ])

  const rawListings = (listingsRes.data ?? []) as unknown as RawListing[]
  shufflePromoted(rawListings)

  const initialListings = rawListings.map(toListingCard)
  const initialTotal = listingsRes.count ?? 0

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${brand.name} kvadovi na prodaju u Srbiji`,
    description: `Oglasi za ${brand.name} kvadove na motooglasi.rs`,
    url: `https://motooglasi.rs/kvadovi/${brand.slug}`,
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
        brandName={brand.name}
        brandSlug={brand.slug}
        brands={brandsRes.data ?? []}
        cities={citiesRes.data ?? []}
        initialListings={initialListings}
        initialTotal={initialTotal}
      />
    </>
  )
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function shufflePromoted(rawListings: RawListing[]) {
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
}
