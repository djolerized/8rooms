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

// ─── Uredi company_profiles podatke firme ─────────────────────────────────────

export async function adminUpdateCompanyProfile(
  userId: string,
  data: {
    company_name: string
    pib: string | null
    phone_1: string | null
    phone_2: string | null
    address: string | null
    city_id: number | null
    working_hours: string | null
    website: string | null
    description: string | null
  }
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { error } = await supabase
      .from('company_profiles')
      .update({
        company_name: data.company_name.trim(),
        pib: data.pib?.trim() || null,
        phone_1: data.phone_1?.trim() || null,
        phone_2: data.phone_2?.trim() || null,
        address: data.address?.trim() || null,
        city_id: data.city_id,
        working_hours: data.working_hours?.trim() || null,
        website: data.website?.trim() || null,
        description: data.description?.trim() || null,
      })
      .eq('user_id', userId)

    if (error) return { error: 'Greška pri ažuriranju podataka firme.' }

    revalidatePath('/admin/korisnici')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Upload logo firme (bucket: avatars) ──────────────────────────────────────

export async function adminUploadCompanyLogo(
  userId: string,
  formData: FormData
): Promise<{ error?: string; url?: string }> {
  try {
    const supabase = await requireAdmin()

    const file = formData.get('file') as File
    if (!file) return { error: 'Fajl nije prosleđen.' }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const filePath = `${userId}/logo.${ext}`

    // Remove old logo files
    const { data: existing } = await supabase.storage.from('avatars').list(userId)
    const oldLogos = (existing ?? []).filter((f) => f.name.startsWith('logo.'))
    if (oldLogos.length > 0) {
      await supabase.storage.from('avatars').remove(oldLogos.map((f) => `${userId}/${f.name}`))
    }

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true })

    if (uploadError) return { error: 'Greška pri uploadu loga.' }

    const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath)
    const url = urlData.publicUrl

    const { error: dbError } = await supabase
      .from('company_profiles')
      .update({ logo_url: url })
      .eq('user_id', userId)

    if (dbError) return { error: 'Greška pri čuvanju URL-a loga.' }

    revalidatePath('/admin/korisnici')
    return { url }
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Obriši logo firme ────────────────────────────────────────────────────────

export async function adminDeleteCompanyLogo(
  userId: string
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { data: existing } = await supabase.storage.from('avatars').list(userId)
    const oldLogos = (existing ?? []).filter((f) => f.name.startsWith('logo.'))
    if (oldLogos.length > 0) {
      await supabase.storage.from('avatars').remove(oldLogos.map((f) => `${userId}/${f.name}`))
    }

    const { error } = await supabase
      .from('company_profiles')
      .update({ logo_url: null })
      .eq('user_id', userId)

    if (error) return { error: 'Greška pri brisanju loga.' }

    revalidatePath('/admin/korisnici')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Upload cover slike firme (bucket: covers) ───────────────────────────────

export async function adminUploadCompanyCover(
  userId: string,
  formData: FormData
): Promise<{ error?: string; url?: string }> {
  try {
    const supabase = await requireAdmin()

    const file = formData.get('file') as File
    if (!file) return { error: 'Fajl nije prosleđen.' }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const filePath = `${userId}/cover.${ext}`

    // Remove old cover files
    const { data: existing } = await supabase.storage.from('covers').list(userId)
    const oldCovers = (existing ?? []).filter((f) => f.name.startsWith('cover.'))
    if (oldCovers.length > 0) {
      await supabase.storage.from('covers').remove(oldCovers.map((f) => `${userId}/${f.name}`))
    }

    const { error: uploadError } = await supabase.storage
      .from('covers')
      .upload(filePath, file, { upsert: true })

    if (uploadError) return { error: 'Greška pri uploadu cover slike.' }

    const { data: urlData } = supabase.storage.from('covers').getPublicUrl(filePath)
    const url = urlData.publicUrl

    const { error: dbError } = await supabase
      .from('company_profiles')
      .update({ cover_image_url: url })
      .eq('user_id', userId)

    if (dbError) return { error: 'Greška pri čuvanju URL-a cover slike.' }

    revalidatePath('/admin/korisnici')
    return { url }
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Obriši cover sliku firme ─────────────────────────────────────────────────

export async function adminDeleteCompanyCover(
  userId: string
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { data: existing } = await supabase.storage.from('covers').list(userId)
    const oldCovers = (existing ?? []).filter((f) => f.name.startsWith('cover.'))
    if (oldCovers.length > 0) {
      await supabase.storage.from('covers').remove(oldCovers.map((f) => `${userId}/${f.name}`))
    }

    const { error } = await supabase
      .from('company_profiles')
      .update({ cover_image_url: null })
      .eq('user_id', userId)

    if (error) return { error: 'Greška pri brisanju cover slike.' }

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

// ─── Dodaj kredit na wallet korisnika ─────────────────────────────────────────

export async function adminAddCredit(
  userId: string,
  amount: number,
  description: string
): Promise<{ error?: string }> {
  try {
    if (amount <= 0) return { error: 'Iznos mora biti veći od 0.' }
    if (!description.trim()) return { error: 'Opis je obavezan.' }

    const supabase = await requireAdmin()

    // Upsert wallet (kreira ako ne postoji, ažurira ako postoji)
    const { data: wallet } = await supabase
      .from('wallets')
      .select('balance')
      .eq('user_id', userId)
      .maybeSingle()

    const currentBalance = parseFloat((wallet?.balance ?? 0).toString())
    const newBalance = currentBalance + amount

    const { error: walletError } = await supabase
      .from('wallets')
      .upsert(
        { user_id: userId, balance: newBalance, updated_at: new Date().toISOString() },
        { onConflict: 'user_id' }
      )

    if (walletError) return { error: 'Greška pri ažuriranju balansa.' }

    // Kreiraj transakciju
    const { error: txError } = await supabase
      .from('wallet_transactions')
      .insert({
        user_id: userId,
        amount: amount,
        type: 'deposit',
        description: description.trim(),
        status: 'completed',
      })

    if (txError) return { error: 'Greška pri kreiranju transakcije.' }

    revalidatePath('/admin/korisnici')
    revalidatePath('/admin/wallet')
    revalidatePath('/admin/promocije')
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
