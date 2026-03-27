import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import type { ListingCardListing } from '@/components/listings/ListingCard'
import ListingCard from '@/components/listings/ListingCard'
import ImageGallery from '@/components/listings/ImageGallery'
import ReportModal from '@/components/listings/ReportModal'
import OwnerActions from '@/components/listings/OwnerActions'
import ViewsTracker from '@/components/listings/ViewsTracker'
import {
  MapPin,
  Calendar,
  Eye,
  ChevronRight,
  MessageCircle,
  Phone,
  Globe,
  Clock,
  Building2,
  User,
  BadgeCheck,
} from 'lucide-react'
import { startConversation } from '@/app/oglas/actions'
import BannerSlot from '@/components/banners/BannerSlot'

export const revalidate = 0

// ─── Tipovi ────────────────────────────────────────────────────────────────────

type ListingImage = { url: string; order: number; is_primary: boolean }

type ListingFull = {
  id: number
  title: string
  slug: string
  description: string | null
  price: number | null
  price_currency: 'EUR' | 'RSD'
  price_on_request: boolean
  condition: 'novo' | 'polovno_garancija' | 'polovno' | null
  status: string
  expires_at: string | null
  views_count: number
  attributes: Record<string, unknown>
  quad_type: string | null
  ev_subcategory: string | null
  youtube_url: string | null
  promoted_until: string | null
  promotion_type: string | null
  created_at: string
  user_id: string
  category_id: number
  brand_id: number | null
  city_id: number | null
  category: { id: number; name: string; slug: string }
  brand: { name: string; slug: string } | null
  city: { name: string; slug: string } | null
  profile: {
    id: string
    display_name: string
    avatar_url: string | null
    is_company: boolean
    phone: string | null
  } | null
  listing_images: ListingImage[]
}

type CompanyProfile = {
  company_name: string
  slug: string | null
  logo_url: string | null
  phone_1: string | null
  phone_2: string | null
  working_hours: string | null
  website: string | null
  is_verified: boolean | null
}

type RawCard = {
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
  city: { name: string; slug: string } | null
  listing_images: { url: string; is_primary: boolean }[]
}

// ─── Konstante ────────────────────────────────────────────────────────────────

const CONDITION_LABELS = {
  novo: 'Novo',
  polovno_garancija: 'Polovno sa garancijom',
  polovno: 'Polovno',
} as const

const CONDITION_BADGE = {
  novo: 'bg-white border border-green-500 text-green-600',
  polovno_garancija: 'bg-white border border-yellow-500 text-yellow-600',
  polovno: 'bg-white border border-gray-300 text-gray-500',
} as const

