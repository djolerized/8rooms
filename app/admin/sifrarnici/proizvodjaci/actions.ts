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

// ─── Dodaj proizvođača ────────────────────────────────────────────────────────

export async function adminAddBrand(data: {
  name: string
  category_id: number
  sort_order: number
  is_active: boolean
}): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const slug = toSlug(data.name)
    const { error } = await supabase.from('brands').insert({
      name: data.name.trim(),
      slug,
      category_id: data.category_id,
      sort_order: data.sort_order,
      is_active: data.is_active,
    })
    if (error) {
      return {
        error:
          error.code === '23505'
            ? 'Proizvođač sa tim imenom već postoji u ovoj kategoriji.'
            : 'Greška pri dodavanju proizvođača.',
      }
    }
    revalidatePath('/admin/sifrarnici/proizvodjaci')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Uredi proizvođača ────────────────────────────────────────────────────────

export async function adminUpdateBrand(
  id: number,
  data: {
    name: string
    category_id: number
    sort_order: number
    is_active: boolean
  }
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const slug = toSlug(data.name)
    const { error } = await supabase
      .from('brands')
      .update({
        name: data.name.trim(),
        slug,
        category_id: data.category_id,
        sort_order: data.sort_order,
        is_active: data.is_active,
      })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni proizvođača.' }
    revalidatePath('/admin/sifrarnici/proizvodjaci')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Toggle aktivan ───────────────────────────────────────────────────────────

export async function adminToggleBrandActive(
  id: number,
  isActive: boolean
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const { error } = await supabase
      .from('brands')
      .update({ is_active: isActive })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni.' }
    revalidatePath('/admin/sifrarnici/proizvodjaci')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}
