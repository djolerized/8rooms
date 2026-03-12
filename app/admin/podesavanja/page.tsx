import { createAdminClient } from '@/lib/supabase/admin'
import PodesavanjaForm from './PodesavanjaForm'

export const metadata = { title: 'Podešavanja | Admin | motooglasi.rs' }

// ─── Ključevi koji se prikazuju (redosled je bitan) ───────────────────────────

const SETTING_META: Record<string, { label: string; description: string; type?: 'text' | 'number'; placeholder?: string }> = {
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
  gtm_id: {
    label: 'Google Tag Manager ID',
    description: 'Unesite vaš GTM container ID',
    type: 'text',
    placeholder: 'GTM-XXXXXXX',
  },
  hero_h1_line1: {
    label: 'Hero H1 — Linija 1',
    description: 'Prvi deo glavnog naslova na naslovnoj stranici (pre narandžaste reči).',
    type: 'text',
    placeholder: 'Kupi ili prodaj',
  },
  hero_h1_highlight: {
    label: 'Hero H1 — Narandžasta reč',
    description: 'Reč ili fraza koja se ističe narandžastom bojom u naslovu.',
    type: 'text',
    placeholder: 'savršen motocikl',
  },
  hero_h1_line2: {
    label: 'Hero H1 — Linija 2',
    description: 'Drugi deo naslova (posle narandžaste reči).',
    type: 'text',
    placeholder: 'u Srbiji',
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

  const settings = KEYS.map((key) => {
    const row = rows.find((r) => r.key === key)
    const meta = SETTING_META[key]
    return {
      key,
      value: row?.value ?? '',
      label: meta.label,
      description: meta.description,
      type: meta.type ?? 'number',
      placeholder: meta.placeholder,
    }
  })

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-6">Podešavanja</h1>
      <PodesavanjaForm settings={settings} />
    </div>
  )
}
