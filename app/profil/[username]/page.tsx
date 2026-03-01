import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import type { ListingCardListing } from '@/components/listings/ListingCard'
import ListingCard from '@/components/listings/ListingCard'
import {
  MapPin, Calendar, MessageCircle, Phone, Globe,
  Clock, Building2, User, ExternalLink,
} from 'lucide-react'

export const revalidate = 0

// ─── Tipovi ────────────────────────────────────────────────────────────────────

type Profile = {
  id: string
  display_name: string
  avatar_url: string | null
  is_company: boolean
  created_at: string
  city: { name: string } | null
}

type CompanyProfile = {
  company_name: string
  pib: string | null
  logo_url: string | null
  phone_1: string | null
  phone_2: string | null
  address: string | null
  working_hours: string | null
  website: string | null
  description: string | null
  city: { name: string } | null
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

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('sr-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function toCard(r: unknown): ListingCardListing {
  const row = r as RawCard
  const img = row.listing_images?.find((i) => i.is_primary) ?? row.listing_images?.[0] ?? null
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    price: row.price,
    price_currency: row.price_currency,
    price_on_request: row.price_on_request,
    condition: row.condition ?? 'polovno',
    promoted_until: row.promoted_until,
    promotion_type: row.promotion_type,
    created_at: row.created_at,
    category: row.category ?? { name: '', slug: '' },
    city: row.city ?? { name: '' },
    primary_image: img ? { url: img.url } : null,
  }
}

// ─── generateMetadata ─────────────────────────────────────────────────────────

