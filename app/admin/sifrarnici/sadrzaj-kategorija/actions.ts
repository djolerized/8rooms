'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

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

export async function adminUpsertCategoryContent(
  categoryId: number,
  data: {
    h1_line1: string
    h1_highlight: string
    h1_line2: string
    tagline: string
  }
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()
    const { error } = await supabase.from('category_content').upsert(
      {
        category_id: categoryId,
        h1_line1: data.h1_line1.trim(),
        h1_highlight: data.h1_highlight.trim(),
        h1_line2: data.h1_line2.trim(),
        tagline: data.tagline.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'category_id' }
    )
    if (error) return { error: 'Greška pri čuvanju sadržaja.' }
    revalidatePath('/admin/sifrarnici/sadrzaj-kategorija')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}
