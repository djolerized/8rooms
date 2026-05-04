export const dynamic = 'force-dynamic'

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { ListingCardListing } from '@/components/listings/ListingCard'
import CategoryPage from '@/components/listings/CategoryPage'
import { TYPE_SUBCATEGORY_SLUGS } from '@/lib/constants'
import {
  MOTOCIKLI_CATEGORY_CONTENT,
  MOTOCIKLI_BRAND_TAG_CLOUD,
} from '@/lib/seo-content'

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
}

// ─── generateStaticParams ─────────────────────────────────────────────────────

export async function generateStaticParams(): Promise<Params[]> {
  try {
    const supabase = createClient()
    const { data } = await supabase.from('categories').select('slug')
    return (data ?? []).map((c) => ({ kategorija: c.slug }))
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
  const { data: category } = await supabase
    .from('categories')
    .select('id, name')
    .eq('slug', params.kategorija)
    .single()

  if (!category) {
    return { title: 'Kategorija nije pronađena | motooglasi.rs' }
  }

  const { count } = await supabase
    .from('listings')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'active')
    .or('expires_at.is.null,expires_at.gt.now()')
    .eq('category_id', category.id)

  const ogImages: Record<string, string> = {
    motocikli: '/og-images/moto-oglasi-motocikli.png',
    skuteri: '/og-images/moto-oglasi-skuteri.png',
    kvadovi: '/og-images/moto-oglasi-kvadovi.png',
    'elektricna-vozila': '/og-images/moto-oglasi-elektricna-vozila.png',
    kacige: '/og-images/moto-oglasi-kacige.png',
    odeca: '/og-images/moto-oglasi-odeca.png',
    obuca: '/og-images/moto-oglasi-obuca.png',
    gume: '/og-images/moto-oglasi-gume.png',
    delovi: '/og-images/moto-oglasi-delovi.png',
    oprema: '/og-images/moto-oglasi-oprema.png',
  }

  const ogImage =
    ogImages[params.kategorija] ?? '/og-images/moto-oglasi-pocetna.png'

  const n = count ?? 0

  // Motocikli kategorija: koristi custom SEO sadržaj
  const isMotocikli = params.kategorija === 'motocikli'
  const title = isMotocikli
    ? MOTOCIKLI_CATEGORY_CONTENT.metaTitle
    : `${category.name} na prodaju | motooglasi.rs`
  const description = isMotocikli
    ? MOTOCIKLI_CATEGORY_CONTENT.metaDescription
    : `Pogledaj ${n} ${n === 1 ? 'oglas' : 'oglasa'} za ${category.name.toLowerCase()}. Kupuj i prodaj ${category.name.toLowerCase()} na motooglasi.rs`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `https://motooglasi.rs/${params.kategorija}`,
      type: 'website',
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      images: [ogImage],
    },
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function KategorijaPage({
  params,
  searchParams,
}: {
  params: Params
  searchParams: { year_from?: string; year_to?: string; city?: string }
}) {
  const supabase = createClient()

  // Provjeri da li kategorija postoji
  const { data: category } = await supabase
    .from('categories')
    .select('id, name, slug')
    .eq('slug', params.kategorija)
    .single()

  if (!category) notFound()

  // Za Delovi dohvati marke motocikala za compatible_brand filter
  // Za type-based kategorije (el. vozila, odeca, obuca, oprema) — nema marki u sidebaru
  // Za ostale — samo marke koje imaju bar jedan aktivan oglas u toj kategoriji
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let brandsPromise: any

  if (params.kategorija === 'delovi') {
    // Kompatibilne marke dolaze iz motocikala (category_id = 1)
    const { data: motoCat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', 'motocikli')
      .single()
    brandsPromise = supabase.rpc('get_active_brands', {
      p_category_id: motoCat?.id ?? 0,
    })
  } else if (TYPE_SUBCATEGORY_SLUGS.includes(params.kategorija)) {
    brandsPromise = Promise.resolve({ data: [] })
  } else {
    brandsPromise = supabase.rpc('get_active_brands', {
      p_category_id: category.id,
    })
  }

  // Cross-category: elektricna-vozila also includes electric quads
  let listingsQuery
  if (params.kategorija === 'elektricna-vozila') {
    const { data: kvadCat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', 'kvadovi')
      .single()
    const kvadCatId = kvadCat?.id ?? 0

    listingsQuery = supabase
      .from('listings')
      .select(LISTING_SELECT, { count: 'exact' })
      .eq('status', 'active')
      .or('expires_at.is.null,expires_at.gt.now()')
      .or(`category_id.eq.${category.id},and(category_id.eq.${kvadCatId},quad_type.eq.elektricni)`)
      .order('promoted_until', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .range(0, PER_PAGE - 1)
  } else {
    listingsQuery = supabase
      .from('listings')
      .select(LISTING_SELECT, { count: 'exact' })
      .eq('status', 'active')
      .or('expires_at.is.null,expires_at.gt.now()')
      .eq('category_id', category.id)
      .order('promoted_until', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .range(0, PER_PAGE - 1)
  }

  const [brandsRes, citiesRes, listingsRes] = await Promise.all([
    brandsPromise,
    supabase
      .from('cities')
      .select('id, name, slug')
      .eq('is_active', true)
      .order('is_popular', { ascending: false })
      .order('name'),
    listingsQuery,
  ])

  const brands = brandsRes.data ?? []
  const cities = citiesRes.data ?? []
  const rawListings = (listingsRes.data ?? []) as unknown as RawListing[]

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
  const initialTotal = listingsRes.count ?? 0

  // Build initial filters from URL search params
  const urlFilters: Record<string, string> = {}
  if (searchParams.year_from) urlFilters.year_min = searchParams.year_from
  if (searchParams.year_to) urlFilters.year_max = searchParams.year_to
  if (searchParams.city) urlFilters.city = searchParams.city

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${category.name} na prodaju u Srbiji`,
    description: `Oglasi za ${category.name.toLowerCase()} na motooglasi.rs`,
    url: `https://motooglasi.rs/${category.slug}`,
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
        {...(Object.keys(urlFilters).length > 0 ? { initialFilters: urlFilters } : {})}
        {...(params.kategorija === 'motocikli'
          ? {
              customH1: MOTOCIKLI_CATEGORY_CONTENT.h1,
              customParagraph: MOTOCIKLI_CATEGORY_CONTENT.paragraph,
              brandTagCloud: MOTOCIKLI_BRAND_TAG_CLOUD,
            }
          : {})}
      />
    </>
  )
}
