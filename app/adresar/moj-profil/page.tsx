import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import MojProfilClient from './MojProfilClient'

export const metadata: Metadata = {
  title: 'Moj adresar profil | motooglasi.rs',
}

export default async function MojProfilPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/prijava')

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_company')
    .eq('id', user.id)
    .single()

  if (!profile?.is_company) redirect('/moj-nalog')

  const admin = createAdminClient()

  // Dohvati claimed listing
  const { data: listing } = await admin
    .from('directory_listings')
    .select('id, name, phone, phone2, website, working_hours, description, logo_url, slug, cities(id, name)')
    .eq('claimed_by', user.id)
    .eq('is_active', true)
    .maybeSingle()

  if (!listing) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-dark mb-3">Nemate preuzet profil u Moto adresaru</h1>
        <p className="text-gray-500 mb-6">
          Pronađite svoju firmu u adresaru i preuzmite profil kako biste mogli da ga uređujete.
        </p>
        <a
          href="/adresar"
          className="inline-flex items-center px-5 py-2.5 text-sm font-medium rounded-lg bg-primary hover:bg-primary-dark text-white transition-colors"
        >
          Idi na Adresar
        </a>
      </div>
    )
  }

  // Dohvati poslovnice
  const { data: locations } = await admin
    .from('directory_locations')
    .select('id, name, address, city_id, cities(name), phone, working_hours, lat, lng, is_active')
    .eq('directory_listing_id', listing.id)
    .order('created_at')

  // Dohvati gradove za dropdown
  const { data: cities } = await admin
    .from('cities')
    .select('id, name')
    .eq('is_active', true)
    .order('name')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mappedLocations = (locations ?? []).map((r: any) => ({
    id: r.id,
    name: r.name as string | null,
    address: r.address as string | null,
    city_id: r.city_id as number | null,
    city_name: (r.cities?.name as string | null) ?? null,
    phone: r.phone as string | null,
    working_hours: r.working_hours as string | null,
    lat: r.lat != null ? Number(r.lat) : null,
    lng: r.lng != null ? Number(r.lng) : null,
    is_active: r.is_active as boolean,
  }))

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cityId = (listing.cities as any)?.id ?? null

  return (
    <MojProfilClient
      listing={{
        id: listing.id,
        name: listing.name,
        phone: listing.phone,
        phone2: listing.phone2 ?? null,
        website: listing.website,
        working_hours: listing.working_hours ?? null,
        description: listing.description,
        logo_url: listing.logo_url,
        slug: listing.slug,
        city_id: cityId,
      }}
      initialLocations={mappedLocations}
      cities={(cities ?? []).map((c: { id: number; name: string }) => ({ id: c.id, name: c.name }))}
    />
  )
}
