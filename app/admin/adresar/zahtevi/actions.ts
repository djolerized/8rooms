'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createNotification } from '@/lib/notifications'
import { sendClaimApprovedEmail, sendClaimRejectedEmail } from '@/lib/email/send'

// ─── Helper ───────────────────────────────────────────────────────────────────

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
  return createAdminClient()
}

// ─── Odobri zahtev ────────────────────────────────────────────────────────────

export async function adminApproveClaim(
  claimId: number
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    // Dohvati zahtev sa podacima o firmi i korisniku
    const { data: claim, error: claimErr } = await supabase
      .from('directory_claim_requests')
      .select('id, directory_listing_id, user_id, status')
      .eq('id', claimId)
      .single()

    if (claimErr || !claim) return { error: 'Zahtev nije pronađen.' }
    if (claim.status !== 'pending') return { error: 'Zahtev je već obrađen.' }

    // Dohvati listing naziv
    const { data: listing } = await supabase
      .from('directory_listings')
      .select('name')
      .eq('id', claim.directory_listing_id)
      .single()

    const listingName = listing?.name ?? 'Nepoznato'

    // Dohvati email korisnika
    const { data: userData } = await supabase.auth.admin.getUserById(claim.user_id)
    const userEmail = userData?.user?.email

    // Odobri zahtev
    const { error: updateErr } = await supabase
      .from('directory_claim_requests')
      .update({ status: 'approved', updated_at: new Date().toISOString() })
      .eq('id', claimId)

    if (updateErr) return { error: 'Greška pri odobravanju zahteva.' }

    // Poveži listing sa korisnikom
    await supabase
      .from('directory_listings')
      .update({
        is_claimed: true,
        claimed_by: claim.user_id,
        claimed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', claim.directory_listing_id)

    // Notifikacija korisniku
    await createNotification(supabase, {
      user_id: claim.user_id,
      type: 'claim_approved',
      title: 'Zahtev odobren',
      message: `Možete upravljati profilom ${listingName}`,
      link: '/adresar/moj-profil',
    })

    // Email korisniku
    if (userEmail) {
      try {
        await sendClaimApprovedEmail(userEmail, listingName)
      } catch {
        // Email nije kritičan — ne prekidaj operaciju
      }
    }

    revalidatePath('/admin/adresar')
    revalidatePath('/admin/adresar/zahtevi')
    revalidatePath('/adresar')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Odbij zahtev ─────────────────────────────────────────────────────────────

export async function adminRejectClaim(
  claimId: number,
  adminNote: string
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { data: claim, error: claimErr } = await supabase
      .from('directory_claim_requests')
      .select('id, directory_listing_id, user_id, status')
      .eq('id', claimId)
      .single()

    if (claimErr || !claim) return { error: 'Zahtev nije pronađen.' }
    if (claim.status !== 'pending') return { error: 'Zahtev je već obrađen.' }

    const { data: listing } = await supabase
      .from('directory_listings')
      .select('name')
      .eq('id', claim.directory_listing_id)
      .single()

    const listingName = listing?.name ?? 'Nepoznato'

    const { data: userData } = await supabase.auth.admin.getUserById(claim.user_id)
    const userEmail = userData?.user?.email

    // Odbij zahtev
    const { error: updateErr } = await supabase
      .from('directory_claim_requests')
      .update({
        status: 'rejected',
        admin_note: adminNote.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', claimId)

    if (updateErr) return { error: 'Greška pri odbijanju zahteva.' }

    // Notifikacija korisniku
    await createNotification(supabase, {
      user_id: claim.user_id,
      type: 'claim_rejected',
      title: 'Zahtev odbijen',
      message: `Zahtev za profil ${listingName} nije odobren. Razlog: ${adminNote.trim()}`,
      link: '/adresar',
    })

    // Email korisniku
    if (userEmail) {
      try {
        await sendClaimRejectedEmail(userEmail, listingName, adminNote.trim())
      } catch {
        // Email nije kritičan
      }
    }

    revalidatePath('/admin/adresar/zahtevi')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}
