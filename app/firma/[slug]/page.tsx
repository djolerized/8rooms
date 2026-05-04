import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import type { ListingCardListing } from '@/components/listings/ListingCard'
import FirmaClient from '@/components/firma/FirmaClient'
import {
  MapPin, Phone, Building2, BadgeCheck, ShoppingBag, Clock, Globe,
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
      `id, user_id, company_name, slug, pib, logo_url,
       phone_1, phone_2, address, working_hours, website, description, is_verified,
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
    .or('expires_at.is.null,expires_at.gt.now()')
    .order('created_at', { ascending: false })

  const listings: ListingCardListing[] = (listingsRaw ?? []).map(toCard)

  // Unique categories & brands from this company's listings (for filter)
  const categoryMap = new Map<string, { name: string; slug: string }>()
  for (const l of listings) {
    if (l.category?.slug) categoryMap.set(l.category.slug, l.category)
  }

  // Extract brand names from listing titles (first word usually matches brand)
  // We'll also fetch brands from DB
  const { data: brandsRaw } = await supabase
    .from('brands')
    .select('name, slug')
    .order('name')

  // Filter brands to only those that appear in listing titles
  const brands = (brandsRaw ?? []).filter((b: { name: string; slug: string }) => {
    return listings.some((l) => l.title.toLowerCase().includes(b.name.toLowerCase()))
  })

  const categories = Array.from(categoryMap.values())
  const displayCity = company.city?.name ?? company.profile?.city?.name

  return (
    <main>
      {/* ── Info bar ── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6">
        <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5 pb-6 border-b border-[#EBEBEB]">
          {/* Logo */}
          <div className="flex-shrink-0">
            {company.logo_url ? (
              <div className="relative w-[100px] h-[100px] rounded-xl overflow-hidden border border-[#EBEBEB] bg-white shadow-sm">
                <Image
                  src={company.logo_url}
                  alt={company.company_name}
                  fill
                  className="object-contain p-2"
                  sizes="100px"
                />
              </div>
            ) : (
              <div className="w-[100px] h-[100px] rounded-xl bg-white border border-[#EBEBEB] shadow-sm flex items-center justify-center">
                <Building2 size={40} className="text-gray-400" />
              </div>
            )}
          </div>

          {/* Company info */}
          <div className="flex-1 min-w-0 pt-2 sm:pt-3">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-[#1A1A1A] leading-tight">
                {company.company_name}
              </h1>
              {company.is_verified && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                  <BadgeCheck size={13} className="text-green-600" />
                  Verifikovan profil
                </span>
              )}
            </div>
            {(company.address || displayCity) && (
              <p className="flex items-center gap-1.5 text-sm text-[#717171] mt-1">
                <MapPin size={14} className="flex-shrink-0" />
                {[company.address, displayCity].filter(Boolean).join(', ')}
              </p>
            )}
          </div>

          {/* Phones + listing count */}
          <div className="flex items-center gap-5 sm:gap-6 flex-wrap sm:pt-3">
            {company.phone_1 && (
              <a
                href={`tel:${company.phone_1}`}
                className="flex items-center gap-2 text-sm text-[#1A1A1A] hover:text-[#E86517] transition-colors"
              >
                <Phone size={15} className="text-[#717171]" />
                {company.phone_1}
              </a>
            )}
            {company.phone_2 && (
              <a
                href={`tel:${company.phone_2}`}
                className="flex items-center gap-2 text-sm text-[#1A1A1A] hover:text-[#E86517] transition-colors"
              >
                <Phone size={15} className="text-[#717171]" />
                {company.phone_2}
              </a>
            )}
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1A1A1A]">
              <ShoppingBag size={15} className="text-[#E86517]" />
              {listings.length} {listings.length === 1 ? 'oglas' : listings.length < 5 ? 'oglasa' : 'oglasa'}
            </div>
          </div>
        </div>
      </div>

      {/* ── Dodatne info ── */}
      {(company.description || company.working_hours || company.website || company.pib) && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6">
          <div className="space-y-3 pb-6 border-b border-[#EBEBEB]">
            {company.description && (
              <p className="text-base text-gray-700 whitespace-pre-line">
                {company.description}
              </p>
            )}
            {company.working_hours && (
              <div className="flex items-start gap-2 text-sm text-gray-700">
                <Clock size={15} className="flex-shrink-0 mt-0.5 text-[#717171]" />
                <span className="whitespace-pre-line">{company.working_hours}</span>
              </div>
            )}
            {company.website && (
              <div className="flex items-center gap-2 text-sm">
                <Globe size={15} className="flex-shrink-0 text-[#717171]" />
                <a
                  href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {company.website}
                </a>
              </div>
            )}
            {company.pib && (
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <span className="font-medium">PIB:</span>
                <span>{company.pib}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Filter + grid ── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <FirmaClient
          listings={listings}
          categories={categories}
          brands={brands}
        />
      </div>
    </main>
  )
}
