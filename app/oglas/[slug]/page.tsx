import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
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
} from 'lucide-react'
import { startConversation } from '@/app/oglas/actions'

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
  views_count: number
  attributes: Record<string, unknown>
  ev_subcategory: string | null
  promoted_until: string | null
  promotion_type: string | null
  created_at: string
  user_id: string
  category: { id: number; name: string; slug: string }
  brand: { name: string; slug: string } | null
  city: { name: string } | null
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
  logo_url: string | null
  phone_1: string | null
  phone_2: string | null
  working_hours: string | null
  website: string | null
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
  city: { name: string } | null
  listing_images: { url: string; is_primary: boolean }[]
}

// ─── Konstante ────────────────────────────────────────────────────────────────

const CONDITION_LABELS = {
  novo: 'Novo',
  polovno_garancija: 'Polovno sa garancijom',
  polovno: 'Polovno',
} as const

const CONDITION_STYLES = {
  novo: 'bg-green-100 text-green-700',
  polovno_garancija: 'bg-yellow-100 text-yellow-700',
  polovno: 'bg-gray-100 text-gray-600',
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

export async function generateMetadata({
  params,
}: {
  params: { slug: string }
}): Promise<Metadata> {
  const supabase = createClient()
  const { data } = await supabase
    .from('listings')
    .select(
      'title, description, price, price_currency, price_on_request, listing_images(url, is_primary)'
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
    listing_images: { url: string; is_primary: boolean }[]
  }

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

  // Auth korisnik (server-side)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Dohvati oglas sa svim relacijama
  const { data: raw } = await supabase
    .from('listings')
    .select(`
      id, title, slug, description, price, price_currency, price_on_request,
      condition, status, views_count, attributes, ev_subcategory,
      promoted_until, promotion_type, created_at, user_id,
      category:categories(id, name, slug),
      brand:brands(name, slug),
      city:cities(name),
      profile:profiles(id, display_name, avatar_url, is_company, phone),
      listing_images(url, order, is_primary)
    `)
    .eq('slug', params.slug)
    .single()

  if (!raw) notFound()

  const listing = raw as unknown as ListingFull

  // Sortiraj slike po redosledu (primary first ako nema order)
  const images = [...(listing.listing_images ?? [])].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1
    if (!a.is_primary && b.is_primary) return 1
    return (a.order ?? 0) - (b.order ?? 0)
  })

  // Firmeni profil (samo ako je firma)
  let company: CompanyProfile | null = null
  if (listing.profile?.is_company) {
    const { data: cp } = await supabase
      .from('company_profiles')
      .select('company_name, logo_url, phone_1, phone_2, working_hours, website')
      .eq('user_id', listing.profile.id)
      .single()
    company = cp as CompanyProfile | null
  }

  // Slični oglasi (ista kategorija, isključi trenutni)
  const { data: similarRaw } = await supabase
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
    .order('created_at', { ascending: false })
    .limit(4)

  const similar: ListingCardListing[] = ((similarRaw ?? []) as unknown as RawCard[]).map(
    (r) => {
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
  )

  const isOwner = user?.id === listing.user_id

  // Provjeri da li već postoji razgovor za ovaj oglas i prijavljenog kupca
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
    listing.attributes ?? {}
  )

  // JSON-LD Product schema
  const conditionSchema = CONDITION_SCHEMA[listing.condition ?? 'polovno']
  const primaryImageUrl = images[0]?.url
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: listing.title,
    description: listing.description ?? listing.title,
    ...(primaryImageUrl ? { image: primaryImageUrl } : {}),
    itemCondition: conditionSchema,
    offers: listing.price_on_request
      ? undefined
      : {
          '@type': 'Offer',
          price: listing.price,
          priceCurrency: listing.price_currency,
          itemCondition: conditionSchema,
          availability: isSold
            ? 'https://schema.org/SoldOut'
            : 'https://schema.org/InStock',
          url: `https://motooglasi.rs/oglas/${listing.slug}`,
        },
  }

  const categoryHref = `/${listing.category.slug}`
  const brandHref =
    listing.brand ? `/${listing.category.slug}/${listing.brand.slug}` : null

  return (
    <>
      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Inkrement pregleda (client-side, nevidljiva komponenta) */}
      <ViewsTracker listingId={listing.id} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {/* ── Breadcrumb ── */}
        <nav className="flex items-center gap-1 text-sm text-gray-500 mb-5 flex-wrap">
          <Link href="/" className="hover:text-dark transition-colors">
            Početna
          </Link>
          <ChevronRight size={14} />
          <Link href={categoryHref} className="hover:text-dark transition-colors">
            {listing.category.name}
          </Link>
          {listing.brand && brandHref && (
            <>
              <ChevronRight size={14} />
              <Link href={brandHref} className="hover:text-dark transition-colors">
                {listing.brand.name}
              </Link>
            </>
          )}
          <ChevronRight size={14} />
          <span className="text-dark line-clamp-1 max-w-[200px]">{listing.title}</span>
        </nav>

        {/* ── Glavni grid (galerija + info | sidebar) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ════ Leva / Glavna kolona (2/3) ════ */}
          <div className="lg:col-span-2 space-y-6">
            {/* Galerija */}
            <ImageGallery images={images} title={listing.title} />

            {/* Prijavi oglas (ne vlasnik) */}
            {!isOwner && (
              <div className="flex justify-end">
                <ReportModal listingId={listing.id} />
              </div>
            )}

            {/* Naslov + cena + statusi */}
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {isPromoted && (
                  <span className="bg-primary text-white text-xs font-semibold px-2 py-0.5 rounded-md">
                    Istaknuto
                  </span>
                )}
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded-md ${CONDITION_STYLES[condition]}`}
                >
                  {CONDITION_LABELS[condition]}
                </span>
                {listing.status !== 'active' && STATUS_LABELS[listing.status] && (
                  <span className="bg-red-100 text-red-600 text-xs font-semibold px-2 py-0.5 rounded-md">
                    {STATUS_LABELS[listing.status]}
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-bold text-dark leading-snug mb-3">
                {listing.title}
              </h1>

              <p className="text-3xl font-extrabold text-dark">
                {listing.price_on_request
                  ? 'Po dogovoru'
                  : formatPrice(listing.price, listing.price_currency)}
              </p>

              {/* Grad, datum, pregledi */}
              <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-gray-500">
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

            {/* ── Detalji oglasa ── */}
            {attrRows.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-dark mb-3">Detalji</h2>
                <div className="bg-gray-50 rounded-xl divide-y divide-gray-200 border border-gray-200">
                  {attrRows.map(({ label, value }) => (
                    <div key={label} className="flex items-start px-4 py-3 gap-4">
                      <span className="text-sm text-gray-500 w-36 flex-shrink-0">{label}</span>
                      <span className="text-sm font-medium text-dark">{value}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ── Opis ── */}
            {listing.description && (
              <section>
                <h2 className="text-lg font-bold text-dark mb-3">Opis</h2>
                <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-line bg-gray-50 rounded-xl p-4 border border-gray-200">
                  {listing.description}
                </div>
              </section>
            )}

            {/* ── Slični oglasi ── */}
            {similar.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-dark">Slični oglasi</h2>
                  <Link
                    href={categoryHref}
                    className="text-sm text-primary hover:underline"
                  >
                    Vidi sve →
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {similar.map((s) => (
                    <ListingCard key={s.id} listing={s} />
                  ))}
                </div>
              </section>
            )}

          </div>

          {/* ════ Desna kolona — Sidebar ════ */}
          <div className="space-y-4">
            {/* ── Prodavac kartica ── */}
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              {listing.profile?.is_company && company ? (
                /* Firmeni profil */
                <>
                  <div className="flex items-center gap-3 mb-4">
                    {company.logo_url ? (
                      <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-gray-200 flex-shrink-0">
                        <Image
                          src={company.logo_url}
                          alt={company.company_name}
                          fill
                          className="object-contain p-1"
                          sizes="56px"
                        />
                      </div>
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                        <Building2 size={24} className="text-gray-400" />
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-dark leading-snug">
                        {company.company_name}
                      </p>
                      <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-md">
                        Firma
                      </span>
                    </div>
                  </div>

                  {company.working_hours && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                      <Clock size={14} className="flex-shrink-0 text-gray-400" />
                      {company.working_hours}
                    </div>
                  )}
                  {company.phone_1 && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                      <Phone size={14} className="flex-shrink-0 text-gray-400" />
                      <a href={`tel:${company.phone_1}`} className="hover:text-primary transition-colors">
                        {company.phone_1}
                      </a>
                    </div>
                  )}
                  {company.phone_2 && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                      <Phone size={14} className="flex-shrink-0 text-gray-400" />
                      <a href={`tel:${company.phone_2}`} className="hover:text-primary transition-colors">
                        {company.phone_2}
                      </a>
                    </div>
                  )}
                  {company.website && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                      <Globe size={14} className="flex-shrink-0 text-gray-400" />
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-primary transition-colors truncate"
                      >
                        {company.website.replace(/^https?:\/\//, '')}
                      </a>
                    </div>
                  )}
                </>
              ) : (
                /* Fizičko lice */
                <>
                  <div className="flex items-center gap-3 mb-4">
                    {listing.profile?.avatar_url ? (
                      <div className="relative w-12 h-12 rounded-full overflow-hidden flex-shrink-0">
                        <Image
                          src={listing.profile.avatar_url}
                          alt={listing.profile.display_name}
                          fill
                          className="object-cover"
                          sizes="48px"
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <User size={22} className="text-primary" />
                      </div>
                    )}
                    <div>
                      <Link
                        href={`/profil/${listing.profile?.id ?? ''}`}
                        className="font-semibold text-dark hover:text-primary transition-colors leading-snug block"
                      >
                        {listing.profile?.display_name ?? 'Korisnik'}
                      </Link>
                      <span className="text-xs text-gray-500">Fizičko lice</span>
                    </div>
                  </div>

                  {listing.profile?.phone && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                      <Phone size={14} className="flex-shrink-0 text-gray-400" />
                      <a
                        href={`tel:${listing.profile.phone}`}
                        className="hover:text-primary transition-colors"
                      >
                        {listing.profile.phone}
                      </a>
                    </div>
                  )}
                </>
              )}

              {/* Pošalji poruku (auth required, ne vlasnik) */}
              {!isOwner && (
                user ? (
                  existingConvId !== null ? (
                    /* Razgovor postoji → direktan link */
                    <Link
                      href={`/poruke?conv=${existingConvId}`}
                      className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary-dark transition-colors mt-2"
                    >
                      <MessageCircle size={16} />
                      Pošalji poruku
                    </Link>
                  ) : (
                    /* Razgovor ne postoji → server action ga kreira */
                    <form
                      action={startConversation.bind(
                        null,
                        listing.id,
                        listing.user_id,
                        listing.slug
                      )}
                    >
                      <button
                        type="submit"
                        className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary-dark transition-colors mt-2"
                      >
                        <MessageCircle size={16} />
                        Pošalji poruku
                      </button>
                    </form>
                  )
                ) : (
                  /* Nije ulogovan → redirect na prijavu */
                  <Link
                    href={`/prijava?callbackUrl=/oglas/${listing.slug}`}
                    className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary-dark transition-colors mt-2"
                  >
                    <MessageCircle size={16} />
                    Pošalji poruku
                  </Link>
                )
              )}

              {/* Link na profil prodavca */}
              {listing.profile && !isOwner && (
                <Link
                  href={`/profil/${listing.profile.id}`}
                  className="block text-center text-sm text-gray-500 hover:text-primary transition-colors mt-2"
                >
                  Pogledaj sve oglase prodavca →
                </Link>
              )}
            </div>

            {/* ── Akcije vlasnika ── */}
            {isOwner && (
              <OwnerActions
                listingId={listing.id}
                isSold={isSold}
              />
            )}
          </div>
        </div>
      </main>
    </>
  )
}
