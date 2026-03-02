import { createAdminClient } from '@/lib/supabase/admin'
import PromocijeTable from './PromocijeTable'

export const metadata = { title: 'Promocije | Admin | motooglasi.rs' }

const PAGE_SIZE = 50

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type AdminPayment = {
  id: number
  user_id: string
  user_name: string
  listing_id: number | null
  listing_title: string | null
  listing_slug: string | null
  amount: number
  payment_method: string | null
  reference: string | null
  status: string
  description: string | null
  created_at: string
}

export type AdminActivePromotion = {
  id: number
  listing_id: number
  listing_title: string
  listing_slug: string
  user_id: string
  user_name: string
  package_name: string
  package_type: string
  expires_at: string | null
  started_at: string
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminPromocijePage({
  searchParams,
}: {
  searchParams: { tab?: string; status?: string; page?: string }
}) {
  const supabase = createAdminClient()

  const tab = searchParams.tab ?? 'placanja'
  const statusFilter = searchParams.status ?? 'svi'
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10))
  const offset = (page - 1) * PAGE_SIZE

  let payments: AdminPayment[] = []
  let paymentsTotal = 0
  let promotions: AdminActivePromotion[] = []

  if (tab === 'placanja') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query: any = supabase
      .from('wallet_transactions')
      .select(
        `id, user_id, amount, description, listing_id, created_at,
         status, payment_method, reference,
         user:profiles!user_id(display_name),
         listing:listings!listing_id(title, slug)`,
        { count: 'exact' }
      )
      .eq('type', 'deposit')
      .order('created_at', { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1)

    if (statusFilter === 'na-cekanju') query = query.eq('status', 'pending')
    else if (statusFilter === 'zavrseni') query = query.eq('status', 'completed')
    else if (statusFilter === 'neuspesni') query = query.eq('status', 'failed')

    const { data: raw, count } = await query
    paymentsTotal = count ?? 0

    payments = ((raw ?? []) as unknown[]).map((r) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const item = r as any
      return {
        id: item.id,
        user_id: item.user_id,
        user_name: item.user?.display_name ?? 'N/A',
        listing_id: item.listing_id ?? null,
        listing_title: item.listing?.title ?? null,
        listing_slug: item.listing?.slug ?? null,
        amount: Math.abs(Number(item.amount ?? 0)),
        payment_method: item.payment_method ?? null,
        reference: item.reference ?? null,
        status: item.status ?? 'completed',
        description: item.description ?? null,
        created_at: item.created_at,
      }
    })
  } else {
    const now = new Date().toISOString()

    const { data: raw } = await supabase
      .from('listing_promotions')
      .select(
        `id, listing_id, user_id, started_at, expires_at,
         listing:listings!listing_id(title, slug),
         user:profiles!user_id(display_name),
         package:promotion_packages!package_id(name, type)`
      )
      .gt('expires_at', now)
      .order('expires_at', { ascending: true })

    promotions = ((raw ?? []) as unknown[]).map((r) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const item = r as any
      return {
        id: item.id,
        listing_id: item.listing_id,
        listing_title: item.listing?.title ?? 'N/A',
        listing_slug: item.listing?.slug ?? '',
        user_id: item.user_id,
        user_name: item.user?.display_name ?? 'N/A',
        package_name: item.package?.name ?? 'N/A',
        package_type: item.package?.type ?? '',
        expires_at: item.expires_at ?? null,
        started_at: item.started_at,
      }
    })
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-6">Promocije i plaćanja</h1>
      <PromocijeTable
        tab={tab}
        payments={payments}
        paymentsTotal={paymentsTotal}
        paymentsPage={page}
        paymentsPageSize={PAGE_SIZE}
        statusFilter={statusFilter}
        promotions={promotions}
      />
    </div>
  )
}
