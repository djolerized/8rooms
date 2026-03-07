import { createAdminClient } from '@/lib/supabase/admin'
import CategoryContentEditor from './CategoryContentEditor'

export const metadata = { title: 'Sadržaj kategorija | Šifarnici | Admin | motooglasi.rs' }

export type CategoryWithContent = {
  id: number
  name: string
  h1_line1: string
  h1_highlight: string
  h1_line2: string
  tagline: string
}

export default async function AdminCategoryContentPage() {
  const supabase = createAdminClient()

  const { data: categories } = await supabase
    .from('categories')
    .select('id, name')
    .order('id')

  const { data: contents } = await supabase
    .from('category_content')
    .select('category_id, h1_line1, h1_highlight, h1_line2, tagline')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const contentMap = new Map((contents ?? []).map((c: any) => [c.category_id, c]))

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items: CategoryWithContent[] = ((categories ?? []) as any[]).map((cat) => {
    const c = contentMap.get(cat.id)
    return {
      id: cat.id,
      name: cat.name,
      h1_line1: c?.h1_line1 ?? 'Kupi ili prodaj',
      h1_highlight: c?.h1_highlight ?? 'oglas',
      h1_line2: c?.h1_line2 ?? 'u Srbiji',
      tagline: c?.tagline ?? '',
    }
  })

  return <CategoryContentEditor items={items} />
}
