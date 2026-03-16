'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

// ─── Helper ───────────────────────────────────────────────────────────────────

async function requireClaimedOwner() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Niste prijavljeni.')

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_company')
    .eq('id', user.id)
    .single()

  if (!profile?.is_company) throw new Error('Pristup odbijen.')

  const admin = createAdminClient()
  const { data: listing } = await admin
    .from('directory_listings')
    .select('id, name, phone, website, working_hours, description, logo_url, slug')
    .eq('claimed_by', user.id)
    .eq('is_active', true)
    .maybeSingle()

  if (!listing) throw new Error('Nemate preuzet profil.')

  return { supabase, admin, user, listing }
}

// ─── Ažuriraj profil ─────────────────────────────────────────────────────────

export async function updateDirectoryProfile(data: {
  phone: string | null
  phone2: string | null
  website: string | null
  working_hours: string | null
  description: string | null
  logo_url: string | null
}): Promise<{ error?: string }> {
  try {
    const { admin, listing } = await requireClaimedOwner()

    const { error } = await admin
      .from('directory_listings')
      .update({
        phone: data.phone?.trim() || null,
        phone2: data.phone2?.trim() || null,
        website: data.website?.trim() || null,
        working_hours: data.working_hours?.trim() || null,
        description: data.description?.trim() || null,
        logo_url: data.logo_url || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', listing.id)

    if (error) return { error: 'Greška pri čuvanju izmena.' }

    revalidatePath('/adresar')
    revalidatePath(`/adresar/${listing.slug}`)
    revalidatePath('/adresar/moj-profil')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Upload loga ──────────────────────────────────────────────────────────────

export async function uploadDirectoryLogo(
  formData: FormData
): Promise<{ url?: string; error?: string }> {
  try {
    const { admin } = await requireClaimedOwner()
    const file = formData.get('file') as File | null
    if (!file) return { error: 'Fajl nije priložen.' }

    const ext = file.name.split('.').pop() ?? 'jpg'
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

    const { error } = await admin.storage
      .from('directory-logos')
      .upload(fileName, file, { contentType: file.type })

    if (error) return { error: 'Greška pri uploadu loga.' }

    const { data: { publicUrl } } = admin.storage
      .from('directory-logos')
      .getPublicUrl(fileName)

    return { url: publicUrl }
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Dohvati poslovnice ──────────────────────────────────────────────────────

export async function getLocations(): Promise<{
  locations: {
    id: number
    name: string | null
    address: string | null
    city_id: number | null
    city_name: string | null
    phone: string | null
    working_hours: string | null
    lat: number | null
    lng: number | null
    is_active: boolean
  }[]
  error?: string
}> {
  try {
    const { admin, listing } = await requireClaimedOwner()

    const { data, error } = await admin
      .from('directory_locations')
      .select('id, name, address, city_id, cities(name), phone, working_hours, lat, lng, is_active')
      .eq('directory_listing_id', listing.id)
      .order('created_at')

    if (error) return { locations: [], error: 'Greška pri učitavanju poslovnica.' }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const locations = (data ?? []).map((r: any) => ({
      id: r.id,
      name: r.name,
      address: r.address,
      city_id: r.city_id,
      city_name: r.cities?.name ?? null,
      phone: r.phone,
      working_hours: r.working_hours,
      lat: r.lat != null ? Number(r.lat) : null,
      lng: r.lng != null ? Number(r.lng) : null,
      is_active: r.is_active,
    }))

    return { locations }
  } catch (e: unknown) {
    return { locations: [], error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Dodaj poslovnicu ────────────────────────────────────────────────────────

export async function addLocation(data: {
  name: string | null
  address: string | null
  city_id: number | null
  phone: string | null
  working_hours: string | null
}): Promise<{ id?: number; error?: string }> {
  try {
    const { admin, listing } = await requireClaimedOwner()

    const { data: inserted, error } = await admin
      .from('directory_locations')
      .insert({
        directory_listing_id: listing.id,
        name: data.name?.trim() || null,
        address: data.address?.trim() || null,
        city_id: data.city_id,
        phone: data.phone?.trim() || null,
        working_hours: data.working_hours?.trim() || null,
      })
      .select('id')
      .single()

    if (error || !inserted) return { error: 'Greška pri dodavanju poslovnice.' }

    // Geocoding via Nominatim
    if (data.address || data.city_id) {
      let cityName: string | null = null
      if (data.city_id) {
        const { data: city } = await admin
          .from('cities')
          .select('name')
          .eq('id', data.city_id)
          .single()
        cityName = city?.name ?? null
      }

      const q = [data.address, cityName, 'Serbia'].filter(Boolean).join(', ')
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1`,
          { headers: { 'User-Agent': 'motooglasi.rs' } }
        )
        const results = await res.json()
        if (results?.[0]?.lat && results?.[0]?.lon) {
          await admin
            .from('directory_locations')
            .update({
              lat: parseFloat(results[0].lat),
              lng: parseFloat(results[0].lon),
            })
            .eq('id', inserted.id)
        }
      } catch {
        // Geocoding nije kritičan
      }
    }

    revalidatePath('/adresar')
    revalidatePath('/adresar/moj-profil')
    return { id: inserted.id }
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Uredi poslovnicu ────────────────────────────────────────────────────────

export async function updateLocation(
  locationId: number,
  data: {
    name: string | null
    address: string | null
    city_id: number | null
    phone: string | null
    working_hours: string | null
  }
): Promise<{ error?: string }> {
  try {
    const { admin, listing } = await requireClaimedOwner()

    // Verifikuj da poslovnica pripada ovom listingu
    const { data: loc } = await admin
      .from('directory_locations')
      .select('id')
      .eq('id', locationId)
      .eq('directory_listing_id', listing.id)
      .maybeSingle()

    if (!loc) return { error: 'Poslovnica nije pronađena.' }

    const { error } = await admin
      .from('directory_locations')
      .update({
        name: data.name?.trim() || null,
        address: data.address?.trim() || null,
        city_id: data.city_id,
        phone: data.phone?.trim() || null,
        working_hours: data.working_hours?.trim() || null,
      })
      .eq('id', locationId)

    if (error) return { error: 'Greška pri izmeni poslovnice.' }

    // Re-geocode
    if (data.address || data.city_id) {
      let cityName: string | null = null
      if (data.city_id) {
        const { data: city } = await admin
          .from('cities')
          .select('name')
          .eq('id', data.city_id)
          .single()
        cityName = city?.name ?? null
      }

      const q = [data.address, cityName, 'Serbia'].filter(Boolean).join(', ')
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1`,
          { headers: { 'User-Agent': 'motooglasi.rs' } }
        )
        const results = await res.json()
        if (results?.[0]?.lat && results?.[0]?.lon) {
          await admin
            .from('directory_locations')
            .update({
              lat: parseFloat(results[0].lat),
              lng: parseFloat(results[0].lon),
            })
            .eq('id', locationId)
        }
      } catch {
        // Geocoding nije kritičan
      }
    }

    revalidatePath('/adresar')
    revalidatePath('/adresar/moj-profil')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Toggle aktivna poslovnica ───────────────────────────────────────────────

export async function toggleLocationActive(
  locationId: number,
  isActive: boolean
): Promise<{ error?: string }> {
  try {
    const { admin, listing } = await requireClaimedOwner()

    const { data: loc } = await admin
      .from('directory_locations')
      .select('id')
      .eq('id', locationId)
      .eq('directory_listing_id', listing.id)
      .maybeSingle()

    if (!loc) return { error: 'Poslovnica nije pronađena.' }

    const { error } = await admin
      .from('directory_locations')
      .update({ is_active: isActive })
      .eq('id', locationId)

    if (error) return { error: 'Greška pri izmeni statusa.' }

    revalidatePath('/adresar')
    revalidatePath('/adresar/moj-profil')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Obriši poslovnicu ──────────────────────────────────────────────────────

export async function deleteLocation(
  locationId: number
): Promise<{ error?: string }> {
  try {
    const { admin, listing } = await requireClaimedOwner()

    const { data: loc } = await admin
      .from('directory_locations')
      .select('id')
      .eq('id', locationId)
      .eq('directory_listing_id', listing.id)
      .maybeSingle()

    if (!loc) return { error: 'Poslovnica nije pronađena.' }

    const { error } = await admin
      .from('directory_locations')
      .delete()
      .eq('id', locationId)

    if (error) return { error: 'Greška pri brisanju poslovnice.' }

    revalidatePath('/adresar')
    revalidatePath('/adresar/moj-profil')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}
