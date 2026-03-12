'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { deleteListingImages } from '@/lib/supabase/storage-cleanup'
import { notifyFavoritesListingRemoved } from '@/lib/notifications'

// ─── Helper: provjeri je li korisnik admin ────────────────────────────────────

async function requireAdmin() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) throw new Error('Niste prijavljeni.')

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()

  if (!profile?.is_admin) throw new Error('Pristup odbijen.')

  return supabase
}

// ─── Promeni status oglasa ────────────────────────────────────────────────────

export async function adminUpdateListingStatus(
  listingId: number,
  status: string
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    // Obavesti lajkovane korisnike ako se menja na sold/deleted
    if (status === 'sold' || status === 'deleted') {
      await notifyFavoritesListingRemoved(supabase, listingId)
    }

    const { error } = await supabase
      .from('listings')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', listingId)

    if (error) return { error: 'Greška pri ažuriranju statusa.' }

    revalidatePath('/admin/oglasi')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Produži trajanje oglasa (custom expires_at) ──────────────────────────────

export async function adminUpdateListingExpiry(
  listingId: number,
  expiresAt: string
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { error } = await supabase
      .from('listings')
      .update({ expires_at: expiresAt, updated_at: new Date().toISOString() })
      .eq('id', listingId)

    if (error) return { error: 'Greška pri ažuriranju trajanja.' }

    revalidatePath('/admin/oglasi')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Aktiviraj / izmeni promociju oglasa ─────────────────────────────────────

export async function adminUpdateListingPromotion(
  listingId: number,
  promotionType: string | null,
  promotedUntil: string | null
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { error } = await supabase
      .from('listings')
      .update({
        promotion_type: promotionType,
        promoted_until: promotedUntil,
        updated_at: new Date().toISOString(),
      })
      .eq('id', listingId)

    if (error) return { error: 'Greška pri ažuriranju promocije.' }

    revalidatePath('/admin/oglasi')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Obriši oglas ─────────────────────────────────────────────────────────────

export async function adminDeleteListing(
  listingId: number
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    // Obavesti korisnike koji su lajkovali oglas pre brisanja
    await notifyFavoritesListingRemoved(supabase, listingId)

    // Obriši slike iz Storage pre brisanja oglasa
    await deleteListingImages(listingId)

    const { error } = await supabase
      .from('listings')
      .delete()
      .eq('id', listingId)

    if (error) return { error: 'Greška pri brisanju oglasa.' }

    revalidatePath('/admin/oglasi')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}
