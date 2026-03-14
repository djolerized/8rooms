import { createAdminClient } from '@/lib/supabase/admin'
import PodesavanjaForm from './PodesavanjaForm'
import LegalTextsForm from './LegalTextsForm'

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
  homepage_tagline: {
    label: 'Tagline naslovne stranice',
    description: 'Tekst ispod glavnog naslova na naslovnoj stranici.',
    type: 'text',
    placeholder: 'Najveći izbor motocikala na jednom mestu',
  },
}

const KEYS = Object.keys(SETTING_META)

const LEGAL_KEYS = ['terms_of_service', 'privacy_policy'] as const

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminPodesavanjaPage() {
  const supabase = createAdminClient()

  const { data } = await supabase
    .from('global_settings')
    .select('key, value')
    .in('key', [...KEYS, ...LEGAL_KEYS])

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

  const legalTexts = {
    terms_of_service: rows.find((r) => r.key === 'terms_of_service')?.value ?? '',
    privacy_policy: rows.find((r) => r.key === 'privacy_policy')?.value ?? '',
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-6">Podešavanja</h1>
      <PodesavanjaForm settings={settings} />

      <h2 className="text-xl font-bold text-dark mt-12 mb-6">Pravni tekstovi</h2>
      <LegalTextsForm legalTexts={legalTexts} />
    </div>
  )
}
