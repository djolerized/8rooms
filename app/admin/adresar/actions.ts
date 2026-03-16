'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendClaimLinkedEmail } from '@/lib/email/send'

// ─── Tip ──────────────────────────────────────────────────────────────────────

export type DirectoryListingData = {
  name: string
  type: string
  address: string | null
  city_id: number | null
  lat: number | null
  lng: number | null
  phone: string | null
  website: string | null
  description: string | null
  logo_url: string | null
  is_promoted: boolean
  is_active: boolean
}

// ─── Slug helper ──────────────────────────────────────────────────────────────

function toSlugBase(s: string): string {
  return s
    .toLowerCase()
    .replace(/[šŠ]/g, 's')
    .replace(/[čČ]/g, 'c')
    .replace(/[ćĆ]/g, 'c')
    .replace(/[žŽ]/g, 'z')
    .replace(/[đĐ]/g, 'dj')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function generateUniqueSlug(supabase: any, name: string, cityName: string | null): Promise<string> {
  const parts = cityName ? `${name} ${cityName}` : name
  const base = toSlugBase(parts)

  const { data } = await supabase
    .from('directory_listings')
    .select('slug')
    .eq('slug', base)
    .maybeSingle()

  if (!data) return base

  let counter = 2
  while (true) {
    const candidate = `${base}-${counter}`
    const { data: existing } = await supabase
      .from('directory_listings')
      .select('slug')
      .eq('slug', candidate)
      .maybeSingle()
    if (!existing) return candidate
    counter++
  }
}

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

// ─── Upload loga ──────────────────────────────────────────────────────────────

export async function adminUploadDirectoryLogo(
  formData: FormData
): Promise<{ url?: string; error?: string }> {
  try {
    const supabase = await requireAdmin()
    const file = formData.get('file') as File | null
    if (!file) return { error: 'Fajl nije priložen.' }

    const ext = file.name.split('.').pop() ?? 'jpg'
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

    const { error } = await supabase.storage
      .from('directory-logos')
      .upload(fileName, file, { contentType: file.type })

    if (error) return { error: 'Greška pri uploadu loga.' }

    const {
      data: { publicUrl },
    } = supabase.storage.from('directory-logos').getPublicUrl(fileName)

    return { url: publicUrl }
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Dodaj unos ───────────────────────────────────────────────────────────────

export async function adminAddDirectoryListing(
  data: DirectoryListingData
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    // Dohvati naziv grada za slug
    let cityName: string | null = null
    if (data.city_id) {
      const { data: city } = await supabase
        .from('cities')
        .select('name')
        .eq('id', data.city_id)
        .single()
      cityName = city?.name ?? null
    }
    const slug = await generateUniqueSlug(supabase, data.name.trim(), cityName)

    const { error } = await supabase.from('directory_listings').insert({
      name: data.name.trim(),
      slug,
      type: data.type,
      address: data.address?.trim() || null,
      city_id: data.city_id,
      lat: data.lat,
      lng: data.lng,
      phone: data.phone?.trim() || null,
      website: data.website?.trim() || null,
      description: data.description?.trim() || null,
      logo_url: data.logo_url || null,
      is_promoted: data.is_promoted,
      is_active: data.is_active,
    })
    if (error) return { error: 'Greška pri dodavanju unosa.' }
    revalidatePath('/admin/adresar')
    revalidatePath('/adresar')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Uredi unos ───────────────────────────────────────────────────────────────

export async function adminUpdateDirectoryListing(
  id: number,
  data: DirectoryListingData
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const { error } = await supabase
      .from('directory_listings')
      .update({
        name: data.name.trim(),
        type: data.type,
        address: data.address?.trim() || null,
        city_id: data.city_id,
        lat: data.lat,
        lng: data.lng,
        phone: data.phone?.trim() || null,
        website: data.website?.trim() || null,
        description: data.description?.trim() || null,
        logo_url: data.logo_url || null,
        is_promoted: data.is_promoted,
        is_active: data.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni unosa.' }
    revalidatePath('/admin/adresar')
    revalidatePath('/adresar')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Toggle promoted ──────────────────────────────────────────────────────────

export async function adminToggleDirectoryPromoted(
  id: number,
  isPromoted: boolean
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const { error } = await supabase
      .from('directory_listings')
      .update({ is_promoted: isPromoted, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni.' }
    revalidatePath('/admin/adresar')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Poveži listing sa korisnikom ─────────────────────────────────────────────

export async function adminLinkDirectoryListing(
  listingId: number,
  userId: string
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    // Dohvati listing naziv
    const { data: listing } = await supabase
      .from('directory_listings')
      .select('name')
      .eq('id', listingId)
      .single()

    const listingName = listing?.name ?? 'Nepoznato'

    // Poveži
    const { error } = await supabase
      .from('directory_listings')
      .update({
        is_claimed: true,
        claimed_by: userId,
        claimed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', listingId)

    if (error) return { error: 'Greška pri povezivanju.' }

    // Dohvati email korisnika i pošalji obaveštenje
    const { data: userData } = await supabase.auth.admin.getUserById(userId)
    const userEmail = userData?.user?.email

    if (userEmail) {
      try {
        await sendClaimLinkedEmail(userEmail, listingName)
      } catch {
        // Email nije kritičan
      }
    }

    revalidatePath('/admin/adresar')
    revalidatePath('/adresar')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Ukloni vezu sa korisnikom ───────────────────────────────────────────────

export async function adminUnlinkDirectoryListing(
  listingId: number
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const { error } = await supabase
      .from('directory_listings')
      .update({
        is_claimed: false,
        claimed_by: null,
        claimed_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', listingId)

    if (error) return { error: 'Greška pri uklanjanju veze.' }
    revalidatePath('/admin/adresar')
    revalidatePath('/adresar')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Pretraži firme (is_company korisnici) ───────────────────────────────────

export async function adminSearchCompanyUsers(
  query: string
): Promise<{ users: { id: string; display_name: string; email: string }[]; error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name')
      .eq('is_company', true)
      .ilike('display_name', `%${query}%`)
      .limit(10)

    const users: { id: string; display_name: string; email: string }[] = []

    for (const p of profiles ?? []) {
      const { data: userData } = await supabase.auth.admin.getUserById(p.id)
      users.push({
        id: p.id,
        display_name: p.display_name,
        email: userData?.user?.email ?? '—',
      })
    }

    return { users }
  } catch (e: unknown) {
    return { users: [], error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Toggle aktivan ───────────────────────────────────────────────────────────

export async function adminToggleDirectoryActive(
  id: number,
  isActive: boolean
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const { error } = await supabase
      .from('directory_listings')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni.' }
    revalidatePath('/admin/adresar')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}
