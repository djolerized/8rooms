'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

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
