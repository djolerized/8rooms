import { MetadataRoute } from 'next'
import { createAdminClient } from '@/lib/supabase/admin'
import { TYPE_SUBCATEGORIES, BRAND_SUBCATEGORY_SLUGS } from '@/lib/constants'

const BASE_URL = 'https://motooglasi.rs'

const STATIC_PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '/',                   priority: 1.0, changeFrequency: 'daily'  },
  { path: '/motocikli',          priority: 0.9, changeFrequency: 'daily'  },
  { path: '/skuteri',            priority: 0.9, changeFrequency: 'daily'  },
  { path: '/elektricna-vozila',  priority: 0.9, changeFrequency: 'daily'  },
  { path: '/kacige',             priority: 0.8, changeFrequency: 'weekly' },
  { path: '/odeca',              priority: 0.8, changeFrequency: 'weekly' },
  { path: '/obuca',              priority: 0.8, changeFrequency: 'weekly' },
  { path: '/gume',               priority: 0.8, changeFrequency: 'weekly' },
  { path: '/delovi',             priority: 0.8, changeFrequency: 'weekly' },
  { path: '/oprema',             priority: 0.8, changeFrequency: 'weekly' },
  { path: '/kvadovi',            priority: 0.8, changeFrequency: 'weekly' },
]

const KVAD_TYPES = [
  '/kvadovi/sportski',
  '/kvadovi/radni',
  '/kvadovi/deciji',
  '/kvadovi/elektricni',
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createAdminClient()

  const staticEntries: MetadataRoute.Sitemap = STATIC_PAGES.map(({ path, priority, changeFrequency }) => ({
    url: `${BASE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency,
    priority,
  }))

  // Kvadovi tip URL-ovi
  const kvadTypeEntries: MetadataRoute.Sitemap = KVAD_TYPES.map((path) => ({
    url: `${BASE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  // Kvadovi marka URL-ovi (category_id = 9)
  const { data: kvadBrands } = await supabase
    .from('brands')
    .select('slug')
    .eq('category_id', 9)
    .order('id')

  const kvadBrandEntries: MetadataRoute.Sitemap = (kvadBrands ?? []).map((b) => ({
    url: `${BASE_URL}/kvadovi/${b.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  // Type-based subcategory URL-ovi (elektricna-vozila, odeca, obuca, oprema)
  const typeEntries: MetadataRoute.Sitemap = []
  for (const [catSlug, types] of Object.entries(TYPE_SUBCATEGORIES)) {
    for (const t of types) {
      typeEntries.push({
        url: `${BASE_URL}/${catSlug}/${t.slug}`,
        lastModified: new Date(),
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      })
    }
  }

  // Brand-based kombinacije koje imaju aktivne oglase (samo za BRAND_SUBCATEGORY_SLUGS)
  const { data: activeCombinations } = await supabase
    .from('listings')
    .select('category_id, brand_id, category:categories!listings_category_id_fkey(slug), brand:brands!listings_brand_id_fkey(slug)')
    .eq('status', 'active')
    .or('expires_at.is.null,expires_at.gt.now()')
    .not('brand_id', 'is', null)

  const uniqueBrandCombinations = Array.from(
    new Map(
      (activeCombinations ?? [])
        .filter((item) => {
          if (!item.category || !item.brand) return false
          const catSlug = (item.category as unknown as { slug: string }).slug
          return BRAND_SUBCATEGORY_SLUGS.includes(catSlug)
        })
        .map((item) => {
          const catSlug = (item.category as unknown as { slug: string }).slug
          const brandSlug = (item.brand as unknown as { slug: string }).slug
          return [`${catSlug}-${brandSlug}`, { catSlug, brandSlug }] as const
        })
    ).values()
  )

  const brandEntries: MetadataRoute.Sitemap = uniqueBrandCombinations.map(({ catSlug, brandSlug }) => ({
    url: `${BASE_URL}/${catSlug}/${brandSlug}`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: 0.7,
  }))

  // Svi aktivni oglasi
  const { data: listings } = await supabase
    .from('listings')
    .select('slug, updated_at')
    .eq('status', 'active')
    .or('expires_at.is.null,expires_at.gt.now()')
    .order('updated_at', { ascending: false })

  const listingEntries: MetadataRoute.Sitemap = (listings ?? []).map((l) => ({
    url: `${BASE_URL}/oglas/${l.slug}`,
    lastModified: new Date(l.updated_at),
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }))

  return [...staticEntries, ...kvadTypeEntries, ...kvadBrandEntries, ...typeEntries, ...brandEntries, ...listingEntries]
}
