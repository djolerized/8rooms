'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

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

  const { error } = await supabase
    .from('listings')
    .update({ status: 'sold' })
    .eq('id', listingId)
    .eq('user_id', user.id)

  if (error) return { error: 'Greška pri ažuriranju oglasa.' }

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

  // Dopusti admin-u da briše bilo koji oglas
  const query = supabase.from('listings').delete().eq('id', listingId)
  const { error } = profile?.is_admin
    ? await query
    : await query.eq('user_id', user.id)

  if (error) return { error: 'Greška pri brisanju oglasa.' }

  redirect('/')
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
  return { success: true }
}
