export const dynamic = 'force-dynamic'

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { ListingCardListing } from '@/components/listings/ListingCard'
import CategoryPage from '@/components/listings/CategoryPage'
import {
  BRAND_SUBCATEGORY_SLUGS,
  TYPE_SUBCATEGORY_SLUGS,
  TYPE_SUBCATEGORIES,
  CATEGORIES_WITH_BRAND_PAGES,
  getTypeFilterKey,
} from '@/lib/constants'
import { MOTOCIKLI_BRAND_CONTENT } from '@/lib/seo-content'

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

const CATEGORY_OG_IMAGES: Record<string, string> = {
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

// ─── Params ───────────────────────────────────────────────────────────────────

interface Params {
  kategorija: string
  potkategorija: string
}

// ─── generateStaticParams ─────────────────────────────────────────────────────

export async function generateStaticParams(): Promise<Params[]> {
  try {
    const supabase = createClient()
    const results: Params[] = []

    // 1. Brand-based subcategories: fetch from DB
    const { data: brandCategories } = await supabase
      .from('categories')
      .select('id, slug')
      .in('slug', BRAND_SUBCATEGORY_SLUGS)

    if (brandCategories?.length) {
      const categoryIds = brandCategories.map((c) => c.id)
      const categoryMap = Object.fromEntries(brandCategories.map((c) => [c.id, c.slug]))

      const { data: brands } = await supabase
        .from('brands')
        .select('slug, category_id')
        .in('category_id', categoryIds)
        .eq('is_active', true)

      for (const b of brands ?? []) {
        results.push({
          kategorija: categoryMap[b.category_id],
          potkategorija: b.slug,
        })
      }
    }

    // 2. Type-based subcategories: from constants
    for (const catSlug of TYPE_SUBCATEGORY_SLUGS) {
      const types = TYPE_SUBCATEGORIES[catSlug] ?? []
      for (const t of types) {
        results.push({
          kategorija: catSlug,
          potkategorija: t.slug,
        })
      }
    }

    return results
  } catch {
    return []
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isTypeBased(categorySlug: string): boolean {
  return TYPE_SUBCATEGORY_SLUGS.includes(categorySlug)
}

function getTypeInfo(categorySlug: string, typeSlug: string) {
  const types = TYPE_SUBCATEGORIES[categorySlug]
  return types?.find((t) => t.slug === typeSlug) ?? null
}

// ─── generateMetadata ─────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Params
}): Promise<Metadata> {
  // Kategorija koja nema potkategorijske stranice → 404
  if (!CATEGORIES_WITH_BRAND_PAGES.includes(params.kategorija)) {
    return { title: 'Stranica nije pronađena | motooglasi.rs' }
  }

  const supabase = createClient()

  const { data: category } = await supabase
    .from('categories')
    .select('id, name')
    .eq('slug', params.kategorija)
    .single()

  if (!category) {
    return { title: 'Stranica nije pronađena | motooglasi.rs' }
  }

  // ── TYPE-based subcategory ──
  if (isTypeBased(params.kategorija)) {
    const typeInfo = getTypeInfo(params.kategorija, params.potkategorija)
    if (!typeInfo) {
      return { title: 'Stranica nije pronađena | motooglasi.rs' }
    }

    const title = `${typeInfo.name} na prodaju | motooglasi.rs`
    const description = `Oglasi za ${typeInfo.name.toLowerCase()} u kategoriji ${category.name.toLowerCase()}. Pronađi najbolje ponude na motooglasi.rs`
    const ogImage =
      CATEGORY_OG_IMAGES[params.kategorija] ?? '/og-images/moto-oglasi-pocetna.png'

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: `https://motooglasi.rs/${params.kategorija}/${params.potkategorija}`,
        type: 'website',
        images: [{ url: ogImage, width: 1200, height: 630 }],
      },
      twitter: {
        card: 'summary_large_image',
        images: [ogImage],
      },
    }
  }

  // ── BRAND-based subcategory ──
  const { data: brand } = await supabase
    .from('brands')
    .select('id, name')
    .eq('slug', params.potkategorija)
    .single()

  if (!brand) {
    return { title: 'Stranica nije pronađena | motooglasi.rs' }
  }

  const { count } = await supabase
    .from('listings')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'active')
    .or('expires_at.is.null,expires_at.gt.now()')
    .eq('category_id', category.id)
    .eq('brand_id', brand.id)

  const ogImage =
    CATEGORY_OG_IMAGES[params.kategorija] ?? '/og-images/moto-oglasi-pocetna.png'

  const n = count ?? 0
  const isEmpty = n === 0

  if (isEmpty) {
    return {
      title: `${brand.name} ${category.name.toLowerCase()} | motooglasi.rs`,
      robots: { index: false, follow: false },
    }
  }

  // Motocikli: custom SEO meta tagovi po brendu (sa fallback-om)
  const isMotocikli = params.kategorija === 'motocikli'
  const motoContent = isMotocikli
    ? MOTOCIKLI_BRAND_CONTENT[params.potkategorija]
    : undefined

  const title = motoContent
    ? motoContent.metaTitle
    : isMotocikli
      ? `${brand.name} ${category.name.toLowerCase()} na prodaju | motooglasi.rs`
      : `${brand.name} ${category.name.toLowerCase()} na prodaju | motooglasi.rs`
  const description = motoContent
    ? motoContent.metaDescription
    : isMotocikli
      ? `Kupite nov ili polovan ${brand.name} ${category.name.toLowerCase()}. Veliki izbor na motooglasi.rs`
      : `${n} ${n === 1 ? 'oglas' : 'oglasa'} za ${brand.name} ${category.name.toLowerCase()}. Pronađi polovne i nove ${brand.name} modele na motooglasi.rs`

  return {
    title,
    description,
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: `https://motooglasi.rs/${params.kategorija}/${params.potkategorija}`,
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

export default async function PotkategorijaPage({
  params,
  searchParams,
}: {
  params: Params
  searchParams: { year_from?: string; year_to?: string; city?: string }
}) {
  // Kategorije bez potkategorijskih stranica → 404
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

  // ── TYPE-based subcategory ──────────────────────────────────────────────────
  if (isTypeBased(params.kategorija)) {
    const typeInfo = getTypeInfo(params.kategorija, params.potkategorija)
    if (!typeInfo) notFound()

    // Build query with type filter
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let listingsQuery: any

    if (params.kategorija === 'elektricna-vozila') {
      // EV uses ev_subcategory column
      // Cross-category: elektricni-kvadovi → also include kvadovi with quad_type=elektricni
      if (params.potkategorija === 'elektricni-kvadovi') {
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
          .or(
            `and(category_id.eq.${category.id},ev_subcategory.eq.${params.potkategorija}),and(category_id.eq.${kvadCatId},quad_type.eq.elektricni)`
          )
      } else {
        listingsQuery = supabase
          .from('listings')
          .select(LISTING_SELECT, { count: 'exact' })
          .eq('status', 'active')
          .or('expires_at.is.null,expires_at.gt.now()')
          .eq('category_id', category.id)
          .eq('ev_subcategory', params.potkategorija)
      }
    } else {
      // odeca, obuca, oprema → filter via attributes JSONB
      const filterKey = getTypeFilterKey(params.kategorija)!
      listingsQuery = supabase
        .from('listings')
        .select(LISTING_SELECT, { count: 'exact' })
        .eq('status', 'active')
        .or('expires_at.is.null,expires_at.gt.now()')
        .eq('category_id', category.id)
        .eq(`attributes->>${filterKey}`, params.potkategorija)
    }

    listingsQuery = listingsQuery
      .order('promoted_until', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .range(0, PER_PAGE - 1)

    const { data: listingsData, count } = await listingsQuery
    const rawListings = (listingsData ?? []) as unknown as RawListing[]
    shufflePromoted(rawListings)

    const initialListings = rawListings.map(toListingCard)
    const initialTotal = count ?? 0

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${typeInfo.name} na prodaju u Srbiji`,
      description: `Oglasi za ${typeInfo.name.toLowerCase()} na motooglasi.rs`,
      url: `https://motooglasi.rs/${category.slug}/${typeInfo.slug}`,
      numberOfItems: initialTotal,
      itemListElement: initialListings.slice(0, 10).map((listing, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `https://motooglasi.rs/oglas/${listing.slug}`,
        name: listing.title,
      })),
    }

    const initialFilters: Record<string, string> = {}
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
          brandName={typeInfo.name}
          brandSlug={typeInfo.slug}
          brands={[]}
          cities={citiesRes.data ?? []}
          initialListings={initialListings}
          initialTotal={initialTotal}
          subcategoryMode="type"
          {...(hasFilters ? { initialFilters } : {})}
        />
      </>
    )
  }

  // ── BRAND-based subcategory ─────────────────────────────────────────────────

  // Dohvati konkretnu marku za ovu kategoriju
  const { data: brand } = await supabase
    .from('brands')
    .select('id, name, slug')
    .eq('category_id', category.id)
    .eq('slug', params.potkategorija)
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
  shufflePromoted(rawListings)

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

  // Motocikli: custom H1 + paragraph po brend slug-u (sa fallback-om na "{brand} {kategorija}")
  const isMotocikli = params.kategorija === 'motocikli'
  const motoContent = isMotocikli
    ? MOTOCIKLI_BRAND_CONTENT[params.potkategorija]
    : undefined
  const customH1 = isMotocikli
    ? motoContent?.h1 ?? `${brand.name} ${category.name.toLowerCase()}`
    : undefined
  const customParagraph = motoContent?.paragraph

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
        {...(customH1 ? { customH1 } : {})}
        {...(customParagraph ? { customParagraph } : {})}
      />
    </>
  )
}
