'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

// ─── Helper: provjeri je li korisnik admin ────────────────────────────────────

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

  return supabase
}

// ─── Promeni status prijave ───────────────────────────────────────────────────

export async function adminUpdateReportStatus(
  reportId: number,
  status: string
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { error } = await supabase
      .from('reports')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', reportId)

    if (error) return { error: 'Greška pri ažuriranju statusa.' }

    revalidatePath('/admin/prijave')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}

// ─── Dodaj / izmeni admin napomenu ────────────────────────────────────────────

export async function adminUpdateReportNote(
  reportId: number,
  adminNote: string
): Promise<{ error?: string }> {
  try {
    const supabase = await requireAdmin()

    const { error } = await supabase
      .from('reports')
      .update({ admin_note: adminNote || null, updated_at: new Date().toISOString() })
      .eq('id', reportId)

    if (error) return { error: 'Greška pri čuvanju napomene.' }

    revalidatePath('/admin/prijave')
    return {}
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : 'Nepoznata greška.' }
  }
}
