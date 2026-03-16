'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createNotification } from '@/lib/notifications'

export async function submitClaimRequest(
  directoryListingId: number,
  message: string | null
): Promise<{ error?: string }> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Morate biti prijavljeni.' }

  // Proveri da li je korisnik firma
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_company, display_name')
    .eq('id', user.id)
    .single()

  if (!profile?.is_company) {
    return { error: 'Samo poslovni nalozi mogu preuzeti profil.' }
  }

  // Proveri da listing postoji i nije već preuzet
  const admin = createAdminClient()
  const { data: listing } = await admin
    .from('directory_listings')
    .select('id, name, is_claimed')
    .eq('id', directoryListingId)
    .single()

  if (!listing) return { error: 'Unos nije pronađen.' }
  if (listing.is_claimed) return { error: 'Ovaj profil je već preuzet.' }

  // Proveri da li već postoji pending zahtev od ovog korisnika
  const { data: existing } = await admin
    .from('directory_claim_requests')
    .select('id')
    .eq('directory_listing_id', directoryListingId)
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .limit(1)

  if (existing && existing.length > 0) {
    return { error: 'Već ste poslali zahtev za ovaj profil. Sačekajte odgovor.' }
  }

  // Kreiraj zahtev
  const { error: insertError } = await admin
    .from('directory_claim_requests')
    .insert({
      directory_listing_id: directoryListingId,
      user_id: user.id,
      message: message?.trim() || null,
    })

  if (insertError) {
    return { error: 'Greška pri slanju zahteva. Pokušajte ponovo.' }
  }

  // Notifikacija adminu
  const { data: admins } = await admin
    .from('profiles')
    .select('id')
    .eq('is_admin', true)

  if (admins) {
    for (const a of admins) {
      await createNotification(admin, {
        user_id: a.id,
        type: 'claim_request',
        title: 'Nov zahtev za preuzimanje profila',
        message: `${listing.name} — ${user.email}`,
        link: '/admin/adresar/zahtevi',
      })
    }
  }

  revalidatePath('/adresar')
  return {}
}
