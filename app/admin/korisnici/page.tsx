import { createAdminClient } from '@/lib/supabase/admin'
import KorisniciTable from './KorisniciTable'

export const metadata = { title: 'Korisnici | Admin | motooglasi.rs' }

const PAGE_SIZE = 50

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type AdminUser = {
  id: string
  email: string
  display_name: string
  avatar_url: string | null
  is_company: boolean
  is_admin: boolean
  is_banned: boolean
  custom_listing_limit: number | null
  city_id: number | null
  city_name: string | null
  phone: string | null
  address: string | null
  created_at: string
  listing_count: number
}

export type AdminCity = {
  id: number
  name: string
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminKorisniciPage({
  searchParams,
}: {
  searchParams: { q?: string; page?: string }
}) {
  const supabase = createAdminClient()

  const q = searchParams.q ?? ''
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10))
  const offset = (page - 1) * PAGE_SIZE

  const [
    { data: raw, error: listError },
    { data: countRaw, error: countError },
    { data: citiesRaw },
  ] = await Promise.all([
    supabase.rpc('admin_list_users', {
      p_search: q,
      p_limit: PAGE_SIZE,
      p_offset: offset,
    }),
    supabase.rpc('admin_count_users', { p_search: q }),
    supabase.from('cities').select('id, name').eq('is_active', true).order('name'),
  ])

  // ─── DEBUG ────────────────────────────────────────────────────────────────────
  console.log('[admin/korisnici] listError:', listError)
  console.log('[admin/korisnici] countError:', countError)
  console.log('[admin/korisnici] raw (prvi red):', Array.isArray(raw) ? raw[0] : raw)
  console.log('[admin/korisnici] countRaw:', countRaw)

  // Jednostavan fallback upit — proverava da li admin klijent uopšte čita profiles
  const { data: profilesTest, error: profilesTestError } = await supabase
    .from('profiles')
    .select('id, display_name, is_admin')
    .limit(3)
  console.log('[admin/korisnici] profilesTest:', profilesTest)
  console.log('[admin/korisnici] profilesTestError:', profilesTestError)
  // ─────────────────────────────────────────────────────────────────────────────

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const users: AdminUser[] = ((raw ?? []) as any[]).map((u) => ({
    id: u.id,
    email: u.email ?? '',
    display_name: u.display_name ?? '',
    avatar_url: u.avatar_url ?? null,
    is_company: u.is_company ?? false,
    is_admin: u.is_admin ?? false,
    is_banned: u.is_banned ?? false,
    custom_listing_limit: u.custom_listing_limit ?? null,
    city_id: u.city_id ?? null,
    city_name: u.city_name ?? null,
    phone: u.phone ?? null,
    address: u.address ?? null,
    created_at: u.created_at,
    listing_count: Number(u.listing_count ?? 0),
  }))

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cities: AdminCity[] = ((citiesRaw ?? []) as any[]).map((c) => ({
    id: c.id,
    name: c.name,
  }))

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-6">Korisnici</h1>
      <KorisniciTable
        users={users}
        total={Number(countRaw ?? 0)}
        page={page}
        pageSize={PAGE_SIZE}
        q={q}
        cities={cities}
      />
    </div>
  )
}
