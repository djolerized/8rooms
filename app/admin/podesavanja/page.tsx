import { createAdminClient } from '@/lib/supabase/admin'
import PodesavanjaForm from './PodesavanjaForm'

export const metadata = { title: 'Podešavanja | Admin | motooglasi.rs' }

// ─── Ključevi koji se prikazuju (redosled je bitan) ───────────────────────────

const SETTING_META: Record<string, { label: string; description: string }> = {
  listing_duration_days: {
    label: 'Trajanje oglasa (dani)',
    description: 'Koliko dana oglas ostaje aktivan od trenutka objave.',
  },
  promo_featured_duration_days: {
    label: 'Trajanje featured promocije (dani)',
    description: 'Podrazumevano trajanje "Istaknuti oglas" promocije.',
  },
  listings_limit_per_user: {
    label: 'Limit oglasa po korisniku',
    description: 'Maksimalan broj aktivnih oglasa po korisniku (može se override-ovati per-user).',
  },
}

const KEYS = Object.keys(SETTING_META)

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminPodesavanjaPage() {
  const supabase = createAdminClient()

  const { data } = await supabase
    .from('global_settings')
    .select('key, value')
    .in('key', KEYS)

  const rows = data ?? []

  const settings = KEYS.flatMap((key) => {
    const row = rows.find((r) => r.key === key)
    if (!row) return []
    return [{ key, value: row.value, ...SETTING_META[key] }]
  })

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-6">Podešavanja</h1>
      <PodesavanjaForm settings={settings} />
    </div>
  )
}
