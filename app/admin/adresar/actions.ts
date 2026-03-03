'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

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
    const { error } = await supabase.from('directory_listings').insert({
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
    })
    if (error) return { error: 'Greška pri dodavanju unosa.' }
    revalidatePath('/admin/adresar')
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
