'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

// ─── Tipovi ──────────────────────────────────────────────────────────────────

export type BannerData = {
  name: string
  position: string
  image_desktop: string
  image_mobile: string
  link_url: string | null
  link_target: string
  is_active: boolean
  starts_at: string | null
  ends_at: string | null
}

// ─── Helper ──────────────────────────────────────────────────────────────────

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

// ─── Upload slike ────────────────────────────────────────────────────────────

export async function adminUploadBannerImage(
  formData: FormData
): Promise<{ url?: string; error?: string }> {
  try {
    const supabase = await requireAdmin()
    const file = formData.get('file') as File | null
    if (!file) return { error: 'Fajl nije priložen.' }

    const ext = file.name.split('.').pop() ?? 'jpg'
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

    const { error } = await supabase.storage
      .from('banners')
      .upload(fileName, file, { contentType: file.type })

    if (error) return { error: 'Greška pri uploadu slike.' }

    const {
      data: { publicUrl },
    } = supabase.storage.from('banners').getPublicUrl(fileName)

    return { url: publicUrl }
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Dodaj baner ─────────────────────────────────────────────────────────────

export async function adminAddBanner(
  data: BannerData
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const { error } = await supabase.from('banners').insert({
      name: data.name.trim(),
      position: data.position,
      image_desktop: data.image_desktop,
      image_mobile: data.image_mobile,
      link_url: data.link_url?.trim() || null,
      link_target: data.link_target,
      is_active: data.is_active,
      starts_at: data.starts_at || null,
      ends_at: data.ends_at || null,
    })
    if (error) return { error: 'Greška pri dodavanju banera.' }
    revalidatePath('/admin/baneri')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Uredi baner ─────────────────────────────────────────────────────────────

export async function adminUpdateBanner(
  id: number,
  data: BannerData
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const { error } = await supabase
      .from('banners')
      .update({
        name: data.name.trim(),
        position: data.position,
        image_desktop: data.image_desktop,
        image_mobile: data.image_mobile,
        link_url: data.link_url?.trim() || null,
        link_target: data.link_target,
        is_active: data.is_active,
        starts_at: data.starts_at || null,
        ends_at: data.ends_at || null,
      })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni banera.' }
    revalidatePath('/admin/baneri')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Toggle aktivan ──────────────────────────────────────────────────────────

export async function adminToggleBannerActive(
  id: number,
  isActive: boolean
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const { error } = await supabase
      .from('banners')
      .update({ is_active: isActive })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni.' }
    revalidatePath('/admin/baneri')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Obriši baner ────────────────────────────────────────────────────────────

function extractStoragePath(url: string, bucket: string): string | null {
  const marker = `/storage/v1/object/public/${bucket}/`
  const idx = url.indexOf(marker)
  if (idx === -1) return null
  return url.slice(idx + marker.length)
}

export async function adminDeleteBanner(
  id: number
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    // Dohvati baner da bi obrisali slike
    const { data: banner } = await supabase
      .from('banners')
      .select('image_desktop, image_mobile')
      .eq('id', id)
      .single()

    if (banner) {
      const paths: string[] = []
      const desktopPath = extractStoragePath(banner.image_desktop, 'banners')
      const mobilePath = extractStoragePath(banner.image_mobile, 'banners')
      if (desktopPath) paths.push(desktopPath)
      if (mobilePath) paths.push(mobilePath)
      if (paths.length > 0) {
        await supabase.storage.from('banners').remove(paths)
      }
    }

    const { error } = await supabase
      .from('banners')
      .delete()
      .eq('id', id)
    if (error) return { error: 'Greška pri brisanju banera.' }
    revalidatePath('/admin/baneri')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}
