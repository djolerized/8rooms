'use server'

import { revalidatePath } from 'next/cache'
import { getAuthenticatedAdmin } from '@/lib/auth-helpers'

// ─── Promeni status prijave ───────────────────────────────────────────────────

export async function adminUpdateReportStatus(
  reportId: number,
  status: string
): Promise<{ error?: string }> {
  try {
    const supabase = await getAuthenticatedAdmin()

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
    const supabase = await getAuthenticatedAdmin()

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
