import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import AdresarClient, { type DirectoryEntry, type DirectoryLocation, type UserProfile } from '@/components/adresar/AdresarClient'

// ─── Labele ───────────────────────────────────────────────────────────────────

const TYPE_LABELS: Record<string, string> = {
  servis: 'Servis motocikala',
  prodavnica: 'Prodavnica i salon',
  skola: 'Škola vožnje',
  rental: 'Iznajmljivanje',
  oprema: 'Oprema i delovi',
  ostalo: 'Ostalo',
}

// ─── Helper ───────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapListings(data: any[]): DirectoryEntry[] {
  return data.map((r) => ({
    id: r.id,
    slug: (r.slug as string | null) ?? `entry-${r.id}`,
    name: r.name as string,
    type: r.type as string,
    address: (r.address as string | null) ?? null,
    city_name: (r.cities?.name as string | null) ?? null,
    lat: r.lat != null ? Number(r.lat) : null,
    lng: r.lng != null ? Number(r.lng) : null,
    phone: (r.phone as string | null) ?? null,
    website: (r.website as string | null) ?? null,
    description: (r.description as string | null) ?? null,
    working_hours: (r.working_hours as string | null) ?? null,
    logo_url: (r.logo_url as string | null) ?? null,
    is_promoted: (r.is_promoted as boolean) ?? false,
    is_claimed: (r.is_claimed as boolean) ?? false,
    claimed_by: (r.claimed_by as string | null) ?? null,
  }))
}

async function getUserProfile(): Promise<UserProfile> {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const { data: profile } = await supabase
      .from('profiles')
      .select('is_company')
      .eq('id', user.id)
      .single()

    return {
      id: user.id,
      email: user.email ?? '',
      is_company: profile?.is_company ?? false,
    }
  } catch {
    return null
  }
}

// ─── generateStaticParams ─────────────────────────────────────────────────────

export async function generateStaticParams() {
  const supabase = createAdminClient()
  const { data } = await supabase
    .from('directory_listings')
    .select('slug')
    .eq('is_active', true)
    .not('slug', 'is', null)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((data ?? []) as any[])
    .filter((r) => r.slug)
    .map((r) => ({ slug: r.slug as string }))
}

// ─── generateMetadata ─────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: { slug: string }
}): Promise<Metadata> {
  const supabase = createAdminClient()
  const { data } = await supabase
    .from('directory_listings')
    .select('name, type, description, address, phone, cities(name)')
    .eq('slug', params.slug)
    .eq('is_active', true)
    .maybeSingle()

  if (!data) return {}

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cityName = (data.cities as any)?.name as string | null
  const typeStr = TYPE_LABELS[data.type as string] ?? (data.type as string)
  const title = `${data.name} — ${typeStr} u ${cityName ?? 'Srbiji'} | motooglasi.rs`
  const description =
    (data.description as string | null) ??
    [data.address, data.phone].filter(Boolean).join(' · ') ??
    `${data.name} — ${typeStr}`

  return {
    title,
    description,
    openGraph: { title, description },
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdresarSlugPage({
  params,
}: {
  params: { slug: string }
}) {
  const supabase = createAdminClient()

  const [{ data }, userProfile] = await Promise.all([
    supabase
      .from('directory_listings')
      .select('id, slug, name, type, address, cities(name), lat, lng, phone, website, description, working_hours, logo_url, is_promoted, is_claimed, claimed_by')
      .eq('is_active', true)
      .order('is_promoted', { ascending: false })
      .order('name'),
    getUserProfile(),
  ])

  const listings = mapListings(data ?? [])
  const entry = listings.find((l) => l.slug === params.slug)

  if (!entry) notFound()

  // Dohvati poslovnice za izabrani unos
  const { data: locData } = await supabase
    .from('directory_locations')
    .select('id, name, address, city_id, cities(name), phone, working_hours, lat, lng, is_active')
    .eq('directory_listing_id', entry.id)
    .eq('is_active', true)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const locations: DirectoryLocation[] = (locData ?? []).map((r: any) => ({
    id: r.id,
    name: r.name,
    address: r.address,
    city_name: r.cities?.name ?? null,
    phone: r.phone,
    working_hours: r.working_hours,
    lat: r.lat != null ? Number(r.lat) : null,
    lng: r.lng != null ? Number(r.lng) : null,
    is_active: r.is_active,
  }))

  // Dodaj lokacije na izabrani entry
  const listingsWithLocations = listings.map((l) =>
    l.id === entry.id ? { ...l, locations } : l
  )

  return <AdresarClient listings={listingsWithLocations} initialSlug={params.slug} userProfile={userProfile} />
}
