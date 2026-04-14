// ─── Zajednički filteri ───────────────────────────────────────────────────────

export const CONDITION_OPTIONS = [
  { value: 'novo', label: 'Novo' },
  { value: 'polovno_garancija', label: 'Polovno sa garancijom' },
  { value: 'polovno', label: 'Polovno' },
]

export const PRICE_OPTIONS = [
  { label: '1.000 €', value: 1_000 },
  { label: '2.000 €', value: 2_000 },
  { label: '5.000 €', value: 5_000 },
  { label: '10.000 €', value: 10_000 },
  { label: '20.000 €', value: 20_000 },
  { label: '50.000 €', value: 50_000 },
]

export const YEAR_OPTIONS: number[] = []
for (let y = new Date().getFullYear(); y >= 1980; y--) YEAR_OPTIONS.push(y)

// ─── Motocikli ────────────────────────────────────────────────────────────────

export const ENGINE_TYPE_OPTIONS = [
  { label: 'Naked', value: 'Naked' },
  { label: 'Sport', value: 'Sport' },
  { label: 'Touring', value: 'Touring' },
  { label: 'Enduro', value: 'Enduro' },
  { label: 'Cross', value: 'Cross' },
  { label: 'Scooter', value: 'Scooter' },
  { label: 'Chopper/Cruiser', value: 'Chopper/Cruiser' },
  { label: 'Adventure', value: 'Adventure' },
  { label: 'Café Racer', value: 'Café Racer' },
  { label: 'Klasični', value: 'Klasični' },
]

export const CC_FROM_OPTIONS = [
  { label: '125 cc', value: 125 },
  { label: '300 cc', value: 300 },
  { label: '500 cc', value: 500 },
  { label: '650 cc', value: 650 },
  { label: '750 cc', value: 750 },
  { label: '1.000 cc', value: 1_000 },
  { label: '1.200 cc', value: 1_200 },
  { label: '1.600 cc+', value: 1_600 },
]

export const CC_TO_OPTIONS = [
  { label: 'do 125 cc', value: 125 },
  { label: 'do 300 cc', value: 300 },
  { label: 'do 500 cc', value: 500 },
  { label: 'do 650 cc', value: 650 },
  { label: 'do 750 cc', value: 750 },
  { label: 'do 1.000 cc', value: 1_000 },
  { label: 'do 1.200 cc', value: 1_200 },
  { label: 'do 1.600 cc', value: 1_600 },
]

export const KM_OPTIONS = [
  { label: 'do 5.000 km', value: 5_000 },
  { label: 'do 15.000 km', value: 15_000 },
  { label: 'do 30.000 km', value: 30_000 },
  { label: 'do 50.000 km', value: 50_000 },
  { label: 'do 100.000 km', value: 100_000 },
  { label: 'do 200.000 km', value: 200_000 },
]

// ─── Električna vozila ────────────────────────────────────────────────────────

export const EV_SUBCATEGORIES = [
  { value: 'elektricni-motori', label: 'Električni motori' },
  { value: 'elektricni-skuteri', label: 'Električni skuteri' },
  { value: 'elektricni-tricikli', label: 'Električni tricikli' },
  { value: 'elektricni-kvadovi', label: 'Električni kvadovi' },
  { value: 'elektricni-trotineti', label: 'Električni trotineti' },
  { value: 'elektricni-bicikli', label: 'Električni bicikli' },
]

export const RANGE_KM_OPTIONS = [
  { label: '25 km', value: 25 },
  { label: '50 km', value: 50 },
  { label: '75 km', value: 75 },
  { label: '100 km', value: 100 },
  { label: '150 km', value: 150 },
  { label: '200 km', value: 200 },
  { label: '300 km', value: 300 },
  { label: '400 km', value: 400 },
]

// ─── Kacige ───────────────────────────────────────────────────────────────────

export const HELMET_TYPES = [
  'Integralna',
  'Jet (Otvorena)',
  'Modular (Preklopna)',
  'Off-road/MX',
  'Dual Sport',
]

export const HELMET_SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']

// ─── Odeća ────────────────────────────────────────────────────────────────────

export const CLOTHING_TYPES = ['Jakna', 'Pantalone', 'Pojas', 'Rukavice', 'Aktivni veš']

export const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']

export const GENDERS = ['Muško', 'Žensko', 'Unisex']

export const MATERIALS = ['Koža', 'Tekstil', 'Kombinirano']

// ─── Obuća ────────────────────────────────────────────────────────────────────

export const BOOT_TYPES = [
  'Touring',
  'Sport/Racing',
  'Adventure/Off-road',
  'Urban/Casual',
  'MX/Enduro',
]

export const SHOE_SIZES_EU: number[] = []
for (let s = 36; s <= 48; s++) SHOE_SIZES_EU.push(s)

// ─── Gume ─────────────────────────────────────────────────────────────────────

export const TIRE_WIDTHS = [80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200]

export const TIRE_ASPECT_RATIOS = [45, 50, 55, 60, 65, 70, 75, 80, 85, 90]

export const TIRE_RIM_SIZES = [14, 15, 16, 17, 18, 19, 21]

export const TIRE_POSITIONS = ['Prednja', 'Zadnja', 'Univerzalna']

// ─── Kvadovi ──────────────────────────────────────────────────────────────────

export const QUAD_TYPES = [
  { value: 'sportski', label: 'Sportski' },
  { value: 'radni', label: 'Radni' },
  { value: 'deciji', label: 'Dečiji' },
  { value: 'elektricni', label: 'Električni' },
]

export const SCOOTER_TYPES = [
  { value: 'Gradski', label: 'Gradski' },
  { value: 'GT (Gran Turismo)', label: 'GT (Gran Turismo)' },
  { value: 'Sportski', label: 'Sportski' },
  { value: 'Električni', label: 'Električni' },
]

// ─── Oprema ───────────────────────────────────────────────────────────────────

export const EQUIPMENT_TYPES = [
  'GPS i navigacija',
  'Torbe i kofera',
  'Brave i sigurnost',
  'Komunikacija (Bluetooth)',
  'Zaštita za motor',
  'Ostala oprema',
]
