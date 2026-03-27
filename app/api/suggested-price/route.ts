import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { rateLimit } from '@/lib/rate-limit'

export async function GET(req: NextRequest) {
  const limited = rateLimit(req, { limit: 30, windowMs: 60_000 })
  if (limited) return limited
  const sp = req.nextUrl.searchParams
  const categoryId = sp.get('category_id')
  const brandId = sp.get('brand_id')
  const yearStr = sp.get('year')

  if (!categoryId || !brandId || !yearStr) {
    return NextResponse.json({ error: 'Missing params' }, { status: 400 })
  }

  const year = parseInt(yearStr, 10)
  if (isNaN(year)) {
    return NextResponse.json({ error: 'Invalid year' }, { status: 400 })
  }

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('listings')
    .select('price')
    .eq('category_id', parseInt(categoryId, 10))
    .eq('brand_id', parseInt(brandId, 10))
    .gte('attributes->year', year - 2)
    .lte('attributes->year', year + 2)
    .eq('status', 'active')
    .not('price', 'is', null)
    .eq('price_on_request', false)
    .eq('price_currency', 'EUR')

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const prices = (data ?? []).map((r) => r.price as number).filter((p) => p > 0)

  if (prices.length === 0) {
    return NextResponse.json({ median: null, average: null, count: 0 })
  }

  const sorted = prices.sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]
  const average = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)

  return NextResponse.json({ median, average, count: prices.length })
}
