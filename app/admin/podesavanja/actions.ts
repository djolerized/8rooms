'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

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

// ─── Ažuriraj podešavanje ─────────────────────────────────────────────────────

export async function adminUpdateSetting(
  key: string,
  value: string
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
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
