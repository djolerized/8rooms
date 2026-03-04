'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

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

  return createAdminClient()
}

// ─── Uredi podatke korisnika ──────────────────────────────────────────────────

export async function adminUpdateUserProfile(
  userId: string,
  data: {
    display_name: string
    phone: string | null
    city_id: number | null
    address: string | null
  }
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: data.display_name.trim(),
        phone: data.phone?.trim() || null,
        city_id: data.city_id,
        address: data.address?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)

    if (error) return { error: 'Greška pri ažuriranju profila.' }

    revalidatePath('/admin/korisnici')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Promeni tip naloga (Fizičko ↔ Firma) ────────────────────────────────────

export async function adminUpdateUserType(
  userId: string,
  isCompany: boolean
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { error } = await supabase
      .from('profiles')
      .update({ is_company: isCompany, updated_at: new Date().toISOString() })
      .eq('id', userId)

    if (error) return { error: 'Greška pri promeni tipa naloga.' }

    revalidatePath('/admin/korisnici')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Postavi custom limit oglasa ──────────────────────────────────────────────

export async function adminSetListingLimit(
  userId: string,
  limit: number | null
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { error } = await supabase
      .from('profiles')
      .update({
        custom_listing_limit: limit,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)

    if (error) return { error: 'Greška pri postavljanju limita.' }

    revalidatePath('/admin/korisnici')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Promoviši / Oduzmi admin prava ──────────────────────────────────────────

export async function adminToggleAdmin(
  userId: string,
  isAdmin: boolean
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { error } = await supabase
      .from('profiles')
      .update({ is_admin: isAdmin, updated_at: new Date().toISOString() })
      .eq('id', userId)

    if (error) return { error: 'Greška pri izmeni admin prava.' }

    revalidatePath('/admin/korisnici')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Verifikuj / Ukloni verifikaciju firme ────────────────────────────────────

export async function adminToggleVerification(
  userId: string,
  isVerified: boolean
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    console.log('[adminToggleVerification] START', { userId, isVerified })

    const { error, data, count } = await supabase
      .from('company_profiles')
      .update({
        is_verified: isVerified,
        verified_at: isVerified ? new Date().toISOString() : null,
      })
      .eq('user_id', userId)
      .select()

    console.log('[adminToggleVerification] RESULT', { error, data, count })

    if (error) return { error: 'Greška pri promeni statusa verifikacije.' }

    revalidatePath('/admin/korisnici')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Promeni lozinku korisnika ────────────────────────────────────────────────

export async function adminChangePassword(
  userId: string,
  newPassword: string
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { error } = await supabase.auth.admin.updateUserById(userId, {
      password: newPassword,
    })

    if (error) return { error: error.message }

    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Banuj / Odbanuj korisnika ────────────────────────────────────────────────

export async function adminToggleBan(
  userId: string,
  isBanned: boolean
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { error } = await supabase
      .from('profiles')
      .update({ is_banned: isBanned, updated_at: new Date().toISOString() })
      .eq('id', userId)

    if (error) return { error: 'Greška pri promeni statusa bana.' }

    revalidatePath('/admin/korisnici')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}
