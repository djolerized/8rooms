import { createAdminClient } from '@/lib/supabase/admin'
import AdresarTable from './AdresarTable'

export const metadata = { title: 'Adresar | Admin | motooglasi.rs' }

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type AdminDirectoryListing = {
  id: number
  slug: string | null
  name: string
  type: string
  address: string | null
  city_id: number | null
  city_name: string | null
  lat: number | null
  lng: number | null
  phone: string | null
  website: string | null
  description: string | null
  logo_url: string | null
  is_promoted: boolean
  is_active: boolean
  is_claimed: boolean
  claimed_by: string | null
  claimed_user_name: string | null
  claimed_user_email: string | null
}

export type AdminCityOption = {
  id: number
  name: string
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminAdresarPage() {
  const supabase = createAdminClient()

  const [{ data: listingsData }, { data: citiesData }] = await Promise.all([
    supabase
      .from('directory_listings')
      .select('id, slug, name, type, address, city_id, cities(name), lat, lng, phone, website, description, logo_url, is_promoted, is_active, is_claimed, claimed_by')
      .order('name'),
    supabase
      .from('cities')
      .select('id, name')
      .eq('is_active', true)
      .order('name'),
  ])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawListings = (listingsData ?? []) as any[]

  // Dohvati podatke o vlasnicima za claimed listings
  const claimedUserIds = Array.from(new Set(rawListings.filter((r: unknown) => (r as { claimed_by?: string }).claimed_by).map((r: unknown) => (r as { claimed_by: string }).claimed_by)))
  const claimedUserMap = new Map<string, { name: string; email: string }>()

  for (const uid of claimedUserIds) {
    const [{ data: profile }, { data: userData }] = await Promise.all([
      supabase.from('profiles').select('display_name').eq('id', uid).single(),
      supabase.auth.admin.getUserById(uid),
    ])
    claimedUserMap.set(uid, {
      name: profile?.display_name ?? 'Nepoznat',
      email: userData?.user?.email ?? '—',
    })
  }

  const listings: AdminDirectoryListing[] = rawListings.map((r) => ({
    id: r.id,
    slug: r.slug ?? null,
    name: r.name,
    type: r.type,
    address: r.address ?? null,
    city_id: r.city_id ?? null,
    city_name: r.cities?.name ?? null,
    lat: r.lat != null ? Number(r.lat) : null,
    lng: r.lng != null ? Number(r.lng) : null,
    phone: r.phone ?? null,
    website: r.website ?? null,
    description: r.description ?? null,
    logo_url: r.logo_url ?? null,
    is_promoted: r.is_promoted ?? false,
    is_active: r.is_active ?? true,
    is_claimed: r.is_claimed ?? false,
    claimed_by: r.claimed_by ?? null,
    claimed_user_name: r.claimed_by ? (claimedUserMap.get(r.claimed_by)?.name ?? null) : null,
    claimed_user_email: r.claimed_by ? (claimedUserMap.get(r.claimed_by)?.email ?? null) : null,
  }))

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cities: AdminCityOption[] = ((citiesData ?? []) as any[]).map((c) => ({
    id: c.id,
    name: c.name,
  }))

  return <AdresarTable listings={listings} cities={cities} />
}
