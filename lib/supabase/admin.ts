import { createClient } from '@supabase/supabase-js'

/**
 * Supabase klijent sa service role ključem.
 * Zaobilazi RLS — koristiti SAMO u server-side admin kodu.
 * Nikada ne eksportovati prema klijentu.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}
