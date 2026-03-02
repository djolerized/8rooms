import { createAdminClient } from '@/lib/supabase/admin'
import PrijaveTable from './PrijaveTable'

export const metadata = { title: 'Prijave | Admin | motooglasi.rs' }

const PAGE_SIZE = 50

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type AdminReport = {
  id: number
  listing_id: number
  listing_title: string
  listing_slug: string
  reporter_email: string
  reason: string
  message: string | null
  status: string
  admin_note: string | null
  created_at: string
  updated_at: string
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminPrijjavePage({
  searchParams,
}: {
  searchParams: { status?: string; page?: string }
}) {
  const supabase = createAdminClient()

  const statusFilter = searchParams.status ?? 'sve'
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10))
  const offset = (page - 1) * PAGE_SIZE

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query: any = supabase
    .from('reports')
    .select(
      `
      id,
      listing_id,
      reporter_email,
      reason,
      message,
      status,
      admin_note,
      created_at,
      updated_at,
      listing:listings!listing_id(title, slug)
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1)

  switch (statusFilter) {
    case 'na-cekanju':
      query = query.eq('status', 'pending')
      break
    case 'pregledane':
      query = query.eq('status', 'reviewed')
      break
    case 'resene':
      query = query.eq('status', 'resolved')
      break
    case 'odbacene':
      query = query.eq('status', 'dismissed')
      break
    // 'sve' — bez filtera
  }

  const { data: raw, count } = await query

  const reports: AdminReport[] = ((raw ?? []) as unknown[]).map((r) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const item = r as any
    return {
      id: item.id,
      listing_id: item.listing_id,
      listing_title: item.listing?.title ?? 'Oglas obrisan',
      listing_slug: item.listing?.slug ?? '',
      reporter_email: item.reporter_email,
      reason: item.reason,
      message: item.message ?? null,
      status: item.status,
      admin_note: item.admin_note ?? null,
      created_at: item.created_at,
      updated_at: item.updated_at,
    }
  })

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-6">Prijave oglasa</h1>
      <PrijaveTable
        reports={reports}
        total={count ?? 0}
        page={page}
        pageSize={PAGE_SIZE}
        statusFilter={statusFilter}
      />
    </div>
  )
}
