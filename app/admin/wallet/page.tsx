import { createAdminClient } from '@/lib/supabase/admin'
import WalletTable from './WalletTable'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Wallet transakcije | Admin | motooglasi.rs' }

const PAGE_SIZE = 50

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type AdminWalletTransaction = {
  id: number
  user_id: string
  user_name: string
  user_email: string
  amount: number
  type: string
  description: string | null
  listing_id: number | null
  listing_title: string | null
  listing_slug: string | null
  status: string | null
  created_at: string
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminWalletPage({
  searchParams,
}: {
  searchParams: { type?: string; user?: string; page?: string }
}) {
  const supabase = createAdminClient()

  const typeFilter = searchParams.type ?? 'svi'
  const userFilter = searchParams.user ?? ''
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10))
  const offset = (page - 1) * PAGE_SIZE

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query: any = supabase
    .from('wallet_transactions')
    .select(
      `id, user_id, amount, type, description, listing_id, created_at, status,
       user:profiles!user_id(display_name),
       listing:listings!listing_id(title, slug)`,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1)

  if (typeFilter === 'deposit') query = query.eq('type', 'deposit')
  else if (typeFilter === 'promotion_purchase') query = query.eq('type', 'promotion_purchase')
  else if (typeFilter === 'refund') query = query.eq('type', 'refund')

  if (userFilter) {
    query = query.eq('user_id', userFilter)
  }

  const { data: raw, count } = await query
  const totalCount = count ?? 0

  // Učitaj email-ove
  const { data: authData } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  const emailMap: Record<string, string> = {}
  for (const u of authData?.users ?? []) {
    emailMap[u.id] = u.email ?? ''
  }

  const transactions: AdminWalletTransaction[] = ((raw ?? []) as unknown[]).map((r) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const item = r as any
    return {
      id: item.id,
      user_id: item.user_id,
      user_name: item.user?.display_name ?? 'N/A',
      user_email: emailMap[item.user_id] ?? '',
      amount: Number(item.amount ?? 0),
      type: item.type,
      description: item.description ?? null,
      listing_id: item.listing_id ?? null,
      listing_title: item.listing?.title ?? null,
      listing_slug: item.listing?.slug ?? null,
      status: item.status ?? null,
      created_at: item.created_at,
    }
  })

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-6">Wallet transakcije</h1>
      <WalletTable
        transactions={transactions}
        total={totalCount}
        page={page}
        pageSize={PAGE_SIZE}
        typeFilter={typeFilter}
        userFilter={userFilter}
      />
    </div>
  )
}
