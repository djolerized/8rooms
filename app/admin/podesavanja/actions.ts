'use server'

import { revalidatePath } from 'next/cache'
import { getAdminClient } from '@/lib/auth-helpers'

// ─── Ažuriraj podešavanje ─────────────────────────────────────────────────────

export async function adminUpdateSetting(
  key: string,
  value: string
): Promise<{ error?: string }> {
  try {
    const supabase = await getAdminClient()
    const { error } = await supabase
      .from('global_settings')
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' })
    if (error) return { error: 'Greška pri čuvanju podešavanja.' }
    revalidatePath('/admin/podesavanja')
    revalidatePath('/', 'layout')
    if (key === 'terms_of_service') revalidatePath('/uslovi-koriscenja')
    if (key === 'privacy_policy') revalidatePath('/politika-privatnosti')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}
