import type { Metadata } from 'next'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import AdresarClient, { type DirectoryEntry, type UserProfile } from '@/components/adresar/AdresarClient'

const ADRESAR_OG = '/og-images/moto-oglasi-adresar.png'
const ADRESAR_TITLE = 'Adresar'
const ADRESAR_DESCRIPTION =
  'Pronađite moto servis, prodavnicu, klub, vozila za rentiranje ili školu u svom gradu ili okolini. Sve na jednom mestu. Najveći poslovni moto adresar u Srbiji.'

export const metadata: Metadata = {
  title: ADRESAR_TITLE,
  description: ADRESAR_DESCRIPTION,
  openGraph: {
    title: ADRESAR_TITLE,
    description: ADRESAR_DESCRIPTION,
    images: [{ url: ADRESAR_OG, width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    images: [ADRESAR_OG],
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

export default async function AdresarPage() {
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

  return <AdresarClient listings={listings} initialSlug={null} userProfile={userProfile} />
}
