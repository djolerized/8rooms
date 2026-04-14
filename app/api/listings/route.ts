import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { ListingCardListing } from '@/components/listings/ListingCard'
import { rateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

const PER_PAGE = 12

const LISTING_SELECT = `
  id, title, slug, price, price_currency, price_on_request,
  condition, promoted_until, promotion_type, created_at,
  category:categories(name, slug),
  city:cities(name),
  listing_images(url, is_primary)
`

type RawListing = {
  id: number
  title: string
  slug: string
  price: number | null
  price_currency: 'EUR' | 'RSD'
  price_on_request: boolean
  condition: 'novo' | 'polovno_garancija' | 'polovno' | null
  promoted_until: string | null
  promotion_type: string | null
  created_at: string
  category: { name: string; slug: string } | null
  city: { name: string } | null
  listing_images: { url: string; is_primary: boolean }[]
}

function toListingCard(raw: RawListing): ListingCardListing {
  const primaryImg =
    raw.listing_images?.find((img) => img.is_primary) ??
    raw.listing_images?.[0] ??
    null

  return {
    id: raw.id,
    title: raw.title,
    slug: raw.slug,
    price: raw.price,
    price_currency: raw.price_currency,
    price_on_request: raw.price_on_request,
    condition: raw.condition ?? 'polovno',
    promoted_until: raw.promoted_until,
    promotion_type: raw.promotion_type,
    created_at: raw.created_at,
    category: raw.category ?? { name: '', slug: '' },
    city: raw.city ?? { name: '' },
    primary_image: primaryImg ? { url: primaryImg.url } : null,
  }
}

export async function GET(request: NextRequest) {
  const limited = rateLimit(request, { limit: 60, windowMs: 60_000 })
  if (limited) return limited

  const { searchParams } = request.nextUrl

  const categorySlug = searchParams.get('category')
  const brandSlug = searchParams.get('brand')
  const subcategoryType = searchParams.get('subcategory_type')
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
  const sort = searchParams.get('sort') ?? 'newest'

  // Zajednički filteri
  const condition = searchParams.get('condition')
  const priceMin = searchParams.get('price_min')
  const priceMax = searchParams.get('price_max')
  const citySlug = searchParams.get('city')

  // Specifični filteri po kategoriji
  const motorcycleType = searchParams.get('motorcycle_type')
  const yearMin = searchParams.get('year_min')
  const yearMax = searchParams.get('year_max')
  const evSubcategory = searchParams.get('ev_subcategory')
  const helmetType = searchParams.get('helmet_type')
  const helmetSize = searchParams.get('helmet_size')
  const clothingType = searchParams.get('clothing_type')
  const clothingSize = searchParams.get('clothing_size')
  const gender = searchParams.get('gender')
  const material = searchParams.get('material')
  const bootType = searchParams.get('boot_type')
  const tirePosition = searchParams.get('tire_position')
  const compatibleBrand = searchParams.get('compatible_brand')
  const equipmentType = searchParams.get('equipment_type')
  const quadType = searchParams.get('quad_type')
  const scooterType = searchParams.get('scooter_type')
  const modelName = searchParams.get('model')

  if (!categorySlug) {
    return NextResponse.json({ error: 'Category required' }, { status: 400 })
  }

  const supabase = createClient()

  const { data: category } = await supabase
    .from('categories')
    .select('id')
    .eq('slug', categorySlug)
    .single()

  if (!category) {
    return NextResponse.json({ error: 'Category not found' }, { status: 404 })
  }

  // Cross-category: /kvadovi/elektricni ↔ /elektricna-vozila (elektricni-kvad)
  const isKvadCross = categorySlug === 'kvadovi' && quadType === 'elektricni'
  const isEvCross = categorySlug === 'elektricna-vozila'

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query: any

  if (isKvadCross) {
    const { data: evCategory } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', 'elektricna-vozila')
      .single()
    const evCatId = evCategory?.id ?? 0

    query = supabase
      .from('listings')
      .select(LISTING_SELECT, { count: 'exact' })
      .eq('status', 'active')
      .or('expires_at.is.null,expires_at.gt.now()')
      .or(
        `and(category_id.eq.${category.id},quad_type.eq.elektricni),and(category_id.eq.${evCatId},ev_subcategory.eq.elektricni-kvadovi)`
      )
  } else if (isEvCross) {
    const { data: kvadCategory } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', 'kvadovi')
      .single()
    const kvadCatId = kvadCategory?.id ?? 0

    if (evSubcategory === 'elektricni-kvadovi') {
      // Filtered to elektricni-kvad: show from both categories
      query = supabase
        .from('listings')
        .select(LISTING_SELECT, { count: 'exact' })
        .eq('status', 'active')
        .or('expires_at.is.null,expires_at.gt.now()')
        .or(
          `and(category_id.eq.${category.id},ev_subcategory.eq.elektricni-kvadovi),and(category_id.eq.${kvadCatId},quad_type.eq.elektricni)`
        )
    } else if (evSubcategory) {
      // Filtered to another EV subcategory: no cross-category needed
      query = supabase
        .from('listings')
        .select(LISTING_SELECT, { count: 'exact' })
        .eq('status', 'active')
        .or('expires_at.is.null,expires_at.gt.now()')
        .eq('category_id', category.id)
    } else {
      // No subcategory filter: show all EV + electric quads
      query = supabase
        .from('listings')
        .select(LISTING_SELECT, { count: 'exact' })
        .eq('status', 'active')
        .or('expires_at.is.null,expires_at.gt.now()')
        .or(
          `category_id.eq.${category.id},and(category_id.eq.${kvadCatId},quad_type.eq.elektricni)`
        )
    }
  } else {
    query = supabase
      .from('listings')
      .select(LISTING_SELECT, { count: 'exact' })
      .eq('status', 'active')
      .or('expires_at.is.null,expires_at.gt.now()')
      .eq('category_id', category.id)
  }

  // Brand filter (preko brand_id kolone)
  if (brandSlug) {
    const { data: brand } = await supabase
      .from('brands')
      .select('id')
      .eq('category_id', category.id)
      .eq('slug', brandSlug)
      .single()
    if (brand) {
      query = query.eq('brand_id', brand.id)
    }
  }

  // Type-based subcategory filter (za elektricna-vozila, odeca, obuca, oprema)
  if (subcategoryType) {
    if (categorySlug === 'elektricna-vozila') {
      // Cross-category: elektricni-kvadovi → include kvads with quad_type=elektricni
      if (subcategoryType === 'elektricni-kvadovi') {
        const { data: kvadCategory } = await supabase
          .from('categories')
          .select('id')
          .eq('slug', 'kvadovi')
          .single()
        const kvadCatId = kvadCategory?.id ?? 0
        // Override the existing query to add cross-category OR
        query = supabase
          .from('listings')
          .select(LISTING_SELECT, { count: 'exact' })
          .eq('status', 'active')
          .or('expires_at.is.null,expires_at.gt.now()')
          .or(
            `and(category_id.eq.${category.id},ev_subcategory.eq.${subcategoryType}),and(category_id.eq.${kvadCatId},quad_type.eq.elektricni)`
          )
      } else {
        query = query.eq('ev_subcategory', subcategoryType)
      }
    } else if (categorySlug === 'odeca') {
      query = query.eq('attributes->>clothing_type_slug', subcategoryType)
    } else if (categorySlug === 'obuca') {
      query = query.eq('attributes->>boot_type_slug', subcategoryType)
    } else if (categorySlug === 'oprema') {
      query = query.eq('attributes->>equipment_type_slug', subcategoryType)
    }
  }

  // Zajednički filteri
  if (condition) query = query.eq('condition', condition)
  if (priceMin) query = query.gte('price', parseFloat(priceMin))
  if (priceMax) query = query.lte('price', parseFloat(priceMax))
  if (citySlug) {
    const { data: cityRow } = await supabase.from('cities').select('id').eq('slug', citySlug).single()
    if (cityRow) query = query.eq('city_id', cityRow.id)
  }

  // EV podkategorija (direktna kolona) — skip when cross-category already handles it
  if (evSubcategory && !isEvCross) query = query.eq('ev_subcategory', evSubcategory)

  // Kubikaža i kilometraža (JSONB attributes)
  const ccMin = searchParams.get('cc_min')
  const ccMax = searchParams.get('cc_max')
  const maxKm = searchParams.get('max_km')
  if (ccMin) query = query.filter('attributes->>engine_cc', 'gte', ccMin)
  if (ccMax) query = query.filter('attributes->>engine_cc', 'lte', ccMax)
  if (maxKm) query = query.filter('attributes->>mileage', 'lte', maxKm)

  // Model filter (attributes JSONB — čuva naziv modela, ne ID)
  if (modelName) query = query.eq('attributes->>model', modelName)

  // JSONB filteri (text poređenje)
  if (motorcycleType) query = query.eq('attributes->>motorcycle_type', motorcycleType)
  if (yearMin) query = query.filter('attributes->>year', 'gte', yearMin)
  if (yearMax) query = query.filter('attributes->>year', 'lte', yearMax)
  if (helmetType) query = query.eq('attributes->>helmet_type', helmetType)
  if (helmetSize) query = query.eq('attributes->>size', helmetSize)
  if (clothingType) query = query.eq('attributes->>clothing_type', clothingType)
  if (clothingSize) query = query.eq('attributes->>size', clothingSize)
  if (gender) query = query.eq('attributes->>gender', gender)
  if (material) query = query.eq('attributes->>material', material)
  if (bootType) query = query.eq('attributes->>boot_type', bootType)
  if (tirePosition) query = query.eq('attributes->>position', tirePosition)
  if (compatibleBrand) query = query.eq('attributes->>compatible_brand', compatibleBrand)
  if (equipmentType) query = query.eq('attributes->>equipment_type', equipmentType)
  if (quadType && !isKvadCross) query = query.eq('quad_type', quadType)
  if (scooterType) query = query.eq('attributes->>scooter_type', scooterType)

  // Sortiranje
  switch (sort) {
    case 'oldest':
      query = query.order('created_at', { ascending: true })
      break
    case 'price_asc':
      query = query.order('price', { ascending: true, nullsFirst: false })
      break
    case 'price_desc':
      query = query.order('price', { ascending: false, nullsFirst: false })
      break
    default:
      // Promoted first, then by created_at DESC
      query = query
        .order('promoted_until', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
  }

  // Paginacija
  const from = (page - 1) * PER_PAGE
  query = query.range(from, from + PER_PAGE - 1)

  const { data, count, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const rawListings = (data ?? []) as unknown as RawListing[]

  // Shuffle promoted listings within page results (for default sort)
  if (sort === 'newest' || !sort) {
    const now = new Date().toISOString()
    let promotedEnd = 0
    for (let i = 0; i < rawListings.length; i++) {
      if (rawListings[i].promoted_until && rawListings[i].promoted_until! > now) {
        promotedEnd = i + 1
      } else {
        break
      }
    }
    if (promotedEnd > 1) {
      for (let i = promotedEnd - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rawListings[i], rawListings[j]] = [rawListings[j], rawListings[i]]
      }
    }
  }

  const listings: ListingCardListing[] = rawListings.map(toListingCard)

  return NextResponse.json({
    listings,
    total: count ?? 0,
    page,
    per_page: PER_PAGE,
    total_pages: Math.ceil((count ?? 0) / PER_PAGE),
  })
}
