import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import type { ListingCardListing } from '@/components/listings/ListingCard'
import ListingCard from '@/components/listings/ListingCard'
import {
  MapPin, Phone, Globe, Clock, Building2, ExternalLink, BadgeCheck,
} from 'lucide-react'

export const revalidate = 0

// ─── Tipovi ────────────────────────────────────────────────────────────────────

type CompanyProfile = {
  id: number
  user_id: string
  company_name: string
  slug: string
  pib: string | null
  logo_url: string | null
  phone_1: string | null
  phone_2: string | null
  address: string | null
  working_hours: string | null
  website: string | null
  description: string | null
  is_verified: boolean
  city: { name: string } | null
  profile: {
    display_name: string
    created_at: string
    city: { name: string } | null
  } | null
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
  { params }: { params: { slug: string } }
): Promise<Metadata> {
  const supabase = createClient()

  const { data } = await supabase
    .from('company_profiles')
    .select('company_name, description')
    .eq('slug', params.slug)
    .single()

  if (!data) return { title: 'Firma nije pronađena | motooglasi.rs' }

  return {
    title: `${data.company_name} — Firma | motooglasi.rs`,
    description: data.description
      ? data.description.substring(0, 160)
      : `Pogledaj profile firme ${data.company_name} i aktivne oglase na motooglasi.rs`,
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function FirmaPage({
  params,
}: {
  params: { slug: string }
}) {
  const supabase = createClient()

  // Firmeni profil po slug-u
  const { data: companyRaw } = await supabase
    .from('company_profiles')
    .select(
      `id, user_id, company_name, slug, pib, logo_url, phone_1, phone_2,
       address, working_hours, website, description, is_verified,
       city:cities(name),
       profile:profiles!user_id(display_name, created_at, city:cities(name))`
    )
    .eq('slug', params.slug)
    .single()

  if (!companyRaw) notFound()

  const company = companyRaw as unknown as CompanyProfile

  // Aktivni oglasi firme
  const { data: listingsRaw } = await supabase
    .from('listings')
    .select(
      `id, title, slug, price, price_currency, price_on_request,
       condition, promoted_until, promotion_type, created_at,
       category:categories(name, slug),
       city:cities(name),
       listing_images(url, is_primary)`
    )
    .eq('user_id', company.user_id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  const listings: ListingCardListing[] = (listingsRaw ?? []).map(toCard)

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <CompanyHeader company={company} />

      {/* ── Lista oglasa ── */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-dark mb-4">
          Svi aktivni oglasi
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
            Ova firma nema aktivnih oglasa.
          </p>
        )}
      </section>
    </main>
  )
}

// ─── CompanyHeader ────────────────────────────────────────────────────────────

function CompanyHeader({ company }: { company: CompanyProfile }) {
  const displayCity = company.city?.name ?? company.profile?.city?.name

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
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-bold text-dark leading-tight">
              {company.company_name}
            </h1>
            {company.is_verified && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                <BadgeCheck size={13} className="text-green-600" />
                Verifikovan profil
              </span>
            )}
          </div>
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
