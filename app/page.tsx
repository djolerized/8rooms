import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import type { ListingCardListing } from '@/components/listings/ListingCard'
import HomeClient from '@/components/home/HomeClient'
import BannerSlot from '@/components/banners/BannerSlot'

// ─── SEO ──────────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: 'motooglasi.rs — Oglasi za motocikle, opremu i delove u Srbiji',
  description:
    'Kupi ili prodaj motocikl, kacigu, opremu i delove. Najveći srpski oglasnik za motocikliste.',
  openGraph: {
    title: 'motooglasi.rs — Oglasi za motocikle, opremu i delove u Srbiji',
    description:
      'Kupi ili prodaj motocikl, kacigu, opremu i delove. Najveći srpski oglasnik za motocikliste.',
    url: 'https://motooglasi.rs',
    type: 'website',
    images: [
      {
        url: '/web-app-manifest-512x512.png',
        width: 512,
        height: 512,
        alt: 'motooglasi.rs',
      },
    ],
  },
  twitter: {
    card: 'summary',
    images: ['/web-app-manifest-512x512.png'],
  },
}

// ─── Types ────────────────────────────────────────────────────────────────────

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

// ─── Helpers ──────────────────────────────────────────────────────────────────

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

const LISTING_SELECT = `
  id, title, slug, price, price_currency, price_on_request,
  condition, promoted_until, promotion_type, created_at,
  category:categories(name, slug),
  city:cities(name),
  listing_images(url, is_primary)
`

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  const supabase = createClient()
  const now = new Date().toISOString()

  const [categoriesRes, citiesRes, countRes, promotedRes, nonPromotedRes, heroH1Res] = await Promise.all([
    supabase.from('categories').select('id, name, slug, icon').order('sort_order'),

    supabase
      .from('cities')
      .select('id, name, slug')
      .eq('is_active', true)
      .order('is_popular', { ascending: false })
      .order('name'),

    supabase
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active')
      .or('expires_at.is.null,expires_at.gt.now()'),

    supabase
      .from('listings')
      .select(LISTING_SELECT)
      .eq('status', 'active')
      .or('expires_at.is.null,expires_at.gt.now()')
      .gt('promoted_until', now),

    supabase
      .from('listings')
      .select(LISTING_SELECT)
      .eq('status', 'active')
      .or('expires_at.is.null,expires_at.gt.now()')
      .or(`promoted_until.is.null,promoted_until.lte.${now}`)
      .order('created_at', { ascending: false })
      .limit(8),

    supabase
      .from('global_settings')
      .select('key, value')
      .in('key', ['hero_h1_line1', 'hero_h1_highlight', 'hero_h1_line2', 'homepage_tagline']),
  ])

  const categories = categoriesRes.data ?? []
  const cities = citiesRes.data ?? []
  const initialCount = countRes.count ?? 0
  // Shuffle promoted listings (Fisher-Yates)
  const promotedRaw = (promotedRes.data ?? []) as unknown as RawListing[]
  for (let i = promotedRaw.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [promotedRaw[i], promotedRaw[j]] = [promotedRaw[j], promotedRaw[i]]
  }

  const promoted = promotedRaw.map(toListingCard)
  const nonPromoted = ((nonPromotedRes.data ?? []) as unknown as RawListing[]).map(toListingCard)
  const listings = [...promoted, ...nonPromoted]

  // Build hero H1 from global_settings (falls back to defaults in HeroSearch)
  const heroSettings = heroH1Res.data ?? []
  const heroMap = Object.fromEntries(heroSettings.map((s) => [s.key, s.value]))
  const heroH1 = heroMap.hero_h1_line1 || heroMap.hero_h1_highlight || heroMap.hero_h1_line2
    ? {
        line1: heroMap.hero_h1_line1 || 'Kupi ili prodaj',
        highlight: heroMap.hero_h1_highlight || 'savršen motocikl',
        line2: heroMap.hero_h1_line2 || 'u Srbiji',
      }
    : undefined

  const tagline = heroMap.homepage_tagline || 'Najveći izbor motocikala na jednom mestu'

  return (
    <main>
      <div className="max-w-[1280px] mx-auto px-6 pt-6">
        <BannerSlot position="homepage_top" />
      </div>
      <HomeClient
        categories={categories}
        cities={cities}
        initialCount={initialCount}
        listings={listings}
        initialNonPromotedCount={nonPromoted.length}
        heroH1={heroH1}
        tagline={tagline}
      />
    </main>
  )
}
