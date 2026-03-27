'use server'

import { revalidatePath } from 'next/cache'
import { getAdminClient } from '@/lib/auth-helpers'

// ─── Dodaj paket ──────────────────────────────────────────────────────────────

export async function adminAddPromoPackage(data: {
  name: string
  type: 'featured' | 'bump'
  duration_days: number | null
  price: number
  is_active: boolean
}): Promise<{ error?: string }> {
  try {
    const supabase = await getAdminClient()
    const { error } = await supabase.from('promotion_packages').insert({
      name: data.name.trim(),
      type: data.type,
      duration_days: data.duration_days,
      price: data.price,
      is_active: data.is_active,
    })
    if (error) return { error: 'Greška pri dodavanju paketa.' }
    revalidatePath('/admin/sifrarnici/promocije')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Uredi paket ──────────────────────────────────────────────────────────────

export async function adminUpdatePromoPackage(
  id: number,
  data: {
    name: string
    type: 'featured' | 'bump'
    duration_days: number | null
    price: number
    is_active: boolean
  }
): Promise<{ error?: string }> {
  try {
    const supabase = await getAdminClient()
    const { error } = await supabase
      .from('promotion_packages')
      .update({
        name: data.name.trim(),
        type: data.type,
        duration_days: data.duration_days,
        price: data.price,
        is_active: data.is_active,
      })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni paketa.' }
    revalidatePath('/admin/sifrarnici/promocije')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Toggle aktivan ───────────────────────────────────────────────────────────

export async function adminTogglePromoPackageActive(
  id: number,
  isActive: boolean
): Promise<{ error?: string }> {
  try {
    const supabase = await getAdminClient()
    const { error } = await supabase
      .from('promotion_packages')
      .update({ is_active: isActive })
      .eq('id', id)
    if (error) return { error: 'Greška pri izmeni.' }
    revalidatePath('/admin/sifrarnici/promocije')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}
