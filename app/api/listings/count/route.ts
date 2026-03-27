import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { rateLimit } from '@/lib/rate-limit'

export async function GET(request: NextRequest) {
  const limited = rateLimit(request, { limit: 60, windowMs: 60_000 })
  if (limited) return limited
  const { searchParams } = new URL(request.url)
  const supabase = createClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query: any = supabase
    .from('listings')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'active')
    .or('expires_at.is.null,expires_at.gt.now()')

  const categoryId = searchParams.get('category_id')
  if (categoryId) query = query.eq('category_id', Number(categoryId))

  const brandId = searchParams.get('brand_id')
  if (brandId) query = query.eq('brand_id', Number(brandId))

  const citySlug = searchParams.get('city')
  if (citySlug) {
    const { data: cityRow } = await supabase.from('cities').select('id').eq('slug', citySlug).single()
    if (cityRow) query = query.eq('city_id', cityRow.id)
  }

  const maxPrice = searchParams.get('max_price')
  if (maxPrice) query = query.lte('price', Number(maxPrice))

  const q = searchParams.get('q')
  if (q?.trim()) query = query.ilike('title', `%${q.trim()}%`)

  // Zajednički filteri
  const condition = searchParams.get('condition')
  if (condition) query = query.eq('condition', condition)

  // EV podkategorija (direktna kolona)
  const evSubcategory = searchParams.get('ev_subcategory')
  if (evSubcategory) query = query.eq('ev_subcategory', evSubcategory)

  // Model filter (attributes JSONB — čuva naziv modela, ne ID)
  const modelName = searchParams.get('model')
  if (modelName) query = query.eq('attributes->>model', modelName)

  // JSONB filteri — motocikli
  const motorcycleType = searchParams.get('motorcycle_type')
  if (motorcycleType) query = query.eq('attributes->>motorcycle_type', motorcycleType)

  const yearMin = searchParams.get('year_min')
  if (yearMin) query = query.filter('attributes->>year', 'gte', yearMin)

  const yearMax = searchParams.get('year_max')
  if (yearMax) query = query.filter('attributes->>year', 'lte', yearMax)

  const ccMin = searchParams.get('cc_min')
  if (ccMin) query = query.filter('attributes->>engine_cc', 'gte', ccMin)

  const ccMax = searchParams.get('cc_max')
  if (ccMax) query = query.filter('attributes->>engine_cc', 'lte', ccMax)

  const maxKm = searchParams.get('max_km')
  if (maxKm) query = query.filter('attributes->>mileage', 'lte', maxKm)

  // JSONB filteri — EV
  const rangeMin = searchParams.get('range_min')
  if (rangeMin) query = query.filter('attributes->>range_km', 'gte', rangeMin)

  const rangeMax = searchParams.get('range_max')
  if (rangeMax) query = query.filter('attributes->>range_km', 'lte', rangeMax)

  // JSONB filteri — kacige
  const helmetType = searchParams.get('helmet_type')
  if (helmetType) query = query.eq('attributes->>helmet_type', helmetType)

  const helmetSize = searchParams.get('helmet_size')
  if (helmetSize) query = query.eq('attributes->>size', helmetSize)

  // JSONB filteri — odeća
  const clothingType = searchParams.get('clothing_type')
  if (clothingType) query = query.eq('attributes->>clothing_type', clothingType)

  const clothingSize = searchParams.get('clothing_size')
  if (clothingSize) query = query.eq('attributes->>size', clothingSize)

  const gender = searchParams.get('gender')
  if (gender) query = query.eq('attributes->>gender', gender)

  const material = searchParams.get('material')
  if (material) query = query.eq('attributes->>material', material)

  // JSONB filteri — obuća
  const bootType = searchParams.get('boot_type')
  if (bootType) query = query.eq('attributes->>boot_type', bootType)

  const shoeSizeEu = searchParams.get('shoe_size_eu')
  if (shoeSizeEu) query = query.eq('attributes->>shoe_size_eu', shoeSizeEu)

  // JSONB filteri — gume
  const tireWidth = searchParams.get('tire_width')
  if (tireWidth) query = query.eq('attributes->>tire_width', tireWidth)

  const tireAspectRatio = searchParams.get('tire_aspect_ratio')
  if (tireAspectRatio) query = query.eq('attributes->>tire_aspect_ratio', tireAspectRatio)

  const tireRimSize = searchParams.get('tire_rim_size')
  if (tireRimSize) query = query.eq('attributes->>tire_rim_size', tireRimSize)

  const tirePosition = searchParams.get('tire_position')
  if (tirePosition) query = query.eq('attributes->>position', tirePosition)

  // JSONB filteri — delovi
  const compatibleBrand = searchParams.get('compatible_brand')
  if (compatibleBrand) query = query.eq('attributes->>compatible_brand', compatibleBrand)

  // JSONB filteri — oprema
  const equipmentType = searchParams.get('equipment_type')
  if (equipmentType) query = query.eq('attributes->>equipment_type', equipmentType)

  const { count, error } = await query
  if (error) return NextResponse.json({ count: 0 })
  return NextResponse.json({ count: count ?? 0 })
}
