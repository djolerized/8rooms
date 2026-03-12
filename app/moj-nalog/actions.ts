'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { slugify } from '@/lib/utils/slugify'
import { deleteListingImages } from '@/lib/supabase/storage-cleanup'
import { notifyFavoritesListingRemoved } from '@/lib/notifications'

// ─── Promeni status oglasa ─────────────────────────────────────────────────────

export async function updateListingStatus(
  listingId: number,
  newStatus: string
): Promise<{ error?: string }> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Niste prijavljeni.' }

  const allowed = ['active', 'inactive', 'sold']
  if (!allowed.includes(newStatus)) return { error: 'Nevažeći status.' }

  // Obavesti lajkovane korisnike pre promene statusa na 'sold'
  if (newStatus === 'sold') {
    await notifyFavoritesListingRemoved(supabase, listingId, user.id)
  }

  const { error } = await supabase
    .from('listings')
    .update({ status: newStatus })
    .eq('id', listingId)
    .eq('user_id', user.id)

  if (error) return { error: 'Greška pri promeni statusa.' }

  revalidatePath('/moj-nalog')
  revalidatePath('/oglas/', 'layout')
  revalidatePath('/')
  return {}
}

// ─── Obriši oglas (vlasnik) ────────────────────────────────────────────────────

export async function deleteUserListing(
  listingId: number
): Promise<{ error?: string }> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Niste prijavljeni.' }

  // Proveri da oglas pripada korisniku pre brisanja slika
  const { data: listing } = await supabase
    .from('listings')
    .select('id')
    .eq('id', listingId)
    .eq('user_id', user.id)
    .single()

  if (!listing) return { error: 'Greška pri brisanju oglasa.' }

  // Obavesti korisnike koji su lajkovali oglas pre brisanja
  await notifyFavoritesListingRemoved(supabase, listingId, user.id)

  // Obriši slike iz Storage pre brisanja oglasa
  await deleteListingImages(listingId)

  const { error } = await supabase
    .from('listings')
    .delete()
    .eq('id', listingId)
    .eq('user_id', user.id)

  if (error) return { error: 'Greška pri brisanju oglasa.' }

  revalidatePath('/moj-nalog')
  revalidatePath('/')
  return {}
}

// ─── Ažuriraj profil ────────────────────────────────────────────────────────────

export async function updateProfile(data: {
  displayName: string
  phone: string | null
  cityId: number | null
  address: string | null
  avatarUrl?: string | null
}): Promise<{ error?: string }> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Niste prijavljeni.' }

  const payload: Record<string, unknown> = {
    display_name: data.displayName,
    phone: data.phone,
    city_id: data.cityId,
    address: data.address,
  }

  if ('avatarUrl' in data) {
    payload.avatar_url = data.avatarUrl
  }

  const { error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', user.id)

  if (error) return { error: 'Greška pri čuvanju profila.' }

  revalidatePath('/moj-nalog')
  revalidatePath('/', 'layout')
  return {}
}

// ─── Sačuvaj podatke firme ─────────────────────────────────────────────────────

export async function saveCompanyProfile(
  companyData: {
    companyName: string
    pib: string | null
    logoUrl: string | null
    coverImageUrl: string | null
    phone1: string | null
    phone2: string | null
    address: string | null
    cityId: number | null
    workingHours: string | null
    website: string | null
    description: string | null
  }
): Promise<{ error?: string }> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Niste prijavljeni.' }

  const { error: companyError } = await supabase
    .from('company_profiles')
    .upsert(
      {
        user_id: user.id,
        company_name: companyData.companyName,
        slug: slugify(companyData.companyName),
        pib: companyData.pib,
        logo_url: companyData.logoUrl,
        cover_image_url: companyData.coverImageUrl,
        phone_1: companyData.phone1,
        phone_2: companyData.phone2,
        address: companyData.address,
        city_id: companyData.cityId,
        working_hours: companyData.workingHours,
        website: companyData.website,
        description: companyData.description,
      },
      { onConflict: 'user_id' }
    )

  if (companyError) return { error: 'Greška pri čuvanju podataka firme.' }

  revalidatePath('/moj-nalog')
  revalidatePath('/', 'layout')
  return {}
}
