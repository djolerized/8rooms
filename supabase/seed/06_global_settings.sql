-- =============================================================
-- Seed 06: Globalna podešavanja platforme (global_settings)
--
-- Koristi UPSERT (ON CONFLICT DO UPDATE) — bezbedno pokrenuti
-- više puta. Inicijalne vrednosti postavljene migracijom 6 se
-- ovde proširuju ili potvrđuju.
-- =============================================================

INSERT INTO global_settings (key, value, description) VALUES

  -- ── Oglasi ───────────────────────────────────────────────────
  ('listing_duration_days',        '60',
   'Trajanje oglasa u danima pre automatskog isteka'),

  ('listings_limit_per_user',      '10',
   'Maksimalan broj istovremeno aktivnih oglasa po korisniku'),

  ('max_listing_images',           '12',
   'Maksimalan broj slika po jednom oglasu'),

  -- ── Promocije ────────────────────────────────────────────────
  ('promo_featured_duration_days', '30',
   'Podrazumevano trajanje featured promocije u danima'),

  -- ── Platforma ────────────────────────────────────────────────
  ('site_name',                    'motooglasi.rs',
   'Naziv sajta (koristi se u meta tagovima i emailovima)'),

  ('contact_email',                'info@motooglasi.rs',
   'Kontakt email adresa platforme'),

  ('currency_default',             'EUR',
   'Podrazumevana valuta za cene oglasa (EUR ili RSD)'),

  -- ── Wallet / kredit sistem ───────────────────────────────────
  ('wallet_currency',              'RSD',
   'Valuta u kojoj se vode stanja wallet-a i cene promocija'),

  ('min_deposit_amount',           '500',
   'Minimalni iznos za uplatu kredita u wallet (u RSD)'),

  -- ── SEO ──────────────────────────────────────────────────────
  ('meta_title_suffix',            '| motooglasi.rs',
   'Sufiks koji se dodaje na kraju <title> taga'),

  ('og_image_default',             '/og-default.jpg',
   'Podrazumevana OG slika za stranice bez slike oglasa'),

  -- ── Homepage ────────────────────────────────────────────────
  ('homepage_tagline',              'Oglasnik za motore, skutere, kvadove, električna vozila i prateću opremu.',
   'Tagline ispod glavnog naslova na naslovnoj stranici'),

  -- ── Pravni tekstovi ─────────────────────────────────────────
  ('terms_of_service',              '',
   'HTML sadržaj stranice Uslovi korišćenja'),

  ('privacy_policy',                '',
   'HTML sadržaj stranice Politika privatnosti')

ON CONFLICT (key) DO UPDATE
  SET value       = EXCLUDED.value,
      description = EXCLUDED.description,
      updated_at  = now();
