import { createAdminClient } from '@/lib/supabase/admin'
import KorisniciTable from './KorisniciTable'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Korisnici | Admin | motooglasi.rs' }

const PAGE_SIZE = 50

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type CompanyProfileData = {
  company_name: string
  pib: string | null
  phone_1: string | null
  phone_2: string | null
  address: string | null
  city_id: number | null
  working_hours: string | null
  website: string | null
  description: string | null
  logo_url: string | null
  cover_image_url: string | null
}

export type AdminUser = {
  id: string
  email: string
  display_name: string
  avatar_url: string | null
  is_company: boolean
  is_admin: boolean
  is_banned: boolean
  is_verified: boolean | null
  custom_listing_limit: number | null
  city_id: number | null
  city_name: string | null
  phone: string | null
  address: string | null
  created_at: string
  listing_count: number
  company_profile: CompanyProfileData | null
}

export type AdminCity = {
  id: number
  name: string
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminKorisniciPage({
  searchParams,
}: {
  searchParams: { q?: string; page?: string; filter?: string }
}) {
  const supabase = createAdminClient()

  const q = searchParams.q ?? ''
  const filter = searchParams.filter ?? ''
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10))
  const offset = (page - 1) * PAGE_SIZE

  // ─── Osnovni upit ─────────────────────────────────────────────────────────
  let profilesQuery = supabase
    .from('profiles')
    .select('*, cities(name), company_profiles(*)', { count: 'exact' })

  if (q) {
    profilesQuery = profilesQuery.ilike('display_name', `%${q}%`)
  }

  if (filter === 'unverified_companies') {
    profilesQuery = profilesQuery.eq('is_company', true)
  }

  const [
    { data: profilesData, count: totalCount },
    { data: citiesRaw },
  ] = await Promise.all([
    profilesQuery.order('created_at', { ascending: false }).range(offset, offset + PAGE_SIZE - 1),
    supabase.from('cities').select('id, name').eq('is_active', true).order('name'),
  ])

  const profiles = profilesData ?? []

  // ─── Email-ovi iz auth ────────────────────────────────────────────────────
  const { data: authData } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  const emailMap: Record<string, string> = {}
  for (const u of authData?.users ?? []) {
    emailMap[u.id] = u.email ?? ''
  }

  // ─── Broj oglasa za ovu stranicu korisnika ────────────────────────────────
  const listingCounts: Record<string, number> = {}
  if (profiles.length > 0) {
    const { data: countRows } = await supabase
      .from('listings')
      .select('user_id')
      .in('user_id', profiles.map((p) => p.id))
    for (const row of countRows ?? []) {
      if (row.user_id) {
        listingCounts[row.user_id] = (listingCounts[row.user_id] ?? 0) + 1
      }
    }
  }

  // ─── Mapiranje ────────────────────────────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const users: AdminUser[] = profiles.map((p: any) => {
    const cp = Array.isArray(p.company_profiles)
      ? p.company_profiles[0]
      : p.company_profiles ?? null
    return {
      id: p.id,
      email: emailMap[p.id] ?? '',
      display_name: p.display_name ?? '',
      avatar_url: p.avatar_url ?? null,
      is_company: p.is_company ?? false,
      is_admin: p.is_admin ?? false,
      is_banned: p.is_banned ?? false,
      is_verified: cp?.is_verified ?? null,
      custom_listing_limit: p.custom_listing_limit ?? null,
      city_id: p.city_id ?? null,
      city_name: p.cities?.name ?? null,
      phone: p.phone ?? cp?.phone_1 ?? null,
      address: p.address ?? cp?.address ?? null,
      created_at: p.created_at,
      listing_count: listingCounts[p.id] ?? 0,
      company_profile: cp
        ? {
            company_name: cp.company_name ?? '',
            pib: cp.pib ?? null,
            phone_1: cp.phone_1 ?? null,
            phone_2: cp.phone_2 ?? null,
            address: cp.address ?? null,
            city_id: cp.city_id ?? null,
            working_hours: cp.working_hours ?? null,
            website: cp.website ?? null,
            description: cp.description ?? null,
            logo_url: cp.logo_url ?? null,
            cover_image_url: cp.cover_image_url ?? null,
          }
        : null,
    }
  })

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
        total={totalCount ?? 0}
        page={page}
        pageSize={PAGE_SIZE}
        q={q}
        cities={cities}
      />
    </div>
  )
}
