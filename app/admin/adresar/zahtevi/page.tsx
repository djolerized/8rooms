import { createAdminClient } from '@/lib/supabase/admin'
import ClaimsTable from './ClaimsTable'

export const metadata = { title: 'Zahtevi za preuzimanje | Admin | motooglasi.rs' }

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type ClaimRequest = {
  id: number
  directory_listing_id: number
  listing_name: string
  listing_slug: string | null
  user_id: string
  user_name: string
  user_email: string
  message: string | null
  admin_note: string | null
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminClaimsPage() {
  const supabase = createAdminClient()

  const { data: claimsData } = await supabase
    .from('directory_claim_requests')
    .select('id, directory_listing_id, user_id, message, admin_note, status, created_at, directory_listings(name, slug)')
    .order('created_at', { ascending: false })

  // Dohvati korisničke podatke za sve zahteve
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawClaims = (claimsData ?? []) as any[]

  // Dohvati email-ove korisnika iz auth.users (admin client)
  const userIds = Array.from(new Set(rawClaims.map((c: unknown) => (c as { user_id: string }).user_id)))
  const userMap = new Map<string, { name: string; email: string }>()

  for (const uid of userIds) {
    const [{ data: profile }, { data: userData }] = await Promise.all([
      supabase.from('profiles').select('display_name').eq('id', uid).single(),
      supabase.auth.admin.getUserById(uid),
    ])
    userMap.set(uid, {
      name: profile?.display_name ?? 'Nepoznat',
      email: userData?.user?.email ?? '—',
    })
  }

  const claims: ClaimRequest[] = rawClaims.map((c) => ({
    id: c.id,
    directory_listing_id: c.directory_listing_id,
    listing_name: c.directory_listings?.name ?? 'Nepoznato',
    listing_slug: c.directory_listings?.slug ?? null,
    user_id: c.user_id,
    user_name: userMap.get(c.user_id)?.name ?? 'Nepoznat',
    user_email: userMap.get(c.user_id)?.email ?? '—',
    message: c.message ?? null,
    admin_note: c.admin_note ?? null,
    status: c.status,
    created_at: c.created_at,
  }))

  return <ClaimsTable claims={claims} />
}
