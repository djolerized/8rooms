// Promo polja u mega menu headeru
export const HEADER_PROMO_SLOTS = [
  { label: 'Postavi oglas besplatno \u2192', href: '/postavi-oglas' },
  { label: 'Pogledaj Moto Adresar \u2192', href: '/adresar' },
]

// Kategorije čija potkategorija u URL-u je BREND (iz brands tabele)
export const BRAND_SUBCATEGORY_SLUGS = [
  'motocikli',
  'skuteri',
  'kvadovi',
  'kacige',
  'gume',
  'delovi',
]

// Kategorije čija potkategorija u URL-u je TIP (fiksna lista)
export const TYPE_SUBCATEGORY_SLUGS = [
  'elektricna-vozila',
  'odeca',
  'obuca',
  'oprema',
]

// Sve kategorije koje imaju potkategorijske stranice (union)
export const CATEGORIES_WITH_BRAND_PAGES = [
  ...BRAND_SUBCATEGORY_SLUGS,
  ...TYPE_SUBCATEGORY_SLUGS,
]

// Fiksne potkategorije po tipu za TYPE_SUBCATEGORY_SLUGS kategorije
export const TYPE_SUBCATEGORIES: Record<string, { name: string; slug: string }[]> = {
  'elektricna-vozila': [
    { name: 'Električni motori', slug: 'elektricni-motori' },
    { name: 'Električni skuteri', slug: 'elektricni-skuteri' },
    { name: 'Električni tricikli', slug: 'elektricni-tricikli' },
    { name: 'Električni kvadovi', slug: 'elektricni-kvadovi' },
    { name: 'Električni trotineti', slug: 'elektricni-trotineti' },
    { name: 'Električni bicikli', slug: 'elektricni-bicikli' },
  ],
  'odeca': [
    { name: 'Jakne', slug: 'jakne' },
    { name: 'Pantalone', slug: 'pantalone' },
    { name: 'Kombinezioni', slug: 'kombinezioni' },
    { name: 'Rukavice', slug: 'rukavice' },
    { name: 'Pojasevi', slug: 'pojasevi' },
    { name: 'Aktivni veš', slug: 'aktivni-ves' },
  ],
  'obuca': [
    { name: 'Touring', slug: 'touring' },
    { name: 'Sport/Racing', slug: 'sport-racing' },
    { name: 'Adventure/Off-road', slug: 'adventure-off-road' },
    { name: 'Urban/Casual', slug: 'urban-casual' },
    { name: 'MX/Enduro', slug: 'mx-enduro' },
  ],
  'oprema': [
    { name: 'GPS i navigacija', slug: 'gps-i-navigacija' },
    { name: 'Torbe i kofera', slug: 'torbe-i-kofera' },
    { name: 'Brave i sigurnost', slug: 'brave-i-sigurnost' },
    { name: 'Komunikacija (Bluetooth)', slug: 'komunikacija-bluetooth' },
    { name: 'Zaštita za motor', slug: 'zastita-za-motor' },
    { name: 'Ostala oprema', slug: 'ostala-oprema' },
  ],
}

// Helper: za datu kategoriju i tip slug, vrati JSONB filter ključ
export function getTypeFilterKey(categorySlug: string): string | null {
  switch (categorySlug) {
    case 'odeca': return 'clothing_type_slug'
    case 'obuca': return 'boot_type_slug'
    case 'oprema': return 'equipment_type_slug'
    case 'elektricna-vozila': return null // koristi ev_subcategory kolonu
    default: return null
  }
}
