'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { deleteListingImages } from '@/lib/supabase/storage-cleanup'
import { notifyAdminNewReport } from '@/app/actions/email'
import { notifyFavoritesListingRemoved } from '@/lib/notifications'

// ─── Revalidacija putanja nakon izmene oglasa ─────────────────────────────────

export async function revalidateListingPaths(slug: string, categorySlug: string) {
  revalidatePath('/oglas/' + slug)
  revalidatePath('/' + categorySlug)
  revalidatePath('/')
}

// ─── Inkrement pregleda ────────────────────────────────────────────────────────

export async function incrementViews(listingId: number) {
  const supabase = createClient()
  // Atomičan inkrement kroz PostgreSQL funkciju (migracija 009)
  await supabase.rpc('increment_listing_views', { p_listing_id: listingId })
}

// ─── Označi kao prodato ────────────────────────────────────────────────────────

export async function markAsSold(listingId: number): Promise<{ error?: string }> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Niste prijavljeni.' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()

  // Obavesti lajkovane korisnike pre oznake kao prodato
  await notifyFavoritesListingRemoved(supabase, listingId, user.id)

  if (profile?.is_admin) {
    const { createAdminClient } = await import('@/lib/supabase/admin')
    const adminClient = createAdminClient()
    const { error } = await adminClient
      .from('listings')
      .update({ status: 'sold' })
      .eq('id', listingId)
    if (error) return { error: 'Greška pri ažuriranju oglasa.' }
  } else {
    const { error } = await supabase
      .from('listings')
      .update({ status: 'sold' })
      .eq('id', listingId)
      .eq('user_id', user.id)
    if (error) return { error: 'Greška pri ažuriranju oglasa.' }
  }

  revalidatePath('/oglas/', 'layout')
  return {}
}

// ─── Obriši oglas ─────────────────────────────────────────────────────────────

export async function deleteListing(listingId: number): Promise<{ error?: string }> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Niste prijavljeni.' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()

  // Proveri vlasništvo (osim ako je admin)
  if (!profile?.is_admin) {
    const { data: listing } = await supabase
      .from('listings')
      .select('id')
      .eq('id', listingId)
      .eq('user_id', user.id)
      .single()
    if (!listing) return { error: 'Greška pri brisanju oglasa.' }
  }

  // Obavesti korisnike koji su lajkovali oglas pre brisanja
  await notifyFavoritesListingRemoved(supabase, listingId, user.id)

  // Obriši slike iz Storage pre brisanja oglasa (CASCADE briše listing_images redove)
  await deleteListingImages(listingId)

  const { error } = await supabase
    .from('listings')
    .delete()
    .eq('id', listingId)

  if (error) return { error: 'Greška pri brisanju oglasa.' }

  redirect('/')
}

// ─── Pošalji poruku — kreiraj ili otvori razgovor ────────────────────────────

export async function startConversation(
  listingId: number,
  sellerId: string,
  slug: string
): Promise<void> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/prijava?callbackUrl=/oglas/${slug}`)
  }

  // Vlasnik ne može slati sebi poruku
  if (user.id === sellerId) return

  // Proveri da li razgovor već postoji
  const { data: existing } = await supabase
    .from('conversations')
    .select('id')
    .eq('listing_id', listingId)
    .eq('buyer_id', user.id)
    .single()

  if (existing) {
    redirect(`/poruke?conv=${existing.id}`)
  }

  // Kreiraj novi razgovor
  const { data: newConv } = await supabase
    .from('conversations')
    .insert({ listing_id: listingId, buyer_id: user.id, seller_id: sellerId })
    .select('id')
    .single()

  if (!newConv) return

  redirect(`/poruke?conv=${newConv.id}`)
}

// ─── Admin update listing (bypass RLS) ──────────────────────────────────────

export async function adminUpdateListing(
  listingId: number,
  data: Record<string, unknown>
): Promise<{ error?: string }> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Niste prijavljeni.' }

  // Proveri admin status
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()

  if (!profile?.is_admin) return { error: 'Nemate admin pristup.' }

  // Koristi admin klijent koji zaobilazi RLS
  const { createAdminClient } = await import('@/lib/supabase/admin')
  const adminClient = createAdminClient()

  const { error } = await adminClient
    .from('listings')
    .update(data)
    .eq('id', listingId)

  if (error) return { error: 'Greška pri ažuriranju oglasa.' }
  return {}
}

export async function adminDeleteListingImages(
  imageIds: number[]
): Promise<{ error?: string }> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Niste prijavljeni.' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()

  if (!profile?.is_admin) return { error: 'Nemate admin pristup.' }

  const { createAdminClient } = await import('@/lib/supabase/admin')
  const adminClient = createAdminClient()

  const { error } = await adminClient
    .from('listing_images')
    .delete()
    .in('id', imageIds)

  if (error) return { error: 'Greška pri brisanju slika.' }
  return {}
}

export async function adminUpdateListingImage(
  imageId: number,
  data: { order: number; is_primary: boolean }
): Promise<{ error?: string }> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Niste prijavljeni.' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()

  if (!profile?.is_admin) return { error: 'Nemate admin pristup.' }

  const { createAdminClient } = await import('@/lib/supabase/admin')
  const adminClient = createAdminClient()

  const { error } = await adminClient
    .from('listing_images')
    .update(data)
    .eq('id', imageId)

  if (error) return { error: 'Greška pri ažuriranju slike.' }
  return {}
}

export async function adminInsertListingImages(
  images: { listing_id: number; url: string; order: number; is_primary: boolean }[]
): Promise<{ error?: string }> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Niste prijavljeni.' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()

  if (!profile?.is_admin) return { error: 'Nemate admin pristup.' }

  const { createAdminClient } = await import('@/lib/supabase/admin')
  const adminClient = createAdminClient()

  const { error } = await adminClient
    .from('listing_images')
    .insert(images)

  if (error) return { error: 'Greška pri unosu slika.' }
  return {}
}

// ─── Obriši slike iz Storage (za uredi-oglas) ──────────────────────────────────

export async function deleteImagesFromStorage(urls: string[]): Promise<void> {
  const { deleteImagesByUrls } = await import('@/lib/supabase/storage-cleanup')
  await deleteImagesByUrls(urls)
}

// ─── Prijava oglasa ────────────────────────────────────────────────────────────

export async function submitReport(
  listingId: number,
  data: {
    reason: string
    reporter_email: string
    message: string
  }
): Promise<{ error?: string; success?: boolean }> {
  const supabase = createClient()

  const { error } = await supabase.from('reports').insert({
    listing_id: listingId,
    reporter_email: data.reporter_email,
    reason: data.reason,
    message: data.message || null,
  })

  if (error) return { error: 'Greška pri slanju prijave.' }

  // Admin notifikacija (fire-and-forget)
  notifyAdminNewReport(listingId, data)

  return { success: true }
}