export async function generateMetadata(
  { params }: { params: { username: string } }
): Promise<Metadata> {
  const supabase = createClient()

  const { data } = await supabase
    .from('profiles')
    .select('display_name, is_company')
    .eq('id', params.username)
    .single()

  if (!data) return { title: 'Profil nije pronađen | motooglasi.rs' }

  const label = data.is_company ? 'Firma' : 'Prodavac'
  return {
    title: `${data.display_name} — ${label} | motooglasi.rs`,
    description: `Pogledaj profile korisnika ${data.display_name} i aktivne oglase na motooglasi.rs`,
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function ProfilPage({
  params,
}: {
  params: { username: string }
}) {
  const supabase = createClient()

  // Auth korisnik (server-side)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Profil
  const { data: profileRaw } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, is_company, created_at, city:cities(name)')
    .eq('id', params.username)
    .single()

  if (!profileRaw) notFound()

  const profile = profileRaw as unknown as Profile

  // Firmeni profil (ako je firma)
  let company: CompanyProfile | null = null
  if (profile.is_company) {
    const { data: cp } = await supabase
      .from('company_profiles')
      .select(
        'company_name, pib, logo_url, phone_1, phone_2, address, working_hours, website, description, city:cities(name)'
      )
      .eq('user_id', profile.id)
      .single()
    company = cp as CompanyProfile | null
  }

  // Aktivni oglasi korisnika
  const { data: listingsRaw } = await supabase
    .from('listings')
    .select(
      `id, title, slug, price, price_currency, price_on_request,
       condition, promoted_until, promotion_type, created_at,
       category:categories(name, slug),
       city:cities(name),
       listing_images(url, is_primary)`
    )
    .eq('user_id', profile.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  const listings: ListingCardListing[] = (listingsRaw ?? []).map(toCard)

  const isOwnProfile = user?.id === profile.id

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {profile.is_company && company ? (
        <CompanyHeader company={company} profile={profile} />
      ) : (
        <UserHeader
          profile={profile}
          isOwnProfile={isOwnProfile}
          isLoggedIn={!!user}
        />
      )}

      {/* ── Lista oglasa ── */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-dark mb-4">
          {profile.is_company ? 'Svi aktivni oglasi' : 'Aktivni oglasi'}
          <span className="text-gray-400 font-normal ml-1.5">({listings.length})</span>
        </h2>

        {listings.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {listings.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-sm py-12 text-center">
            Ovaj korisnik nema aktivnih oglasa.
          </p>
        )}
      </section>
    </main>
  )
}

// ─── UserHeader ───────────────────────────────────────────────────────────────

function UserHeader({
  profile,
  isOwnProfile,
  isLoggedIn,
}: {
  profile: Profile
  isOwnProfile: boolean
  isLoggedIn: boolean
}) {
  const msgHref = isLoggedIn ? '/poruke' : '/prijava'

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col sm:flex-row items-start gap-5">
      {/* Avatar */}
      {profile.avatar_url ? (
        <div className="relative w-20 h-20 rounded-full overflow-hidden flex-shrink-0 border border-gray-200">
          <Image
            src={profile.avatar_url}
            alt={profile.display_name}
            fill
            className="object-cover"
            sizes="80px"
          />
        </div>
      ) : (
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
          <User size={36} className="text-primary" />
        </div>
      )}

      {/* Podaci */}
      <div className="flex-1 min-w-0">
        <h1 className="text-xl font-bold text-dark leading-tight mb-1">
          {profile.display_name}
        </h1>
        <span className="inline-block text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-md mb-3">
          Fizičko lice
        </span>

        <div className="flex flex-wrap gap-4 text-sm text-gray-600">
          {profile.city && (
            <span className="flex items-center gap-1.5">
              <MapPin size={14} className="text-gray-400 flex-shrink-0" />
              {profile.city.name}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <Calendar size={14} className="text-gray-400 flex-shrink-0" />
            Član od {formatDate(profile.created_at)}
          </span>
        </div>
      </div>

      {/* Dugme */}
      {!isOwnProfile && (
        <Link
          href={msgHref}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-lg transition-colors flex-shrink-0"
        >
          <MessageCircle size={16} />
          Pošalji poruku
        </Link>
      )}
    </div>
  )
}

// ─── CompanyHeader ────────────────────────────────────────────────────────────

function CompanyHeader({
  company,
  profile,
}: {
  company: CompanyProfile
  profile: Profile
}) {
  const displayCity = company.city?.name ?? profile.city?.name

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      {/* Zaglavlje firme */}
      <div className="p-6 flex flex-col sm:flex-row items-start gap-5 border-b border-gray-100">
        {/* Logo */}
        {company.logo_url ? (
          <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-gray-200 flex-shrink-0">
            <Image
              src={company.logo_url}
              alt={company.company_name}
              fill
              className="object-contain p-1.5"
              sizes="80px"
            />
          </div>
        ) : (
          <div className="w-20 h-20 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
            <Building2 size={36} className="text-gray-400" />
          </div>
        )}

        {/* Naziv + PIB */}
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-dark leading-tight mb-1">
            {company.company_name}
          </h1>
          <span className="inline-block text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-md mb-3">
            Firma
          </span>
          {company.pib && (
            <p className="text-sm text-gray-500">
              PIB: <span className="font-medium text-dark">{company.pib}</span>
            </p>
          )}
        </div>
      </div>

      {/* Kontakt podaci */}
      <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 border-b border-gray-100">
        {company.phone_1 && (
          <div className="flex items-center gap-2.5 text-sm text-gray-700">
            <Phone size={15} className="text-gray-400 flex-shrink-0" />
            <a
              href={`tel:${company.phone_1}`}
              className="hover:text-primary transition-colors"
            >
              {company.phone_1}
            </a>
          </div>
        )}
        {company.phone_2 && (
          <div className="flex items-center gap-2.5 text-sm text-gray-700">
            <Phone size={15} className="text-gray-400 flex-shrink-0" />
            <a
              href={`tel:${company.phone_2}`}
              className="hover:text-primary transition-colors"
            >
              {company.phone_2}
            </a>
          </div>
        )}
        {(company.address || displayCity) && (
          <div className="flex items-center gap-2.5 text-sm text-gray-700">
            <MapPin size={15} className="text-gray-400 flex-shrink-0" />
            <span>
              {[company.address, displayCity].filter(Boolean).join(', ')}
            </span>
          </div>
        )}
        {company.working_hours && (
          <div className="flex items-center gap-2.5 text-sm text-gray-700">
            <Clock size={15} className="text-gray-400 flex-shrink-0" />
            <span>{company.working_hours}</span>
          </div>
        )}
        {company.website && (
          <div className="flex items-center gap-2.5 text-sm text-gray-700 sm:col-span-2">
            <Globe size={15} className="text-gray-400 flex-shrink-0" />
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors flex items-center gap-1 truncate"
            >
              {company.website.replace(/^https?:\/\//, '')}
              <ExternalLink size={12} className="flex-shrink-0" />
            </a>
          </div>
        )}
      </div>

      {/* Opis firme */}
      {company.description && (
        <div className="p-6">
          <h2 className="text-sm font-semibold text-dark mb-2">O firmi</h2>
          <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
            {company.description}
          </p>
        </div>
      )}
    </div>
  )
}
