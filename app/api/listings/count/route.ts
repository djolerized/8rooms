import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const supabase = createClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query: any = supabase
    .from('listings')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'active')

  const categoryId = searchParams.get('category_id')
  if (categoryId) query = query.eq('category_id', Number(categoryId))

  const brandId = searchParams.get('brand_id')
  if (brandId) query = query.eq('brand_id', Number(brandId))

  const cityId = searchParams.get('city_id')
  if (cityId) query = query.eq('city_id', Number(cityId))

  const maxPrice = searchParams.get('max_price')
  if (maxPrice) query = query.lte('price', Number(maxPrice))

  const q = searchParams.get('q')
  if (q?.trim()) query = query.ilike('title', `%${q.trim()}%`)

  const { count, error } = await query
  if (error) return NextResponse.json({ count: 0 })
  return NextResponse.json({ count: count ?? 0 })
}
