'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

// ─── Helper ───────────────────────────────────────────────────────────────────

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/č/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/ć/g, 'c')
    .replace(/đ/g, 'dj')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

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

// ─── Dodaj grad ───────────────────────────────────────────────────────────────

export async function adminAddCity(data: {
  name: string
  region: string | null
  is_popular: boolean
  is_active: boolean
}): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const slug = toSlug(data.name)
    const { error } = await supabase.from('cities').insert({
      name: data.name.trim(),
      region: data.region?.trim() || null,
      slug,
      is_popular: data.is_popular,
      is_active: data.is_active,
    })
    if (error) {
      return {
        error:
          error.code === '23505'
            ? 'Grad sa tim imenom već postoji.'
            : 'Greška pri dodavanju grada.',
      }
    }
    revalidatePath('/admin/sifrarnici/gradovi')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Uredi grad ───────────────────────────────────────────────────────────────

export async function adminUpdateCity(
  id: number,
  data: {
    name: string
    region: string | null
    is_popular: boolean
    is_active: boolean
  }
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const slug = toSlug(data.name)
    const { error } = await supabase
      .from('cities')
      .update({
        name: data.name.trim(),
        region: data.region?.trim() || null,
        slug,
        is_popular: data.is_popular,
        is_active: data.is_active,
      })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni grada.' }
    revalidatePath('/admin/sifrarnici/gradovi')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Toggle popularan ─────────────────────────────────────────────────────────

export async function adminToggleCityPopular(
  id: number,
  isPopular: boolean
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const { error } = await supabase
      .from('cities')
      .update({ is_popular: isPopular })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni.' }
    revalidatePath('/admin/sifrarnici/gradovi')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Toggle aktivan ───────────────────────────────────────────────────────────

export async function adminToggleCityActive(
  id: number,
  isActive: boolean
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const { error } = await supabase
      .from('cities')
      .update({ is_active: isActive })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni.' }
    revalidatePath('/admin/sifrarnici/gradovi')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}
