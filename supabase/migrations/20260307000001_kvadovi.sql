-- ============================================
-- KVADOVI (ATVs) — kategorija, marke, quad_type kolona
-- ============================================

-- 1) Kolona quad_type na listings tabeli
ALTER TABLE listings ADD COLUMN IF NOT EXISTS quad_type varchar(30);

CREATE INDEX IF NOT EXISTS idx_listings_quad_type
  ON listings(quad_type) WHERE quad_type IS NOT NULL;

-- 2) Kategorija
INSERT INTO categories (id, name, slug, icon, sort_order)
VALUES (9, 'Kvadovi', 'kvadovi', 'square', 9)
ON CONFLICT (id) DO NOTHING;

-- 3) Marke za kvadove (category_id = 9)
INSERT INTO brands (name, slug, category_id, is_popular, sort_order) VALUES
  -- Popularni
  ('Yamaha',       'yamaha',       9, true,  1),
  ('Honda',        'honda',        9, true,  2),
  ('Can-Am',       'can-am',       9, true,  3),
  ('Polaris',      'polaris',      9, true,  4),
  ('Kawasaki',     'kawasaki',     9, true,  5),
  ('Suzuki',       'suzuki',       9, true,  6),
  ('CF Moto',      'cf-moto',      9, true,  7),
  -- Ostali
  ('Kymco',        'kymco',        9, false, 100),
  ('Linhai',       'linhai',       9, false, 101),
  ('TGB',          'tgb',          9, false, 102),
  ('Arctic Cat',   'arctic-cat',   9, false, 103),
  ('BRP',          'brp',          9, false, 104),
  ('Cectek',       'cectek',       9, false, 105),
  ('Access Motor', 'access-motor', 9, false, 106),
  ('Segway',       'segway',       9, false, 107),
  -- Ostalo
  ('Ostalo',       'ostalo',       9, false, 9999)
ON CONFLICT (category_id, slug) DO NOTHING;
