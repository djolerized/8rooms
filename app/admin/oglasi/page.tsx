import { createAdminClient } from '@/lib/supabase/admin'
import OglasiTable from './OglasiTable'

export const metadata = { title: 'Oglasi | Admin | motooglasi.rs' }

const PAGE_SIZE = 50

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type AdminListing = {
  id: number
  title: string
  slug: string
  price: number | null
  price_currency: string
  price_on_request: boolean
  status: string
  views_count: number
  created_at: string
  expires_at: string | null
  promoted_until: string | null
  promotion_type: string | null
  category: { id: number; name: string; slug: string } | null
  seller: { id: string; display_name: string } | null
  primaryImage: string | null
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminOglasiPage({
  searchParams,
}: {
  searchParams: { q?: string; status?: string; page?: string }
}) {
  const supabase = createAdminClient()

  const q = searchParams.q ?? ''
  const status = searchParams.status ?? 'svi'
  const page = Math.max(1, parseInt(searchParams.page ?? '1', 10))
  const offset = (page - 1) * PAGE_SIZE

  const now = new Date().toISOString()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query: any = supabase
    .from('listings')
    .select(
      `
      id,
      title,
      slug,
      price,
      price_currency,
      price_on_request,
      status,
      views_count,
      created_at,
      expires_at,
      promoted_until,
      promotion_type,
      category:categories(id, name, slug),
      seller:profiles!user_id(id, display_name),
      listing_images(url, is_primary)
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1)

  // Pretraga po naslovu
  if (q) query = query.ilike('title', `%${q}%`)

  // Status filter
  switch (status) {
    case 'aktivni':
      query = query.eq('status', 'active')
      break
    case 'prodati':
      query = query.eq('status', 'sold')
      break
    case 'pauzirani':
      query = query.eq('status', 'inactive')
      break
    case 'istekli':
      query = query.lt('expires_at', now)
      break
    case 'nacrt':
      query = query.eq('status', 'pending')
      break
    // 'svi' — bez filtera
  }

  const { data: raw, count } = await query

  const listings: AdminListing[] = ((raw ?? []) as unknown[]).map((l) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const item = l as any
    const images: { url: string; is_primary: boolean }[] = item.listing_images ?? []
    const primaryImage =
      images.find((i) => i.is_primary)?.url ?? images[0]?.url ?? null

    return {
      id: item.id,
      title: item.title,
      slug: item.slug,
      price: item.price,
      price_currency: item.price_currency,
      price_on_request: item.price_on_request,
      status: item.status,
      views_count: item.views_count ?? 0,
      created_at: item.created_at,
      expires_at: item.expires_at ?? null,
      promoted_until: item.promoted_until ?? null,
      promotion_type: item.promotion_type ?? null,
      category: item.category ?? null,
      seller: item.seller ?? null,
      primaryImage,
    }
  })

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-6">Oglasi</h1>
      <OglasiTable
        listings={listings}
        total={count ?? 0}
        page={page}
        pageSize={PAGE_SIZE}
        q={q}
        status={status}
      />
    </div>
  )
}