const STATUS_LABELS: Record<string, string> = {
  sold: 'Prodato',
  inactive: 'Neaktivno',
  pending: 'Na čekanju',
  rejected: 'Odbijeno',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPrice(price: number | null, currency: 'EUR' | 'RSD'): string {
  if (price === null) return ''
  return new Intl.NumberFormat('sr-RS', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price)
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('sr-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// ─── JSON-LD condition map ─────────────────────────────────────────────────────

const CONDITION_SCHEMA: Record<string, string> = {
  novo: 'https://schema.org/NewCondition',
  polovno_garancija: 'https://schema.org/UsedCondition',
  polovno: 'https://schema.org/UsedCondition',
}

// ─── Attributes renderer ──────────────────────────────────────────────────────

type AttrRow = { label: string; value: string }

function getAttributeRows(
  categorySlug: string,
  attrs: Record<string, unknown>
): AttrRow[] {
  const rows: AttrRow[] = []

  const add = (label: string, value: unknown) => {
    if (value === null || value === undefined || value === '') return
    if (typeof value === 'boolean') {
      if (value) rows.push({ label, value: 'Da' })
    } else if (Array.isArray(value)) {
      if (value.length > 0) rows.push({ label, value: value.join(', ') })
    } else {
      rows.push({ label, value: String(value) })
    }
  }

  switch (categorySlug) {
    case 'motocikli':
      add('Marka', attrs.brand)
      add('Model', attrs.model)
      add('Godište', attrs.year)
      add('Tip', attrs.motorcycle_type)
      add('Snaga', attrs.power_kw != null ? `${attrs.power_kw} kW` : null)
      add('Kubikaža', attrs.engine_cc != null ? `${attrs.engine_cc} cc` : null)
      add(
        'Kilometraža',
        attrs.mileage != null
          ? `${Number(attrs.mileage).toLocaleString('sr-RS')} km`
          : null
      )
      add('Menjač', attrs.transmission)
      add('Boja', attrs.color)
      add('Registracija do', attrs.registration_until)
      add('Nije registrovan', attrs.not_registered)
      add('Dodatna oprema', attrs.extra_equipment)
      break

    case 'elektricna-vozila':
      add('Marka', attrs.brand)
      add('Model', attrs.model)
      add('Godište', attrs.year)
      add('Baterija', attrs.battery_kwh != null ? `${attrs.battery_kwh} kWh` : null)
      add('Domet', attrs.range_km != null ? `${attrs.range_km} km` : null)
      add('Vreme punjenja', attrs.charging_time)
      add('Tip punjača', attrs.charger_type)
      add('Max brzina', attrs.max_speed_kmh != null ? `${attrs.max_speed_kmh} km/h` : null)
      add('Snaga', attrs.power_kw != null ? `${attrs.power_kw} kW` : null)
      add('Garancija baterije', attrs.battery_warranty)
      add('Ciklusi punjenja', attrs.charge_cycles)
      break

    case 'kvadovi': {
      const isElektricni = attrs._quad_type === 'elektricni'
      add('Tip kvadova', attrs._quad_type)
      add('Marka', attrs.brand)
      add('Model', attrs.model)
      add('Godište', attrs.year)
      add('Kubikaža', attrs.engine_cc != null ? `${attrs.engine_cc} cc` : null)
      add('Snaga', attrs.power_kw != null ? `${attrs.power_kw} kW` : null)
      add('Pogon', attrs.drive)
      add('Boja', attrs.color)
      if (attrs.not_registered) {
        add('Registracija', 'Nije registrovan')
      } else {
        add('Registracija do', attrs.registration_until)
      }
      if (isElektricni) {
        add('Kapacitet baterije', attrs.battery_kwh != null ? `${attrs.battery_kwh} kWh` : null)
        add('Domet', attrs.range_km != null ? `${attrs.range_km} km` : null)
        add('Vreme punjenja', attrs.charging_time)
        add('Tip punjača', attrs.charger_type)
      }
      break
    }

    case 'skuteri':
      add('Marka', attrs.brand)
      add('Model', attrs.model)
      add('Godište', attrs.year)
      add('Tip skutera', attrs.scooter_type)
      add('Snaga', attrs.power_kw != null ? `${attrs.power_kw} kW` : null)
      add('Kubikaža', attrs.engine_cc != null ? `${attrs.engine_cc} cc` : null)
      add(
        'Kilometraža',
        attrs.mileage != null
          ? `${Number(attrs.mileage).toLocaleString('sr-RS')} km`
          : null
      )
      add('Menjač', attrs.transmission)
      add('Boja', attrs.color)
      if (attrs.not_registered) {
        add('Registracija', 'Nije registrovan')
      } else {
        add('Registracija do', attrs.registration_until)
      }
      add('Dodatna oprema', attrs.extra_equipment)
      break

    case 'kacige':
      add('Marka', attrs.brand)
      add('Model', attrs.model)
      add('Tip kacige', attrs.helmet_type)
      add('Veličina', attrs.size)
      break

    case 'odeca':
      add('Tip', attrs.clothing_type)
      add('Marka', attrs.brand)
      add('Veličina', attrs.size)
      add('Pol', attrs.gender)
      add('Materijal', attrs.material)
      break

    case 'obuca':
      add('Tip', attrs.boot_type)
      add('Marka', attrs.brand)
      add('Veličina (EU)', attrs.size_eu)
      add('Pol', attrs.gender)
      break

    case 'gume':
      add('Marka', attrs.brand)
      add(
        'Dimenzija',
        attrs.width != null && attrs.aspect_ratio != null && attrs.rim_size != null
          ? `${attrs.width}/${attrs.aspect_ratio} R${attrs.rim_size}`
          : null
      )
      add('Pozicija', attrs.position)
      break

    case 'delovi':
      add('Kompatibilno sa', attrs.compatible_brand)
      break

    case 'oprema':
      add('Tip opreme', attrs.equipment_type)
      break
  }

  return rows
}

// ─── generateMetadata ─────────────────────────────────────────────────────────

const INACTIVE_STATUSES = new Set(['expired', 'sold', 'inactive'])

export async function generateMetadata({
  params,
}: {
  params: { slug: string }
}): Promise<Metadata> {
  const supabase = createClient()
  const { data } = await supabase
    .from('listings')
    .select(
      'title, description, price, price_currency, price_on_request, status, expires_at, listing_images(url, is_primary)'
    )
    .eq('slug', params.slug)
    .single()

  if (!data) return { title: 'Oglas nije pronađen | motooglasi.rs' }

  const listing = data as {
    title: string
    description: string | null
    price: number | null
    price_currency: 'EUR' | 'RSD'
    price_on_request: boolean
    status: string
    expires_at: string | null
    listing_images: { url: string; is_primary: boolean }[]
  }

  const isInactive =
    INACTIVE_STATUSES.has(listing.status) ||
    (listing.expires_at && new Date(listing.expires_at) < new Date())

  const priceStr = listing.price_on_request
    ? 'Po dogovoru'
    : formatPrice(listing.price, listing.price_currency)

  const description = listing.description
    ? listing.description.slice(0, 160)
    : `${listing.title} — ${priceStr}`

  const primaryImg =
    listing.listing_images?.find((i) => i.is_primary) ?? listing.listing_images?.[0]

  return {
    title: `${listing.title} — ${priceStr} | motooglasi.rs`,
    description,
    ...(isInactive ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title: `${listing.title} — ${priceStr}`,
      description,
      url: `https://motooglasi.rs/oglas/${params.slug}`,
      type: 'website',
      ...(primaryImg ? { images: [{ url: primaryImg.url }] } : {}),
    },
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function OglasPage({ params }: { params: { slug: string } }) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: raw } = await supabase
    .from('listings')
    .select(`
      id, title, slug, description, price, price_currency, price_on_request,
      condition, status, expires_at, views_count, attributes, quad_type, ev_subcategory,
      youtube_url, promoted_until, promotion_type, created_at, user_id,
      category_id, brand_id, city_id,
      category:categories(id, name, slug),
      brand:brands(name, slug),
      city:cities(name, slug),
      profile:profiles(id, display_name, avatar_url, is_company, phone),
      listing_images(url, order, is_primary)
    `)
    .eq('slug', params.slug)
    .single()

  if (!raw) redirect('/')

  const listing = raw as unknown as ListingFull
  const isExpiredOrGone =
    INACTIVE_STATUSES.has(listing.status) ||
    (listing.expires_at && new Date(listing.expires_at) < new Date())

  const images = [...(listing.listing_images ?? [])].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1
    if (!a.is_primary && b.is_primary) return 1
    return (a.order ?? 0) - (b.order ?? 0)
  })

  let company: CompanyProfile | null = null
  if (!isExpiredOrGone && listing.profile?.is_company) {
    const { data: cp } = await supabase
      .from('company_profiles')
      .select('company_name, slug, logo_url, phone_1, phone_2, working_hours, website, is_verified')
      .eq('user_id', listing.profile.id)
      .single()
    company = cp as CompanyProfile | null
  }

  // ─── Similar listings query ──────────────────────────────────────────────────
  const similarLimit = isExpiredOrGone ? 8 : 4

  let similarQuery = supabase
    .from('listings')
    .select(`
      id, title, slug, price, price_currency, price_on_request,
      condition, promoted_until, promotion_type, created_at,
      category:categories(name, slug),
      city:cities(name),
      listing_images(url, is_primary)
    `)
    .eq('status', 'active')
    .eq('category_id', listing.category.id)
    .neq('id', listing.id)

  if (isExpiredOrGone) {
    // Smarter query for expired: same brand, same city
    if (listing.brand_id) {
      similarQuery = similarQuery.eq('brand_id', listing.brand_id)
    }
    if (listing.city_id) {
      similarQuery = similarQuery.eq('city_id', listing.city_id)
    }
  }

  const { data: similarRaw } = await similarQuery
    .order('created_at', { ascending: false })
    .limit(similarLimit)

  const mapToCard = (r: RawCard): ListingCardListing => {
    const img = r.listing_images?.find((i) => i.is_primary) ?? r.listing_images?.[0] ?? null
    return {
      id: r.id,
      title: r.title,
      slug: r.slug,
      price: r.price,
      price_currency: r.price_currency,
      price_on_request: r.price_on_request,
      condition: r.condition ?? 'polovno',
      promoted_until: r.promoted_until,
      promotion_type: r.promotion_type,
      created_at: r.created_at,
      category: r.category ?? { name: '', slug: '' },
      city: r.city ?? { name: '' },
      primary_image: img ? { url: img.url } : null,
    }
  }

  let similar: ListingCardListing[] = ((similarRaw ?? []) as unknown as RawCard[]).map(mapToCard)

  // If too few results for expired listing, fetch more without brand/city filter
  if (isExpiredOrGone && similar.length < 4) {
    const existingIds = [listing.id, ...similar.map((s) => s.id)]
    const { data: moreRaw } = await supabase
      .from('listings')
      .select(`
        id, title, slug, price, price_currency, price_on_request,
        condition, promoted_until, promotion_type, created_at,
        category:categories(name, slug),
        city:cities(name),
        listing_images(url, is_primary)
      `)
      .eq('status', 'active')
      .eq('category_id', listing.category.id)
      .not('id', 'in', `(${existingIds.join(',')})`)
      .order('created_at', { ascending: false })
      .limit(similarLimit - similar.length)

    similar = [
      ...similar,
      ...((moreRaw ?? []) as unknown as RawCard[]).map(mapToCard),
    ]
  }

  const isOwner = user?.id === listing.user_id

  let existingConvId: number | null = null
  if (user && !isOwner) {
    const { data: conv } = await supabase
      .from('conversations')
      .select('id')
      .eq('listing_id', listing.id)
      .eq('buyer_id', user.id)
      .single()
    existingConvId = conv?.id ?? null
  }

  const condition = (listing.condition ?? 'polovno') as keyof typeof CONDITION_LABELS
  const isSold = listing.status === 'sold'
  const isPromoted =
    listing.promoted_until && new Date(listing.promoted_until) > new Date()

  const attrRows = getAttributeRows(
    listing.category.slug,
    { ...(listing.attributes ?? {}), _quad_type: listing.quad_type }
  )

  const conditionSchema = CONDITION_SCHEMA[listing.condition ?? 'polovno']

  const sellerName = listing.profile?.is_company
    ? company?.company_name
    : listing.profile?.display_name

  const offer: Record<string, unknown> = {
    '@type': 'Offer',
    availability: isSold
      ? 'https://schema.org/SoldOut'
      : 'https://schema.org/InStock',
    url: `https://motooglasi.rs/oglas/${listing.slug}`,
    itemCondition: conditionSchema,
  }
  if (!listing.price_on_request) {
    offer.price = listing.price
    offer.priceCurrency = listing.price_currency ?? 'EUR'
  }
  if (listing.expires_at) {
    offer.priceValidUntil = listing.expires_at
  }
  if (sellerName) {
    offer.seller = {
      '@type': listing.profile?.is_company ? 'Organization' : 'Person',
      name: sellerName,
    }
  }

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: listing.title,
    description: listing.description ?? '',
    image: listing.listing_images?.map((img) => img.url) ?? [],
    brand: {
      '@type': 'Brand',
      name: (listing.attributes?.brand as string) ?? '',
    },
    offers: offer,
  }

  const categoryHref = `/${listing.category.slug}`
  const brandHref =
    listing.brand ? `/${listing.category.slug}/${listing.brand.slug}` : null

  // ─── Expired / sold / inactive → banner + similar listings ─────────────────
  if (isExpiredOrGone) {
    // Construct archive URL with filters
    const year = listing.attributes?.year ? Number(listing.attributes.year) : null
    const archiveBase = listing.brand
      ? `/${listing.category.slug}/${listing.brand.slug}`
      : `/${listing.category.slug}`
    const archiveParams = new URLSearchParams()
    if (year) {
      archiveParams.set('year_from', String(year - 2))
      archiveParams.set('year_to', String(year + 2))
    }
    if (listing.city?.slug) {
      archiveParams.set('city', listing.city.slug)
    }
    const archiveQuery = archiveParams.toString()
    const archiveHref = archiveQuery ? `${archiveBase}?${archiveQuery}` : archiveBase

    return (
      <main className="max-w-[1280px] mx-auto px-6 py-8">
        {/* Notification banner */}
        <div className="bg-[#FFF8F0] border border-[#F5D0A9] rounded-xl px-6 py-5 mb-8">
          <p className="text-[#8B6914] text-base font-medium text-center">
            Ovaj oglas je istekao ili je uklonjen.
          </p>
        </div>

        {/* Primary CTA — link to filtered archive */}
        <div className="text-center mb-10">
          <Link
            href={archiveHref}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#E86517] text-white rounded-lg text-sm font-semibold hover:bg-[#C4530E] transition-colors"
          >
            Pogledaj slične oglase
            <ChevronRight size={16} />
          </Link>
        </div>

        {/* Similar listings preview */}
        {similar.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold text-[#1A1A1A] mb-6">
              Možda te interesuje
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {similar.slice(0, 4).map((s) => (
                <ListingCard key={s.id} listing={s} />
              ))}
            </div>
          </section>
        )}

        {similar.length === 0 && (
          <div className="text-center py-12">
            <p className="text-[#717171] mb-4">Trenutno nema sličnih oglasa.</p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#E86517] hover:underline"
            >
              Vrati se na početnu stranicu
              <ChevronRight size={16} />
            </Link>
          </div>
        )}
      </main>
    )
  }

  // ─── Message button helper ──────────────────────────────────────────────────
  const msgBtnClass =
    'flex items-center justify-center gap-2 w-full px-4 py-3 bg-[#E86517] text-white rounded-lg text-sm font-semibold hover:bg-[#C4530E] transition-colors'

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ViewsTracker listingId={listing.id} />

      <main className="max-w-[1280px] mx-auto px-6 py-8">
        {/* ── Breadcrumb ── */}
        <nav className="flex items-center gap-1.5 text-sm text-[#717171] mb-6 flex-wrap">
          <Link href="/" className="hover:text-[#1A1A1A] transition-colors">
            Početna
          </Link>
          <ChevronRight size={14} />
          <Link href={categoryHref} className="hover:text-[#1A1A1A] transition-colors">
            {listing.category.name}
          </Link>
          {listing.brand && brandHref && (
            <>
              <ChevronRight size={14} />
              <Link href={brandHref} className="hover:text-[#1A1A1A] transition-colors">
                {listing.brand.name}
              </Link>
            </>
          )}
          <ChevronRight size={14} />
          <span className="text-[#1A1A1A] line-clamp-1 max-w-[200px]">{listing.title}</span>
        </nav>

        {/* ── Title row (mobile: above gallery) ── */}
        <h1 className="text-2xl font-semibold text-[#1A1A1A] leading-snug mb-4 lg:hidden">
          {listing.title}
        </h1>

        {/* ── Main grid: 60% gallery + 40% info panel ── */}
        <div className="flex flex-col lg:flex-row gap-8">
          {/* ════ Left — Gallery + details (60%) ════ */}
          <div className="lg:w-[60%] space-y-8">
            <ImageGallery images={images} title={listing.title} youtubeUrl={listing.youtube_url} />

            {/* Title — desktop only (below gallery) */}
            <div className="hidden lg:block">
              <h1 className="text-2xl font-semibold text-[#1A1A1A] leading-snug">
                {listing.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-[#717171]">
                {listing.city && (
                  <span className="flex items-center gap-1">
                    <MapPin size={14} />
                    {listing.city.name}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar size={14} />
                  {formatDate(listing.created_at)}
                </span>
                <span className="flex items-center gap-1">
                  <Eye size={14} />
                  {listing.views_count} pregleda
                </span>
              </div>
            </div>

            {/* Meta — mobile only */}
            <div className="lg:hidden flex flex-wrap items-center gap-3 text-sm text-[#717171] -mt-4">
              {listing.city && (
                <span className="flex items-center gap-1">
                  <MapPin size={14} />
                  {listing.city.name}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar size={14} />
                {formatDate(listing.created_at)}
              </span>
              <span className="flex items-center gap-1">
                <Eye size={14} />
                {listing.views_count} pregleda
              </span>
            </div>

            {/* ── Detalji oglasa ── */}
            {attrRows.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold text-[#1A1A1A] mb-4">Detalji</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
                  {attrRows.map(({ label, value }) => (
                    <div
                      key={label}
                      className="flex items-baseline justify-between py-3 border-b border-[#EBEBEB]"
                    >
                      <span className="text-sm text-[#717171]">{label}</span>
                      <span className="text-sm font-medium text-[#1A1A1A]">{value}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ── Opis ── */}
            {listing.description && (
              <section>
                <h2 className="text-lg font-semibold text-[#1A1A1A] mb-4">Opis</h2>
                <p className="text-[15px] text-[#1A1A1A] leading-[1.6] whitespace-pre-line">
                  {listing.description}
                </p>
              </section>
            )}

            {/* Prijavi oglas */}
            {!isOwner && (
              <div className="flex justify-end pt-2">
                <ReportModal listingId={listing.id} />
              </div>
            )}
          </div>

          {/* ════ Right — Info panel (40%, sticky) ════ */}
          <div className="lg:w-[40%]">
            <div className="lg:sticky lg:top-24 space-y-0">
              <div className="bg-white rounded-xl border border-[#EBEBEB] p-6">
                {/* Price */}
                <div className="mb-4">
                  {listing.price_on_request ? (
                    <p className="text-[28px] font-bold text-[#E86517]">Po dogovoru</p>
                  ) : (
                    <p className="text-[28px] font-bold text-[#1A1A1A]">
                      {formatPrice(listing.price, listing.price_currency)}
                    </p>
                  )}
                </div>

                {/* Condition + status badges */}
                <div className="flex flex-wrap items-center gap-2 mb-5">
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${CONDITION_BADGE[condition]}`}
                  >
                    {CONDITION_LABELS[condition]}
                  </span>
                  {isPromoted && (
                    <span className="bg-[#E86517] text-white text-xs font-semibold px-2.5 py-1 rounded-full">
                      Istaknuto
                    </span>
                  )}
                  {listing.status !== 'active' && STATUS_LABELS[listing.status] && (
                    <span className="bg-red-100 text-red-600 text-xs font-semibold px-2.5 py-1 rounded-full">
                      {STATUS_LABELS[listing.status]}
                    </span>
                  )}
                </div>

                {/* Send message button */}
                {!isOwner && (
                  <div className="mb-5">
                    {user ? (
                      existingConvId !== null ? (
                        <Link href={`/poruke?conv=${existingConvId}`} className={msgBtnClass}>
                          <MessageCircle size={18} />
                          Pošalji poruku
                        </Link>
                      ) : (
                        <form
                          action={startConversation.bind(
                            null,
                            listing.id,
                            listing.user_id,
                            listing.slug
                          )}
                        >
                          <button type="submit" className={msgBtnClass}>
                            <MessageCircle size={18} />
                            Pošalji poruku
                          </button>
                        </form>
                      )
                    ) : (
                      <Link
                        href={`/prijava?callbackUrl=/oglas/${listing.slug}`}
                        className={msgBtnClass}
                      >
                        <MessageCircle size={18} />
                        Pošalji poruku
                      </Link>
                    )}
                  </div>
                )}

                {/* ── Separator ── */}
                <div className="border-t border-[#EBEBEB] pt-5">
                  {/* Seller info */}
                  {listing.profile?.is_company && company ? (
                    <>
                      <div className="flex items-center gap-3 mb-4">
                        {company.logo_url ? (
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-[#EBEBEB] flex-shrink-0">
                            <Image
                              src={company.logo_url}
                              alt={company.company_name}
                              fill
                              className="object-contain p-1"
                              sizes="48px"
                            />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-[#F7F7F7] flex items-center justify-center flex-shrink-0">
                            <Building2 size={22} className="text-[#717171]" />
                          </div>
                        )}
                        <div>
                          <Link
                            href={company.slug ? `/firma/${company.slug}` : `/profil/${listing.profile?.id ?? ''}`}
                            className="font-semibold text-[#1A1A1A] hover:text-[#E86517] transition-colors leading-snug block"
                          >
                            {company.company_name}
                          </Link>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] bg-[#F7F7F7] text-[#717171] px-2 py-0.5 rounded-full leading-none inline-flex items-center h-[22px]">
                              Firma
                            </span>
                            {company.is_verified && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full leading-none h-[22px]">
                                <BadgeCheck size={12} className="text-green-600" />
                                Verifikovan profil
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {company.working_hours && (
                        <div className="flex items-center gap-2 text-sm text-[#717171] mb-2">
                          <Clock size={14} className="flex-shrink-0" />
                          {company.working_hours}
                        </div>
                      )}
                      {company.phone_1 && (
                        <div className="flex items-center gap-2 text-sm text-[#717171] mb-2">
                          <Phone size={14} className="flex-shrink-0" />
                          <a href={`tel:${company.phone_1}`} className="hover:text-[#E86517] transition-colors">
                            {company.phone_1}
                          </a>
                        </div>
                      )}
                      {company.phone_2 && (
                        <div className="flex items-center gap-2 text-sm text-[#717171] mb-2">
                          <Phone size={14} className="flex-shrink-0" />
                          <a href={`tel:${company.phone_2}`} className="hover:text-[#E86517] transition-colors">
                            {company.phone_2}
                          </a>
                        </div>
                      )}
                      {company.website && (
                        <div className="flex items-center gap-2 text-sm text-[#717171] mb-2">
                          <Globe size={14} className="flex-shrink-0" />
                          <a
                            href={company.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[#E86517] transition-colors truncate"
                          >
                            {company.website.replace(/^https?:\/\//, '')}
                          </a>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 mb-4">
                        {listing.profile?.avatar_url ? (
                          <div className="relative w-11 h-11 rounded-full overflow-hidden flex-shrink-0">
                            <Image
                              src={listing.profile.avatar_url}
                              alt={listing.profile.display_name}
                              fill
                              className="object-cover"
                              sizes="44px"
                            />
                          </div>
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-[#FFF5F0] flex items-center justify-center flex-shrink-0">
                            <User size={20} className="text-[#E86517]" />
                          </div>
                        )}
                        <div>
                          <Link
                            href={`/profil/${listing.profile?.id ?? ''}`}
                            className="font-semibold text-[#1A1A1A] hover:text-[#E86517] transition-colors leading-snug block"
                          >
                            {listing.profile?.display_name ?? 'Korisnik'}
                          </Link>
                          <span className="text-xs text-[#717171]">Fizičko lice</span>
                        </div>
                      </div>

                      {listing.profile?.phone && (
                        <div className="flex items-center gap-2 text-sm text-[#717171] mb-2">
                          <Phone size={14} className="flex-shrink-0" />
                          <a
                            href={`tel:${listing.profile.phone}`}
                            className="hover:text-[#E86517] transition-colors"
                          >
                            {listing.profile.phone}
                          </a>
                        </div>
                      )}
                    </>
                  )}

                  {/* Profile link */}
                  {listing.profile && !isOwner && (
                    <Link
                      href={
                        listing.profile.is_company && company?.slug
                          ? `/firma/${company.slug}`
                          : `/profil/${listing.profile.id}`
                      }
                      className="block text-center text-sm text-[#717171] hover:text-[#E86517] transition-colors mt-3"
                    >
                      Pogledaj sve oglase prodavca
                    </Link>
                  )}
                </div>

                {/* Owner actions */}
                {isOwner && (
                  <OwnerActions listingId={listing.id} isSold={isSold} />
                )}
              </div>

              <div className="mt-4">
                <BannerSlot position="listing_sidebar" />
              </div>
            </div>
          </div>
        </div>

        {/* ── Slični oglasi ── */}
        {similar.length > 0 && (
          <section className="mt-12 pt-8 border-t border-[#EBEBEB]">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-[#1A1A1A]">Slični oglasi</h2>
              <Link
                href={categoryHref}
                className="text-sm text-[#E86517] hover:underline"
              >
                Vidi sve
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {similar.map((s) => (
                <ListingCard key={s.id} listing={s} />
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  )
}
