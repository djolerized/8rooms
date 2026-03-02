import { createAdminClient } from '@/lib/supabase/admin'
import GradoviTable from './GradoviTable'

export const metadata = { title: 'Gradovi | Šifarnici | Admin | motooglasi.rs' }

// ─── Tipovi ───────────────────────────────────────────────────────────────────

export type AdminCity = {
  id: number
  name: string
  region: string | null
  slug: string
  is_popular: boolean
  is_active: boolean
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminGradoviPage() {
  const supabase = createAdminClient()

  const { data } = await supabase
    .from('cities')
    .select('id, name, region, slug, is_popular, is_active')
    .order('name')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cities: AdminCity[] = ((data ?? []) as any[]).map((c) => ({
    id: c.id,
    name: c.name,
    region: c.region ?? null,
    slug: c.slug,
    is_popular: c.is_popular ?? false,
    is_active: c.is_active ?? true,
  }))

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-6">Gradovi</h1>
      <GradoviTable cities={cities} />
    </div>
  )
}
