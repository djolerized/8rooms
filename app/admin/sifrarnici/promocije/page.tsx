import { createAdminClient } from '@/lib/supabase/admin'
import PaketiTable from './PaketiTable'

export const metadata = { title: 'Paketi promocija | Šifarnici | Admin | motooglasi.rs' }

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type AdminPromoPackage = {
  id: number
  name: string
  type: 'featured' | 'bump'
  duration_days: number | null
  price: number
  is_active: boolean
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminPaketiPage() {
  const supabase = createAdminClient()

  const { data } = await supabase
    .from('promotion_packages')
    .select('id, name, type, duration_days, price, is_active')
    .order('type')
    .order('duration_days', { nullsFirst: true })
    .order('price')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const packages: AdminPromoPackage[] = ((data ?? []) as any[]).map((p) => ({
    id: p.id,
    name: p.name,
    type: p.type,
    duration_days: p.duration_days ?? null,
    price: Number(p.price),
    is_active: p.is_active ?? true,
  }))

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-6">Paketi promocija</h1>
      <PaketiTable packages={packages} />
    </div>
  )
}
