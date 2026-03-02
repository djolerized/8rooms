import { createAdminClient } from '@/lib/supabase/admin'
import ModeliTable from './ModeliTable'

export const metadata = { title: 'Modeli | Šifarnici | Admin | motooglasi.rs' }

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type AdminModel = {
  id: number
  name: string
  slug: string
  brand_id: number
  is_active: boolean
}

export type AdminBrand = {
  id: number
  name: string
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminModeliPage() {
  const supabase = createAdminClient()

  const [{ data: modelsData }, { data: brandsData }] = await Promise.all([
    supabase
      .from('models')
      .select('id, name, slug, brand_id, is_active')
      .order('brand_id')
      .order('name'),
    // Samo motocikli (category_id = 1)
    supabase
      .from('brands')
      .select('id, name')
      .eq('category_id', 1)
      .eq('is_active', true)
      .order('name'),
  ])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const models: AdminModel[] = ((modelsData ?? []) as any[]).map((m) => ({
    id: m.id,
    name: m.name,
    slug: m.slug,
    brand_id: m.brand_id,
    is_active: m.is_active ?? true,
  }))

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const brands: AdminBrand[] = ((brandsData ?? []) as any[]).map((b) => ({
    id: b.id,
    name: b.name,
  }))

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-6">Modeli motocikala</h1>
      <ModeliTable models={models} brands={brands} />
    </div>
  )
}
