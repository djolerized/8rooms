import type { Metadata } from 'next'
import { createAdminClient } from '@/lib/supabase/admin'
import AdresarClient, { type DirectoryEntry } from '@/components/adresar/AdresarClient'

export const metadata: Metadata = {
  title: 'Moto Adresar — Servisi, prodavnice i škole vožnje | motooglasi.rs',
  description:
    'Pronađi servis motocikala, prodavnicu, školu vožnje, rental ili prodavnicu opreme u Srbiji. Interaktivna mapa sa svim moto lokacijama.',
  openGraph: {
    title: 'Moto Adresar | motooglasi.rs',
    description: 'Interaktivna mapa servisnih radnji, prodavnica i škola vožnje u Srbiji.',
  },
}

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
    logo_url: (r.logo_url as string | null) ?? null,
    is_promoted: (r.is_promoted as boolean) ?? false,
  }))
}

export default async function AdresarPage() {
  const supabase = createAdminClient()

  const { data } = await supabase
    .from('directory_listings')
    .select('id, slug, name, type, address, cities(name), lat, lng, phone, website, logo_url, is_promoted')
    .eq('is_active', true)
    .order('is_promoted', { ascending: false })
    .order('name')

  const listings = mapListings(data ?? [])

  return <AdresarClient listings={listings} initialSlug={null} />
}
