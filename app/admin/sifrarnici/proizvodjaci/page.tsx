import { createAdminClient } from '@/lib/supabase/admin'
import ProizvojaciTable from './ProizvojaciTable'

export const metadata = { title: 'Proizvođači | Šifarnici | Admin | motooglasi.rs' }

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type AdminBrand = {
  id: number
  name: string
  slug: string
  category_id: number
  sort_order: number
  is_active: boolean
}

export type AdminCategory = {
  id: number
  name: string
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminProizvojaciPage() {
  const supabase = createAdminClient()

  const [{ data: brandsData }, { data: categoriesData }] = await Promise.all([
    supabase
      .from('brands')
      .select('id, name, slug, category_id, sort_order, is_active')
      .order('category_id')
      .order('sort_order')
      .order('name'),
    supabase.from('categories').select('id, name').order('sort_order').order('name'),
  ])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const brands: AdminBrand[] = ((brandsData ?? []) as any[]).map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    category_id: b.category_id,
    sort_order: b.sort_order ?? 0,
    is_active: b.is_active ?? true,
  }))

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const categories: AdminCategory[] = ((categoriesData ?? []) as any[]).map((c) => ({
    id: c.id,
    name: c.name,
  }))

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-6">Proizvođači</h1>
      <ProizvojaciTable brands={brands} categories={categories} />
    </div>
  )
}
