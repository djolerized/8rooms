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
      .select('id, slug, name, type, address, city_id, cities(name), lat, lng, phone, website, description, logo_url, is_promoted, is_active')
      .order('name'),
    supabase
      .from('cities')
      .select('id, name')
      .eq('is_active', true)
      .order('name'),
  ])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const listings: AdminDirectoryListing[] = ((listingsData ?? []) as any[]).map((r) => ({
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
  }))

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cities: AdminCityOption[] = ((citiesData ?? []) as any[]).map((c) => ({
    id: c.id,
    name: c.name,
  }))

  return <AdresarTable listings={listings} cities={cities} />
}
