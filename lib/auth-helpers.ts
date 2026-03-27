import { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Proveri da li je korisnik prijavljen.
 * Baca gresku ako nije — koristiti u server actions i API routes.
 */
export async function requireAuth(supabase: SupabaseClient) {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Niste prijavljeni.')
  return user
}

/**
 * Proveri da li je korisnik prijavljen I da li je admin.
 * Baca gresku ako nije — koristiti u admin server actions.
 */
export async function requireAdmin(supabase: SupabaseClient) {
  const user = await requireAuth(supabase)
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()
  if (!profile?.is_admin) throw new Error('Pristup odbijen.')
  return user
}

/**
 * Convenience: kreira server supabase, proverava admin status,
 * vraca admin klijent (zaobilazi RLS).
 * Koristi se u vecini admin action fajlova.
 */
export async function getAdminClient() {
  const supabase = createClient()
  await requireAdmin(supabase)
  return createAdminClient()
}

/**
 * Convenience: kreira server supabase, proverava admin status,
 * vraca obican supabase klijent (postuje RLS).
 * Koristi se kad admin radi preko RLS politika.
 */
export async function getAuthenticatedAdmin() {
  const supabase = createClient()
  await requireAdmin(supabase)
  return supabase
}
