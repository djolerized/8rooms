import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import type { ListingCardListing } from '@/components/listings/ListingCard'
import ListingCard from '@/components/listings/ListingCard'
import HeroSearch from '@/components/home/HeroSearch'
import LatestListings from '@/components/home/LatestListings'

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

  const [categoriesRes, citiesRes, countRes, featuredRes, latestRes] = await Promise.all([
    supabase.from('categories').select('id, name, slug, icon').order('sort_order'),

    supabase
      .from('cities')
      .select('id, name')
      .eq('is_active', true)
      .order('is_popular', { ascending: false })
      .order('name'),

    supabase
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active'),

    supabase
      .from('listings')
      .select(LISTING_SELECT)
      .eq('status', 'active')
      .eq('promotion_type', 'featured')
      .gt('promoted_until', now)
      .order('promoted_until', { ascending: false })
      .limit(8),

    supabase
      .from('listings')
      .select(LISTING_SELECT)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(8),
  ])

  const categories = categoriesRes.data ?? []
  const cities = citiesRes.data ?? []
  const initialCount = countRes.count ?? 0
  const featured = ((featuredRes.data ?? []) as unknown as RawListing[]).map(toListingCard)
  const latest = ((latestRes.data ?? []) as unknown as RawListing[]).map(toListingCard)

  return (
    <main>
      {/* ── 1. Hero pretraga ── */}
      <HeroSearch
        categories={categories}
        cities={cities}
        initialCount={initialCount}
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 space-y-12">
        {/* ── 2. Istaknuti oglasi (samo ako postoje) ── */}
        {featured.length > 0 && (
          <section>
            <h2 className="text-2xl font-bold text-dark mb-6">Istaknuti oglasi</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {featured.map((listing, i) => (
                <ListingCard key={listing.id} listing={listing} priority={i < 4} />
              ))}
            </div>
          </section>
        )}

        {/* ── 3. Najnoviji oglasi ── */}
        <LatestListings initialListings={latest} priorityCount={featured.length === 0 ? 4 : 0} />
      </div>
    </main>
  )
}
