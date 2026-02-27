-- =============================================================
-- Seed 02: Marke motocikala i el. vozila (category_id = 1)
--
-- Napomena: kategorija 2 (Električna vozila → električni motori)
-- koristi istu listu marki kao motocikli (category_id = 1).
-- Brendovi koji su primarno EV (Zero, Energica itd.) su uključeni
-- ovde jer app filter za električne motore koristi cat_id = 1.
-- =============================================================

INSERT INTO brands (category_id, name, slug, sort_order, is_active) VALUES

  -- ── Japanski ─────────────────────────────────────────────────
  (1, 'Honda',           'honda',           1,  true),
  (1, 'Yamaha',          'yamaha',          2,  true),
  (1, 'Kawasaki',        'kawasaki',        3,  true),
  (1, 'Suzuki',          'suzuki',          4,  true),

  -- ── Nemački / Evropski premijum ───────────────────────────────
  (1, 'BMW',             'bmw',             5,  true),
  (1, 'KTM',             'ktm',             6,  true),

  -- ── Italijanski ───────────────────────────────────────────────
  (1, 'Ducati',          'ducati',          7,  true),
  (1, 'Aprilia',         'aprilia',         8,  true),
  (1, 'Moto Guzzi',      'moto-guzzi',      9,  true),
  (1, 'MV Agusta',       'mv-agusta',       10, true),

  -- ── Britanski ─────────────────────────────────────────────────
  (1, 'Triumph',         'triumph',         11, true),

  -- ── Američki ──────────────────────────────────────────────────
  (1, 'Harley-Davidson', 'harley-davidson', 12, true),
  (1, 'Indian',          'indian',          13, true),

  -- ── Austrijski / Enduro ───────────────────────────────────────
  (1, 'Husqvarna',       'husqvarna',       14, true),
  (1, 'Beta',            'beta',            15, true),
  (1, 'Gas Gas',         'gas-gas',         16, true),

  -- ── Indijski ─────────────────────────────────────────────────
  (1, 'Royal Enfield',   'royal-enfield',   17, true),

  -- ── Električni (primarno EV kompanije) ───────────────────────
  (1, 'Zero',            'zero',            18, true),
  (1, 'Energica',        'energica',        19, true),
  (1, 'LiveWire',        'livewire',        20, true),
  (1, 'Super Soco',      'super-soco',      21, true),
  (1, 'Stark',           'stark',           22, true),

  -- ── Kineski / Tajvanski ──────────────────────────────────────
  (1, 'CF Moto',         'cf-moto',         23, true),
  (1, 'Kymco',           'kymco',           24, true),
  (1, 'SYM',             'sym',             25, true),
  (1, 'Benelli',         'benelli',         26, true),
  (1, 'Aeon',            'aeon',            27, true),

  -- ── Skuter / Moped ───────────────────────────────────────────
  (1, 'Piaggio',         'piaggio',         28, true),
  (1, 'Vespa',           'vespa',           29, true),

  -- ── Can-Am (trikotori i elektro off-road) ────────────────────
  (1, 'Can-Am',          'can-am',          30, true),

  -- ── Ostali ───────────────────────────────────────────────────
  (1, 'Buell',           'buell',           31, true),
  (1, 'Ural',            'ural',            32, true),
  (1, 'Sherco',          'sherco',          33, true),
  (1, 'Rieju',           'rieju',           34, true)

ON CONFLICT (category_id, slug) DO NOTHING;
