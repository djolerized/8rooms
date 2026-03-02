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

// ─── Dodaj model ──────────────────────────────────────────────────────────────

export async function adminAddModel(data: {
  name: string
  brand_id: number
  is_active: boolean
}): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const slug = toSlug(data.name)
    const { error } = await supabase.from('models').insert({
      name: data.name.trim(),
      slug,
      brand_id: data.brand_id,
      is_active: data.is_active,
    })
    if (error) {
      return {
        error:
          error.code === '23505'
            ? 'Model sa tim imenom već postoji za ovog proizvođača.'
            : 'Greška pri dodavanju modela.',
      }
    }
    revalidatePath('/admin/sifrarnici/modeli')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Uredi model ──────────────────────────────────────────────────────────────

export async function adminUpdateModel(
  id: number,
  data: {
    name: string
    brand_id: number
    is_active: boolean
  }
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const slug = toSlug(data.name)
    const { error } = await supabase
      .from('models')
      .update({
        name: data.name.trim(),
        slug,
        brand_id: data.brand_id,
        is_active: data.is_active,
      })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni modela.' }
    revalidatePath('/admin/sifrarnici/modeli')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Toggle aktivan ───────────────────────────────────────────────────────────

export async function adminToggleModelActive(
  id: number,
  isActive: boolean
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const { error } = await supabase
      .from('models')
      .update({ is_active: isActive })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni.' }
    revalidatePath('/admin/sifrarnici/modeli')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}
